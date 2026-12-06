"""Routers da API: zonas, imóveis, contributos, análises e perfil (com o `cliente` do conftest)."""

import json
from datetime import date, timedelta
from pathlib import Path
from uuid import uuid4

import httpx
import pytest
from conftest import RENDA_A, UTILIZADOR, VENDA_A, ZONA_A, ZONA_B, ZONA_C

from app.auth import utilizador_atual
from app.deps import obter_bpstat
from app.main import app
from app.schemas import CUSTO_ANALISE, ContributoIn, Imovel, ImovelIn, Ponto

HOJE = date.today()
AREA = 88.0
CAMPOS_CONTRIBUTO = {"tipo", "eur_m2", "tipologia", "data_ref", "origem", "fonte_url"}


# --- construtores ------------------------------------------------------------


def dados_imovel(**campos) -> dict:
    return {"zona_id": str(ZONA_A), "tipologia": "T2", "area_m2": AREA, "estado": "bom"} | campos


def criar_imovel(cliente, **campos) -> dict:
    r = cliente.post("/api/imoveis", json=dados_imovel(**campos))
    assert r.status_code == 201, r.text
    return r.json()


def dar_creditos(repo, n: int) -> None:
    repo.creditar_pagamento(f"cs_teste_{uuid4()}", UTILIZADOR, "uma", n)


def pressupostos(cliente, imovel_id: str) -> dict:
    r = cliente.get(f"/api/imoveis/{imovel_id}/pressupostos")
    assert r.status_code == 200, r.text
    return r.json()


def pedir_analise(cliente, imovel_id: str, p: dict) -> httpx.Response:
    return cliente.post("/api/analises", json={"imovel_id": imovel_id, "pressupostos": p})


def contributo(
    tipo: str = "venda", eur_m2: float = 5000.0, area: float = 80.0, dias: int = 30, zona=ZONA_A, **campos
) -> ContributoIn:
    dados = dict(
        zona_id=zona,
        tipo=tipo,
        valor=eur_m2 * area,
        area_m2=area,
        tipologia="T2",
        data_ref=HOJE - timedelta(days=dias),
        **campos,
    )
    if dias > 730:  # a API recusa-os (R42), mas a BD pode tê-los de antes: constrói sem validar
        return ContributoIn.model_construct(**{"origem": "utilizador", "fonte_url": None} | dados)
    return ContributoIn(**dados)


def bpstat_ativa(url: str, **_kwargs) -> httpx.Response:
    corpo = json.loads((Path(__file__).parent / "fixtures" / "bpstat_12904069.json").read_text("utf-8"))
    return httpx.Response(200, json=corpo, request=httpx.Request("GET", url))


# --- zonas (públicas) --------------------------------------------------------


def test_zonas_publicas_sem_token_200(cliente):
    app.dependency_overrides.pop(utilizador_atual)  # sem sessão nenhuma

    r = cliente.get("/api/zonas")
    assert r.status_code == 200
    zonas = r.json()
    assert {z["id"] for z in zonas} == {str(ZONA_A), str(ZONA_B), str(ZONA_C)}
    assert all(set(z) == {"id", "nome", "concelho", "codigo_ine", "piloto"} for z in zonas)

    r = cliente.get(f"/api/zonas/{ZONA_A}")
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["zona"]["nome"] == "Zona de teste A"
    est = corpo["estimativa"]
    assert est["zona_id"] == str(ZONA_A)
    assert est["venda_eur_m2"] == VENDA_A[-1].valor
    assert est["renda_eur_m2"] == RENDA_A[-1].valor
    assert est["dados_insuficientes_venda"] is True  # só o INE, sem contributos
    assert len(est["serie_venda"]) == 21
    assert est["valorizacao_anual"] == pytest.approx(1.015**4 - 1, abs=1e-4)

    assert cliente.get(f"/api/zonas/{ZONA_A}/contributos").status_code == 200
    # as rotas privadas continuam a pedir sessão
    assert cliente.get("/api/imoveis").status_code in (401, 503)


def test_zona_inexistente_404(cliente):
    for caminho in (f"/api/zonas/{uuid4()}", f"/api/zonas/{uuid4()}/contributos"):
        r = cliente.get(caminho)
        assert r.status_code == 404
        assert r.json() == {"detail": "Freguesia não encontrada"}
    assert cliente.get("/api/zonas/nao-e-um-uuid").status_code == 422


def test_zona_sem_dados_devolve_estimativa_vazia(cliente):
    est = cliente.get(f"/api/zonas/{ZONA_C}").json()["estimativa"]
    assert est["venda_eur_m2"] is None and est["renda_eur_m2"] is None
    assert est["fonte_venda"]["nome"] == "Sem dados"


# --- imóveis -----------------------------------------------------------------


def test_criar_imovel_area_negativa_422(cliente, repo):
    for area in (-50, 0, 9.9, 1000.1):
        r = cliente.post("/api/imoveis", json=dados_imovel(area_m2=area))
        assert r.status_code == 422, area
    erro = cliente.post("/api/imoveis", json=dados_imovel(area_m2=-50)).json()["detail"][0]
    assert erro["loc"] == ["body", "area_m2"]
    assert erro["msg"] == "Tem de ser maior ou igual a 10"
    assert repo.listar_imoveis(UTILIZADOR) == []
    criar_imovel(cliente, area_m2=10)  # os limites são válidos
    criar_imovel(cliente, area_m2=1000)


def test_imovel_data_aquisicao_futura_422(cliente, repo):
    r = cliente.post("/api/imoveis", json=dados_imovel(data_aquisicao=(HOJE + timedelta(days=1)).isoformat()))
    assert r.status_code == 422
    assert r.json()["detail"][0]["msg"] == "data_aquisicao não pode estar no futuro"
    assert repo.listar_imoveis(UTILIZADOR) == []
    criar_imovel(cliente, data_aquisicao=HOJE.isoformat(), valor_aquisicao=250000)


def test_criar_imovel_em_freguesia_inexistente_404(cliente):
    r = cliente.post("/api/imoveis", json=dados_imovel(zona_id=str(uuid4())))
    assert r.status_code == 404
    assert r.json() == {"detail": "Freguesia não encontrada"}


def _valor_praticado(tipo="renda", valor=1500.0, dias=30) -> dict:
    return {"tipo": tipo, "valor": valor, "data_ref": (HOJE - timedelta(days=dias)).isoformat()}


def test_imovel_com_renda_praticada_cria_contributo_anonimo(cliente, repo):
    praticado = _valor_praticado("renda", 1500.0)
    imovel = criar_imovel(cliente, valor_praticado=praticado)
    assert imovel["valor_praticado"] == praticado
    [c] = repo.contributos(ZONA_A, "renda", HOJE - timedelta(days=800))
    assert c.origem == "utilizador" and c.fonte_url is None
    assert (c.valor, c.area_m2, c.tipologia) == (1500.0, AREA, "T2")
    assert c.data_ref.isoformat() == praticado["data_ref"]
    # anónimo (R2, NF04): o contributo não tem utilizador nem imóvel
    assert set(ContributoIn.model_fields) & {"utilizador_id", "imovel_id"} == set()
    assert UTILIZADOR not in c.model_dump_json() and imovel["id"] not in c.model_dump_json()
    assert repo.contributos(ZONA_A, "venda", HOJE - timedelta(days=800)) == []


def test_imovel_sem_valor_praticado_nao_cria_contributo(cliente, repo):
    imovel = criar_imovel(cliente)
    assert imovel["valor_praticado"] is None
    assert repo.contributos(ZONA_A, "venda", date(2000, 1, 1)) == []
    assert repo.contributos(ZONA_A, "renda", date(2000, 1, 1)) == []


def test_pressupostos_do_imovel_usam_o_valor_praticado(cliente):
    praticado = _valor_praticado("renda", 1500.0, dias=30)
    imovel = criar_imovel(cliente, valor_praticado=praticado)
    p = pressupostos(cliente, imovel["id"])
    assert p["renda_mensal"] == 1500.0
    mes = date.fromisoformat(praticado["data_ref"]).strftime("%m/%Y")
    assert p["origem"]["renda_mensal"] == f"Indicado por si: renda praticada ({mes})"


def test_valor_praticado_no_futuro_422(cliente, repo):
    futuro = _valor_praticado() | {"data_ref": (HOJE + timedelta(days=1)).isoformat()}
    r = cliente.post("/api/imoveis", json=dados_imovel(valor_praticado=futuro))
    assert r.status_code == 422
    assert repo.listar_imoveis(UTILIZADOR) == []


def test_valor_praticado_com_mais_de_24_meses_422(cliente, repo):
    antigo = _valor_praticado(dias=800)
    r = cliente.post("/api/imoveis", json=dados_imovel(valor_praticado=antigo))
    assert r.status_code == 422
    assert repo.listar_imoveis(UTILIZADOR) == []
    assert repo.contributos(ZONA_A, "renda", date(2000, 1, 1)) == []
    # valor não positivo e tipo desconhecido também
    for mau in (_valor_praticado(valor=0), _valor_praticado(tipo="outro")):
        assert cliente.post("/api/imoveis", json=dados_imovel(valor_praticado=mau)).status_code == 422


def test_imoveis_do_utilizador(cliente, repo):
    repo.criar_imovel("outro_utilizador", ImovelIn(zona_id=ZONA_B, tipologia="T1", area_m2=50, estado="novo"))
    criado = criar_imovel(cliente)
    assert criado["zona_id"] == str(ZONA_A) and criado["area_m2"] == AREA and "id" in criado
    assert cliente.get("/api/imoveis").json() == [criado]
    assert cliente.get(f"/api/imoveis/{criado['id']}").json() == criado


def test_imovel_de_outro_utilizador_404(cliente, repo):
    dar_creditos(repo, CUSTO_ANALISE)
    dados = ImovelIn(zona_id=ZONA_A, tipologia="T2", area_m2=AREA, estado="bom")
    alheio = repo.criar_imovel("outro_utilizador", dados)
    for caminho in ("", "/estimativa", "/pressupostos"):
        r = cliente.get(f"/api/imoveis/{alheio.id}{caminho}")
        assert r.status_code == 404, caminho
        assert r.json() == {"detail": "Imóvel não encontrado"}
    p = pressupostos(cliente, criar_imovel(cliente)["id"])
    r = pedir_analise(cliente, str(alheio.id), p)
    assert r.status_code == 404
    assert r.json() == {"detail": "Imóvel não encontrado"}
    assert repo.saldo(UTILIZADOR) == CUSTO_ANALISE


def test_estimativa_gratis_nao_debita(cliente, repo):
    dar_creditos(repo, CUSTO_ANALISE)
    imovel = criar_imovel(cliente)
    for _ in range(2):
        r = cliente.get(f"/api/imoveis/{imovel['id']}/estimativa")
        assert r.status_code == 200
    est = r.json()
    assert est["venda"]["mediana"] == pytest.approx(VENDA_A[-1].valor * AREA)
    assert est["renda"]["mediana"] == pytest.approx(RENDA_A[-1].valor * AREA)
    assert repo.saldo(UTILIZADOR) == CUSTO_ANALISE


def test_estimativa_do_imovel_usa_os_contributos_validos(cliente, repo):
    for eur in (5000, 5100, 5200, 5300, 5400):
        repo.criar_contributo(contributo(eur_m2=eur))
    repo.criar_contributo(contributo(eur_m2=100))  # fora do intervalo da venda: não conta
    repo.criar_contributo(contributo(eur_m2=9000, dias=800))  # mais de 24 meses: não conta
    repo.criar_contributo(contributo(eur_m2=9000, zona=ZONA_B))  # outra freguesia
    imovel = criar_imovel(cliente)
    est = cliente.get(f"/api/imoveis/{imovel['id']}/estimativa").json()
    assert est["comparaveis_venda"] == 5
    assert est["dados_insuficientes_venda"] is False
    assert est["venda"]["eur_m2"] == pytest.approx(5200)
    assert est["venda"]["minimo"] == pytest.approx(5100 * AREA)  # 1.º quartil dos 5 válidos
    assert est["venda"]["maximo"] == pytest.approx(5300 * AREA)


# --- pressupostos ------------------------------------------------------------


def test_pressupostos_com_bpstat_em_baixo_usa_taxa_guardada(cliente, repo):
    repo.guardar_taxa(Ponto(periodo="2026-09", valor=2.93))
    p = pressupostos(cliente, criar_imovel(cliente)["id"])
    assert p["taxa_desconto"] == pytest.approx(0.0293)
    assert p["origem"]["taxa_desconto"] == (
        "BPstat, série 12904069, 2026-09 · cópia guardada (BPstat indisponível)"
    )
    assert p["valor_venda"] == pytest.approx(VENDA_A[-1].valor * AREA)
    assert p["renda_mensal"] == pytest.approx(RENDA_A[-1].valor * AREA)


def test_pressupostos_com_bpstat_ativa_usa_e_guarda_a_taxa_nova(cliente, repo):
    """RF09: a BPstat consulta-se a cada pedido de pressupostos."""
    repo.guardar_taxa(Ponto(periodo="2026-09", valor=2.93))
    app.dependency_overrides[obter_bpstat] = lambda: bpstat_ativa
    p = pressupostos(cliente, criar_imovel(cliente)["id"])
    assert p["taxa_desconto"] == pytest.approx(0.0298)
    assert p["origem"]["taxa_desconto"] == "BPstat, série 12904069, 2026-10"
    assert repo.ultima_taxa() == Ponto(periodo="2026-10", valor=2.98)


def test_pressupostos_sem_bpstat_nem_copia_usa_5_por_cento(cliente):
    p = pressupostos(cliente, criar_imovel(cliente)["id"])
    assert p["taxa_desconto"] == 0.05
    assert p["origem"]["taxa_desconto"] == "Valor por omissão: 5 % (BPstat indisponível)"


def test_pressupostos_sem_dados_de_mercado_409(cliente):
    imovel = criar_imovel(cliente, zona_id=str(ZONA_C))
    r = cliente.get(f"/api/imoveis/{imovel['id']}/pressupostos")
    assert r.status_code == 409
    assert r.json() == {"detail": "Sem dados de mercado para esta freguesia"}


# --- análises ----------------------------------------------------------------


def test_analise_sem_saldo_402(cliente, repo):
    imovel = criar_imovel(cliente)
    r = pedir_analise(cliente, imovel["id"], pressupostos(cliente, imovel["id"]))
    assert r.status_code == 402
    assert r.json() == {"detail": "Créditos insuficientes"}
    assert repo.listar_analises(UTILIZADOR) == []


def test_analise_debita_19(cliente, repo):
    dar_creditos(repo, 50)
    imovel = criar_imovel(cliente)
    p = pressupostos(cliente, imovel["id"])
    r = pedir_analise(cliente, imovel["id"], p)
    assert r.status_code == 201
    assert repo.saldo(UTILIZADOR) == 50 - CUSTO_ANALISE
    analise = r.json()
    assert analise["imovel_id"] == imovel["id"]
    assert analise["pressupostos"] == p  # guarda os pressupostos enviados
    assert analise["estimativa"]["venda"]["mediana"] == pytest.approx(VENDA_A[-1].valor * AREA)
    assert analise["explicacao"] is None  # IA falsa que lança (conftest): NF10
    assert analise["resultado"]["vender"]["valor_liquido"] > 0

    assert cliente.get(f"/api/analises/{analise['id']}").json() == analise
    assert cliente.get("/api/analises", params={"imovel_id": imovel["id"]}).json() == [analise]
    assert cliente.get("/api/analises").json() == [analise]
    assert cliente.get("/api/analises", params={"imovel_id": str(uuid4())}).json() == []


def test_saldo_38_da_duas_analises_e_a_terceira_402(cliente, repo):
    """Review Focus 1: cada análise debita uma vez; sem saldo para a 3.ª, nada se grava."""
    dar_creditos(repo, 2 * CUSTO_ANALISE)
    imovel = criar_imovel(cliente)
    p = pressupostos(cliente, imovel["id"])
    estados = [pedir_analise(cliente, imovel["id"], p).status_code for _ in range(3)]
    assert estados == [201, 201, 402]
    assert repo.saldo(UTILIZADOR) == 0
    assert len(repo.listar_analises(UTILIZADOR)) == 2


def test_analise_sem_estimativa_409_nao_debita(cliente, repo):
    dar_creditos(repo, CUSTO_ANALISE)
    p = pressupostos(cliente, criar_imovel(cliente)["id"])
    sem_dados = criar_imovel(cliente, zona_id=str(ZONA_C))
    r = pedir_analise(cliente, sem_dados["id"], p)
    assert r.status_code == 409
    assert r.json() == {"detail": "Sem dados de mercado para esta freguesia"}
    assert repo.saldo(UTILIZADOR) == CUSTO_ANALISE
    assert repo.listar_analises(UTILIZADOR) == []


def test_analise_com_pressupostos_invalidos_422_nao_debita(cliente, repo):
    dar_creditos(repo, CUSTO_ANALISE)
    imovel = criar_imovel(cliente)
    p = pressupostos(cliente, imovel["id"]) | {"taxa_desconto": 0.5}
    assert pedir_analise(cliente, imovel["id"], p).status_code == 422
    assert repo.saldo(UTILIZADOR) == CUSTO_ANALISE


def test_analise_inexistente_404(cliente):
    p = pressupostos(cliente, criar_imovel(cliente)["id"])
    for r in (
        cliente.get(f"/api/analises/{uuid4()}"),
        cliente.post(f"/api/analises/{uuid4()}/simular", json={"pressupostos": p}),
    ):
        assert r.status_code == 404
        assert r.json() == {"detail": "Análise não encontrada"}


def test_simular_nao_debita(cliente, repo):
    dar_creditos(repo, CUSTO_ANALISE)
    imovel = criar_imovel(cliente)
    p = pressupostos(cliente, imovel["id"])
    analise = pedir_analise(cliente, imovel["id"], p).json()
    assert repo.saldo(UTILIZADOR) == 0

    r = cliente.post(f"/api/analises/{analise['id']}/simular", json={"pressupostos": p})
    assert r.status_code == 200
    assert r.json() == analise["resultado"]  # os mesmos pressupostos dão o mesmo resultado

    mais_renda = p | {"renda_mensal": p["renda_mensal"] * 1.5}
    r = cliente.post(f"/api/analises/{analise['id']}/simular", json={"pressupostos": mais_renda})
    assert r.status_code == 200
    assert r.json()["arrendar"]["val"] > analise["resultado"]["arrendar"]["val"]

    assert repo.saldo(UTILIZADOR) == 0
    assert len(repo.listar_analises(UTILIZADOR)) == 1


def test_simular_analise_de_outro_utilizador_404(cliente, repo):
    dar_creditos(repo, CUSTO_ANALISE)
    imovel = criar_imovel(cliente)
    p = pressupostos(cliente, imovel["id"])
    analise = pedir_analise(cliente, imovel["id"], p).json()
    app.dependency_overrides[utilizador_atual] = lambda: "outro_utilizador"
    assert cliente.get(f"/api/analises/{analise['id']}").status_code == 404
    r = cliente.post(f"/api/analises/{analise['id']}/simular", json={"pressupostos": p})
    assert r.status_code == 404
    assert r.json() == {"detail": "Análise não encontrada"}


# --- contributos -------------------------------------------------------------


def test_contributo_devolve_antes_e_depois(cliente, repo):
    for eur in (5000, 5100, 5200, 5300):
        repo.criar_contributo(contributo(eur_m2=eur))
    novo = contributo(eur_m2=5400).model_dump(mode="json")
    r = cliente.post("/api/contributos", json=novo)
    assert r.status_code == 201
    corpo = r.json()
    assert set(corpo) == {"id", "antes", "depois", "conta", "motivo"}
    assert corpo["conta"] is True and corpo["motivo"] is None
    antes, depois = corpo["antes"], corpo["depois"]
    assert antes["comparaveis_venda"] == 4
    assert antes["dados_insuficientes_venda"] is True
    assert antes["venda_eur_m2"] == VENDA_A[-1].valor  # com 4, fica o INE
    assert depois["comparaveis_venda"] == 5
    assert depois["dados_insuficientes_venda"] is False
    assert depois["venda_eur_m2"] == pytest.approx(5200)  # com 5, a mediana dos contributos
    assert antes["renda_eur_m2"] == depois["renda_eur_m2"] == RENDA_A[-1].valor


def test_contributo_em_freguesia_inexistente_404(cliente, repo):
    r = cliente.post("/api/contributos", json=contributo(zona=uuid4()).model_dump(mode="json"))
    assert r.status_code == 404
    assert r.json() == {"detail": "Freguesia não encontrada"}
    assert repo.contributos(ZONA_A, "venda", HOJE - timedelta(days=800)) == []


def test_contributo_invalido_422(cliente):
    futuro = contributo().model_dump(mode="json") | {"data_ref": (HOJE + timedelta(days=1)).isoformat()}
    assert cliente.post("/api/contributos", json=futuro).status_code == 422
    sem_url = contributo().model_dump(mode="json") | {"origem": "fonte_publica"}
    assert cliente.post("/api/contributos", json=sem_url).status_code == 422


def test_contributo_com_mais_de_24_meses_422(cliente):
    velho = contributo().model_dump(mode="json") | {"data_ref": "2020-01-01"}
    r = cliente.post("/api/contributos", json=velho)
    assert r.status_code == 422
    assert "24 meses" in r.json()["detail"][0]["msg"]


@pytest.mark.parametrize(
    ("tipo", "eur_m2", "intervalo"),
    [("renda", 80.0, "1 e 50"), ("renda", 0.5, "1 e 50"), ("venda", 100.0, "500 e 30 000"), ("venda", 40000.0, "500 e 30 000")],
)
def test_contributo_fora_do_intervalo_grava_mas_nao_conta(cliente, repo, tipo, eur_m2, intervalo):
    r = cliente.post("/api/contributos", json=contributo(tipo=tipo, eur_m2=eur_m2).model_dump(mode="json"))
    assert r.status_code == 201
    corpo = r.json()
    assert corpo["conta"] is False
    assert intervalo in corpo["motivo"]
    assert len(repo.contributos(ZONA_A, tipo, HOJE - timedelta(days=800))) == 1


def test_contributos_nao_expoem_utilizador(cliente):
    r = cliente.post("/api/contributos", json=contributo(eur_m2=5000).model_dump(mode="json"))
    contributo_id = r.json()["id"]

    app.dependency_overrides.pop(utilizador_atual)  # a lista é pública
    r = cliente.get(f"/api/zonas/{ZONA_A}/contributos")
    assert r.status_code == 200
    corpo = r.json()
    assert set(corpo) == {"venda", "renda", "por_origem", "lista"}
    assert [set(c) for c in corpo["lista"]] == [CAMPOS_CONTRIBUTO]
    assert UTILIZADOR not in r.text
    assert contributo_id not in r.text


def test_contributos_da_zona_so_contam_os_validos(cliente, repo):
    """R20: contagens, lista e origens só com os contributos válidos dos últimos 24 meses."""
    repo.criar_contributo(contributo(eur_m2=5000, dias=10))
    repo.criar_contributo(
        contributo(eur_m2=5200, dias=40, origem="fonte_publica", fonte_url="https://www.exemplo.pt/anuncio/1")
    )
    repo.criar_contributo(contributo(tipo="renda", eur_m2=15, area=60, dias=20))
    repo.criar_contributo(contributo(eur_m2=100))  # fora do intervalo da venda
    repo.criar_contributo(contributo(tipo="renda", eur_m2=80))  # fora do intervalo da renda
    repo.criar_contributo(contributo(eur_m2=5000, dias=800))  # mais de 24 meses
    repo.criar_contributo(contributo(eur_m2=5000, zona=ZONA_B))  # outra freguesia

    corpo = cliente.get(f"/api/zonas/{ZONA_A}/contributos").json()
    assert corpo["venda"] == 2
    assert corpo["renda"] == 1
    assert corpo["por_origem"] == {"utilizador": 2, "fonte_publica": 1}
    assert len(corpo["lista"]) == 3
    publico = next(c for c in corpo["lista"] if c["origem"] == "fonte_publica")
    assert publico == {
        "tipo": "venda",
        "eur_m2": pytest.approx(5200),
        "tipologia": "T2",
        "data_ref": (HOJE - timedelta(days=40)).isoformat(),
        "origem": "fonte_publica",
        "fonte_url": "https://www.exemplo.pt/anuncio/1",
    }


# --- perfil e geral ----------------------------------------------------------


def test_perfil_ida_e_volta(cliente, repo):
    assert cliente.get("/api/perfil").json() == {"situacao": None, "prioridade": None}
    perfil = {"situacao": "herdei", "prioridade": "rendimento"}
    r = cliente.put("/api/perfil", json=perfil)
    assert r.status_code == 200
    assert r.json() == perfil
    assert cliente.get("/api/perfil").json() == perfil
    assert repo.obter_perfil(UTILIZADOR).situacao == "herdei"


def test_health_e_rota_antiga_removida(cliente):
    assert cliente.get("/health").json() == {"status": "ok"}
    assert cliente.post("/api/analysis", json={}).status_code == 404


def test_perfil_texto_com_mais_de_200_caracteres_422(cliente):
    assert cliente.put("/api/perfil", json={"situacao": "x" * 200, "prioridade": None}).status_code == 200
    assert cliente.put("/api/perfil", json={"situacao": "x" * 201, "prioridade": None}).status_code == 422
    assert cliente.put("/api/perfil", json={"situacao": None, "prioridade": "x" * 201}).status_code == 422


def test_falha_a_gravar_depois_do_debito_regista_para_devolver_creditos(cliente, repo, monkeypatch, caplog):
    dar_creditos(repo, CUSTO_ANALISE)
    imovel = criar_imovel(cliente)
    p = pressupostos(cliente, imovel["id"])

    def falha(uid, analise):
        raise ConnectionError("BD em baixo")

    monkeypatch.setattr(repo, "criar_analise", falha)
    with caplog.at_level("ERROR", logger="app.routers.analises"), pytest.raises(ConnectionError):
        pedir_analise(cliente, imovel["id"], p)
    [registo] = [r for r in caplog.records if r.levelname == "ERROR"]
    texto = registo.getMessage()
    assert UTILIZADOR in texto and str(CUSTO_ANALISE) in texto and "ConnectionError" in texto
    assert "BD em baixo" not in texto


# --- valor praticado guardado (ronda 1) e R56 -----------------------------------


def test_imovel_guardado_com_valor_praticado_antigo_le_se(cliente, repo):
    """O valor aceite hoje não pode rebentar a leitura quando passar dos 24 meses."""
    antigo = {"tipo": "renda", "valor": 1500.0, "data_ref": (HOJE - timedelta(days=900)).isoformat()}
    base = {"id": str(uuid4()), "criado_em": "2026-12-06T10:00:00+00:00", **dados_imovel()}
    assert Imovel.model_validate(base | {"valor_praticado": antigo}).valor_praticado.valor == 1500.0
    guardado = Imovel.model_validate(base | {"valor_praticado": antigo})
    repo._imoveis.setdefault(UTILIZADOR, []).append(guardado)
    r = cliente.get("/api/imoveis")
    assert r.status_code == 200 and r.json()[0]["valor_praticado"] == antigo
    assert cliente.get(f"/api/imoveis/{guardado.id}").status_code == 200


def _zona_so_com_renda(repo):
    zona = repo.guardar_zona("1A0110699", "Zona só com renda", "Lisboa", True)
    repo.guardar_indicadores(zona, "renda_mediana_eur_m2", RENDA_A, "https://exemplo.test")
    return zona


def test_analise_nao_da_409_quando_o_valor_praticado_cobre_a_estimativa_em_falta(cliente, repo):
    zona = _zona_so_com_renda(repo)
    dar_creditos(repo, 2 * CUSTO_ANALISE)
    com_preco = criar_imovel(
        cliente, zona_id=str(zona), valor_praticado=_valor_praticado("venda", 400_000.0)
    )
    p = pressupostos(cliente, com_preco["id"])
    assert p["valor_venda"] == 400_000.0
    assert pedir_analise(cliente, com_preco["id"], p).status_code == 201
    # sem o preço, falta a estimativa de venda: continua a dar 409 e não debita
    sem_preco = criar_imovel(cliente, zona_id=str(zona))
    assert pedir_analise(cliente, sem_preco["id"], p).status_code == 409
    # com uma renda praticada, falta a venda na mesma
    com_renda = criar_imovel(cliente, zona_id=str(zona), valor_praticado=_valor_praticado("renda"))
    assert pedir_analise(cliente, com_renda["id"], p).status_code == 409
    assert repo.saldo(UTILIZADOR) == CUSTO_ANALISE
