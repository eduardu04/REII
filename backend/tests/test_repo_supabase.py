"""Testes do SupabaseRepo com um cliente falso (sem rede)."""

from datetime import UTC, date, datetime
from types import SimpleNamespace
from uuid import UUID, uuid4

import pytest
from postgrest.exceptions import APIError

from app.repo import SaldoInsuficiente
from app.repo_supabase import SupabaseRepo
from app.schemas import (
    Analise,
    ContributoIn,
    Estimativa,
    Fonte,
    ImovelIn,
    Intervalo,
    Perfil,
    Ponto,
    Pressupostos,
    Resultado,
    ValorPraticadoIn,
)

ZONA = UUID("00000000-0000-0000-0000-00000000000a")


class FakeQuery:
    """Regista a cadeia de chamadas e devolve a resposta configurada no `execute`."""

    def __init__(self, cliente: "FakeClient", nome: str, tipo: str) -> None:
        self.cliente = cliente
        self.nome = nome
        self.tipo = tipo  # "table" ou "rpc"
        self.chamadas: list[tuple[str, tuple, dict]] = []

    def __getattr__(self, metodo: str):
        def registar(*args, **kwargs):
            self.chamadas.append((metodo, args, kwargs))
            return self

        return registar

    def execute(self):
        self.cliente.consultas.append(self)
        if self.cliente.respostas:
            resposta = self.cliente.respostas.pop(0)
        elif any(m == "insert" for m, _, _ in self.chamadas):
            resposta = [self.chamada("insert")[0][0]]  # a BD devolve a linha inserida
        else:
            resposta = []
        if isinstance(resposta, Exception):
            raise resposta
        return SimpleNamespace(data=resposta)

    def chamada(self, metodo: str):
        return next((a, k) for m, a, k in self.chamadas if m == metodo)


class FakeClient:
    def __init__(self, respostas: list | None = None) -> None:
        self.respostas = list(respostas or [])
        self.consultas: list[FakeQuery] = []

    def table(self, nome: str) -> FakeQuery:
        return FakeQuery(self, nome, "table")

    def rpc(self, nome: str, params: dict) -> FakeQuery:
        q = FakeQuery(self, nome, "rpc")
        q.chamadas.append(("params", (params,), {}))
        return q


def test_debitar_chama_a_rpc_e_devolve_o_saldo():
    cliente = FakeClient([12])
    repo = SupabaseRepo(cliente)
    assert repo.debitar("user_1", 19) == 12
    q = cliente.consultas[0]
    assert q.tipo == "rpc" and q.nome == "debitar_creditos"
    assert q.chamada("params")[0][0] == {"p_uid": "user_1", "p_n": 19}


def test_debitar_mapeia_saldo_insuficiente():
    erro = APIError({"message": "saldo_insuficiente", "code": "P0001"})
    repo = SupabaseRepo(FakeClient([erro]))
    with pytest.raises(SaldoInsuficiente):
        repo.debitar("user_1", 19)


def test_debitar_propaga_outros_erros():
    erro = APIError({"message": "connection refused", "code": "XX000"})
    repo = SupabaseRepo(FakeClient([erro]))
    with pytest.raises(APIError):
        repo.debitar("user_1", 19)


@pytest.mark.parametrize("devolvido", [True, False])
def test_creditar_pagamento_devolve_o_booleano_da_rpc(devolvido):
    cliente = FakeClient([devolvido])
    repo = SupabaseRepo(cliente)
    assert repo.creditar_pagamento("cs_test_1", "user_1", "familia", 64) is devolvido
    q = cliente.consultas[0]
    assert q.nome == "creditar_pagamento"
    assert q.chamada("params")[0][0] == {
        "p_sessao": "cs_test_1",
        "p_uid": "user_1",
        "p_pacote": "familia",
        "p_creditos": 64,
    }


def test_saldo_faz_upsert_sem_repor_o_saldo():
    cliente = FakeClient([[{"id": "user_1"}], [{"saldo": 7}]])
    repo = SupabaseRepo(cliente)
    assert repo.saldo("user_1") == 7
    upsert, leitura = cliente.consultas
    assert upsert.nome == "utilizadores"
    args, kwargs = upsert.chamada("upsert")
    assert args[0] == {"id": "user_1"}  # sem `saldo`: não repõe o existente
    assert kwargs["ignore_duplicates"] is True
    assert kwargs["on_conflict"] == "id"
    assert leitura.chamada("eq")[0] == ("id", "user_1")


def test_guardar_perfil_nao_toca_no_saldo():
    cliente = FakeClient([[]])
    repo = SupabaseRepo(cliente)
    repo.guardar_perfil("user_1", Perfil(situacao="herdei", prioridade="liquidez"))
    args, kwargs = cliente.consultas[0].chamada("upsert")
    assert args[0] == {"id": "user_1", "situacao": "herdei", "prioridade": "liquidez"}
    assert kwargs["on_conflict"] == "id"


def test_obter_perfil_sem_linha_devolve_perfil_vazio():
    repo = SupabaseRepo(FakeClient([[]]))
    assert repo.obter_perfil("user_1") == Perfil()


def _analise() -> Analise:
    return Analise(
        id=uuid4(),
        imovel_id=uuid4(),
        pressupostos=Pressupostos(
            valor_venda=400000,
            renda_mensal=1500,
            manutencao_anual=1200,
            taxa_desconto=0.04,
            valorizacao_anual=0.02,
        ),
        estimativa=Estimativa(
            zona_id=ZONA,
            venda_eur_m2=5000,
            renda_eur_m2=17.5,
            comparaveis_venda=6,
            comparaveis_renda=5,
            dados_insuficientes_venda=False,
            dados_insuficientes_renda=False,
            fonte_venda=Fonte(nome="INE", periodo="2025T2", url="https://exemplo.pt/ine"),
            fonte_renda=Fonte(nome="INE", periodo="2024", url="https://exemplo.pt/ine"),
            valorizacao_anual=0.03,
            serie_venda=[Ponto(periodo="2025T1", valor=4900)],
            venda=Intervalo(minimo=4500, mediana=5000, maximo=5500, eur_m2=5000),
            renda=None,
        ),
        resultado=Resultado.model_validate(
            {
                "vender": {
                    "nome": "vender",
                    "valor_liquido": 370000,
                    "val": None,
                    "tir": None,
                    "cash_on_cash": None,
                    "dscr": None,
                    "nao_aplicavel": {"tir": "sem mudança de sinal"},
                    "fluxos": [370000.0],
                },
                "arrendar": {
                    "nome": "arrendar",
                    "valor_liquido": None,
                    "val": 1000.5,
                    "tir": 0.05,
                    "cash_on_cash": None,
                    "dscr": None,
                    "fluxos": [-1.0, 2.0],
                },
                "renda_equilibrio_mensal": None,
                "cenarios": [{"nome": "central", "val": 1.0, "tir": 0.04}],
                "fiscal": {
                    "imi_anual": 100.0,
                    "selo": None,
                    "irs_rendas_anual": None,
                    "mais_valia_hoje": {"saldo": 1.0, "a_englobar": 0.5, "imposto": 0.2},
                    "mais_valia_fim": None,
                },
                "avisos": ["aviso"],
            }
        ),
        explicacao="Texto da explicação.",
        criado_em=datetime(2026, 12, 6, 10, 0, tzinfo=UTC),
    )


def test_criar_analise_e_ida_e_volta():
    original = _analise()
    cliente = FakeClient()
    guardada = SupabaseRepo(cliente).criar_analise("user_1", original)

    linha = cliente.consultas[0].chamada("insert")[0][0]
    assert linha["utilizador_id"] == "user_1"
    assert linha["creditos"] == 19
    assert set(linha["entradas"]) == {"pressupostos", "estimativa"}
    assert guardada == original

    # leitura: linha -> modelo igual ao original
    assert SupabaseRepo(FakeClient([[linha]])).obter_analise("user_1", original.id) == original
    lista = SupabaseRepo(FakeClient([[linha]])).listar_analises("user_1", original.imovel_id)
    assert lista == [original]


def test_criar_imovel_e_listar():
    cliente = FakeClient()
    repo = SupabaseRepo(cliente)
    dados = ImovelIn(
        zona_id=ZONA,
        tipologia="T2",
        area_m2=80,
        estado="bom",
        vpt=150000,
        data_aquisicao=date(2015, 3, 1),
    )
    novo_id = uuid4()
    cliente.respostas = [
        [
            {
                **dados.model_dump(mode="json"),
                "id": str(novo_id),
                "utilizador_id": "user_1",
                "criado_em": "2026-12-06T10:00:00+00:00",
            }
        ]
    ]
    imovel = repo.criar_imovel("user_1", dados)
    linha = cliente.consultas[0].chamada("insert")[0][0]
    assert linha["utilizador_id"] == "user_1"
    assert linha["data_aquisicao"] == "2015-03-01"
    assert imovel.id == novo_id
    assert imovel.vpt == 150000 and imovel.data_aquisicao == date(2015, 3, 1)


def test_criar_imovel_grava_e_le_o_valor_praticado():
    cliente = FakeClient()
    repo = SupabaseRepo(cliente)
    praticado = ValorPraticadoIn(tipo="renda", valor=1500, data_ref=date.today())
    dados = ImovelIn(zona_id=ZONA, tipologia="T2", area_m2=80, estado="bom", valor_praticado=praticado)
    cliente.respostas = [
        [
            {
                **dados.model_dump(mode="json"),
                "id": str(uuid4()),
                "utilizador_id": "user_1",
                "criado_em": "2026-12-06T10:00:00+00:00",
            }
        ]
    ]
    imovel = repo.criar_imovel("user_1", dados)
    linha = cliente.consultas[0].chamada("insert")[0][0]
    assert linha["valor_praticado"] == {"tipo": "renda", "valor": 1500.0, "data_ref": date.today().isoformat()}
    assert imovel.valor_praticado.model_dump() == praticado.model_dump()


def test_guardar_explicacao_filtra_por_id_e_utilizador():
    cliente = FakeClient()
    repo = SupabaseRepo(cliente)
    id_ = uuid4()
    repo.guardar_explicacao("user_1", id_, "Texto.")
    q = cliente.consultas[0]
    assert q.nome == "analises"
    assert q.chamada("update")[0][0] == {"explicacao": "Texto."}
    assert [(m, a) for m, a, _ in q.chamadas if m == "eq"] == [
        ("eq", ("utilizador_id", "user_1")),
        ("eq", ("id", str(id_))),
    ]


def test_contributos_filtra_por_zona_tipo_e_data():
    cliente = FakeClient(
        [
            [
                {
                    "zona_id": str(ZONA),
                    "tipo": "renda",
                    "valor": 1200,
                    "area_m2": 70,
                    "tipologia": "T2",
                    "data_ref": "2026-10-01",
                    "origem": "fonte_publica",
                    "fonte_url": "https://exemplo.pt/anuncio",
                }
            ]
        ]
    )
    res = SupabaseRepo(cliente).contributos(ZONA, "renda", date(2026, 1, 1))
    assert len(res) == 1 and isinstance(res[0], ContributoIn)
    assert res[0].origem == "fonte_publica"
    q = cliente.consultas[0]
    assert ("zona_id", str(ZONA)) in [a for m, a, _ in q.chamadas if m == "eq"]
    assert ("tipo", "renda") in [a for m, a, _ in q.chamadas if m == "eq"]
    assert q.chamada("gte")[0] == ("data_ref", "2026-01-01")


def test_guardar_zona_faz_upsert_por_codigo_ine():
    cliente = FakeClient([[{"id": str(ZONA)}]])
    novo = SupabaseRepo(cliente).guardar_zona("1A0110601", "Alvalade", "Lisboa", True)
    assert novo == ZONA
    args, kwargs = cliente.consultas[0].chamada("upsert")
    assert args[0] == {
        "codigo_ine": "1A0110601",
        "nome": "Alvalade",
        "concelho": "Lisboa",
        "piloto": True,
    }
    assert kwargs["on_conflict"] == "codigo_ine"


def test_guardar_indicadores_faz_upsert_por_zona_indicador_periodo():
    cliente = FakeClient([[]])
    SupabaseRepo(cliente).guardar_indicadores(
        ZONA, "venda_mediana_eur_m2", [Ponto(periodo="2025T1", valor=4900)], "https://exemplo.pt"
    )
    args, kwargs = cliente.consultas[0].chamada("upsert")
    assert args[0] == [
        {
            "zona_id": str(ZONA),
            "indicador": "venda_mediana_eur_m2",
            "periodo": "2025T1",
            "valor": 4900,
            "fonte_url": "https://exemplo.pt",
        }
    ]
    assert kwargs["on_conflict"] == "zona_id,indicador,periodo"


def test_indicadores_devolve_ordenado_e_com_as_duas_chaves():
    cliente = FakeClient(
        [
            [
                {"indicador": "venda_mediana_eur_m2", "periodo": "2025T1", "valor": 4900},
                {"indicador": "venda_mediana_eur_m2", "periodo": "2025T2", "valor": 5000},
            ]
        ]
    )
    res = SupabaseRepo(cliente).indicadores(ZONA)
    assert res["venda_mediana_eur_m2"] == [
        Ponto(periodo="2025T1", valor=4900),
        Ponto(periodo="2025T2", valor=5000),
    ]
    assert res["renda_mediana_eur_m2"] == []
    assert cliente.consultas[0].chamada("order")[0][0] == "periodo"


def test_parametros_devolve_floats():
    cliente = FakeClient([[{"parametro": "imi_taxa", "valor": "0.3"}, {"parametro": "x", "valor": 2}]])
    assert SupabaseRepo(cliente).parametros(2026) == {"imi_taxa": 0.3, "x": 2.0}


def test_guardar_parametro_faz_upsert_por_parametro_e_ano():
    cliente = FakeClient([[]])
    SupabaseRepo(cliente).guardar_parametro(2026, "imi_taxa", 0.3, "%", "https://exemplo.pt")
    args, kwargs = cliente.consultas[0].chamada("upsert")
    assert args[0] == {
        "ano": 2026,
        "parametro": "imi_taxa",
        "valor": 0.3,
        "unidade": "%",
        "fonte_url": "https://exemplo.pt",
    }
    assert kwargs["on_conflict"] == "parametro,ano"


def test_taxa_bpstat():
    cliente = FakeClient([[{"periodo": "2026-10", "valor": 3.4}]])
    ponto = SupabaseRepo(cliente).ultima_taxa()
    assert ponto == Ponto(periodo="2026-10", valor=3.4)
    q = cliente.consultas[0]
    assert ("serie", "12904069") in [a for m, a, _ in q.chamadas if m == "eq"]
    assert SupabaseRepo(FakeClient([[]])).ultima_taxa() is None

    cliente = FakeClient([[]])
    SupabaseRepo(cliente).guardar_taxa(Ponto(periodo="2026-10", valor=3.4))
    args, kwargs = cliente.consultas[0].chamada("upsert")
    assert args[0]["serie"] == "12904069" and args[0]["unidade"] == "%"
    assert args[0]["fonte_url"].startswith("https://")
    assert kwargs["on_conflict"] == "serie,periodo"


def test_get_repo_sem_variaveis_da_bd_da_erro_claro(monkeypatch):
    from app.config import get_settings
    from app.deps import get_repo

    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_SECRET_KEY", raising=False)
    monkeypatch.setattr("app.config.load_dotenv", lambda *a, **k: None)
    get_settings.cache_clear()
    get_repo.cache_clear()
    try:
        with pytest.raises(RuntimeError, match="SUPABASE_URL"):
            get_repo()
    finally:
        get_settings.cache_clear()
        get_repo.cache_clear()


def test_contributos_salta_linha_invalida_e_avisa_so_o_id(caplog):
    boa = {
        "zona_id": str(ZONA), "tipo": "renda", "valor": 1200, "area_m2": 70, "tipologia": "T2",
        "data_ref": date.today().isoformat(), "origem": "utilizador", "fonte_url": None,
    }
    estragada = boa | {"id": "linha-42", "origem": "fonte_publica", "fonte_url": None, "valor": 999}
    cliente = FakeClient([[estragada, boa]])
    with caplog.at_level("WARNING", logger="app.repo_supabase"):
        res = SupabaseRepo(cliente).contributos(ZONA, "renda", date(2026, 1, 1))
    assert len(res) == 1 and res[0].valor == 1200
    [registo] = caplog.records
    assert "linha-42" in registo.getMessage() and "999" not in registo.getMessage()


def test_imovel_com_valor_praticado_antigo_le_se_sem_erro():
    linha = {
        "id": str(uuid4()),
        "utilizador_id": "user_1",
        "criado_em": "2026-12-06T10:00:00+00:00",
        "zona_id": str(ZONA),
        "tipologia": "T2",
        "area_m2": 80,
        "estado": "bom",
        "valor_praticado": {"tipo": "renda", "valor": 1500, "data_ref": "2024-06-01"},  # há mais de 24 meses
    }
    repo = SupabaseRepo(FakeClient([[linha]]))
    [imovel] = repo.listar_imoveis("user_1")
    assert imovel.valor_praticado.valor == 1500
