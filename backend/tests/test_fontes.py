"""Importação do INE e da BPstat. Nenhum teste usa a rede: as fixtures são cortes de respostas reais."""

import json
from datetime import date
from pathlib import Path

import httpx
import pytest

from app.fontes.bpstat import URL_BPSTAT, ler_bpstat, taxa_atual
from app.fontes.ine import (
    LinhaINE,
    ler_ine,
    periodo_ordenavel,
    periodos_venda,
    url_xurl,
)
from app.repo import MemoryRepo
from app.schemas import Ponto
from scripts import importar_bpstat, importar_ine

FIXTURES = Path(__file__).parent / "fixtures"


def carregar(nome: str):
    return json.loads((FIXTURES / nome).read_text(encoding="utf-8"))


class RespostaFalsa:
    def __init__(self, corpo, estado: int = 200) -> None:
        self._corpo = corpo
        self.status_code = estado

    def json(self):
        return self._corpo

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise httpx.HTTPStatusError("erro", request=None, response=None)  # type: ignore[arg-type]


def obter_falso(url: str, **_kwargs) -> RespostaFalsa:
    if "varcd=0012234" in url:
        return RespostaFalsa(carregar("ine_0012234.json"))
    if "varcd=0012600" in url:
        return RespostaFalsa(carregar("ine_0012600.json"))
    if "12904069" in url:
        return RespostaFalsa(carregar("bpstat_12904069.json"))
    raise AssertionError(f"pedido inesperado: {url}")


def test_ine_filtra_freguesias_de_lisboa():
    linhas = ler_ine(carregar("ine_0012234.json"), "venda_mediana_eur_m2")
    assert {l.geocod for l in linhas} == {"1A0110601", "1A0110602", "1A0110608"}
    assert len(linhas) == 3  # o Porto, outro concelho e o total de Lisboa (1A01106) ficam de fora
    assert all(isinstance(l, LinhaINE) for l in linhas)


def test_ine_venda_so_categoria_total():
    resposta = carregar("ine_0012234.json")
    linhas = ler_ine(resposta, "venda_mediana_eur_m2")
    ajuda = next(l for l in linhas if l.geocod == "1A0110601")
    totais = {
        r["geocod"]: float(r["valor"])
        for r in next(iter(resposta[0]["Dados"].values()))
        if r.get("dim_3_t") == "Total"
    }
    assert ajuda.valor == totais["1A0110601"]
    assert ajuda.freguesia == "Ajuda"
    assert ajuda.periodo == "2025T4"


def test_ine_renda_nao_tem_categoria_e_periodo_anual():
    linhas = ler_ine(carregar("ine_0012600.json"), "renda_mediana_eur_m2")
    assert len(linhas) == 3
    assert {l.periodo for l in linhas} == {"2024"}


def test_ine_ignora_valores_nao_numericos_e_respostas_sem_dados():
    resposta = [
        {
            "Dados": {
                "2.º Trimestre de 2026": [
                    {"geocod": "1A0110601", "geodsg": "Ajuda", "dim_3_t": "Total", "valor": "x"},
                    {"geocod": "1A0110602", "geodsg": "Alcântara", "dim_3_t": "Total", "valor": ""},
                    {"geocod": "1A0110608", "geodsg": "Benfica", "dim_3_t": "Total", "ind_string": "-"},
                    {"geocod": "1A0110611", "geodsg": "Carnide", "dim_3_t": "Total", "valor": "4690"},
                ]
            }
        }
    ]
    linhas = ler_ine(resposta, "venda_mediana_eur_m2")
    assert [(l.freguesia, l.valor, l.periodo) for l in linhas] == [("Carnide", 4690.0, "2026T2")]
    # período pedido que o INE ainda não tem: resposta de erro, sem «Dados»
    assert ler_ine([{"Sucesso": {"Falso": [{"Cod": "4"}]}}], "venda_mediana_eur_m2") == []


def test_periodos_venda_desde_2019_ate_ao_trimestre_de_hoje():
    periodos = periodos_venda(date(2026, 12, 6))
    assert periodos[0] == "S5A20191"
    assert periodos[-1] == "S5A20264"
    assert len(periodos) == 32  # 8 anos x 4 trimestres, sem repetidos
    assert len(set(periodos)) == 32
    assert "S5A20212" in periodos  # o ponto de há 5 anos de 2026T2 (valorização anual)
    assert periodos_venda(date(2026, 5, 1))[-1] == "S5A20262"


def test_periodo_ordenavel():
    assert periodo_ordenavel("2.º Trimestre de 2026") == "2026T2"
    assert periodo_ordenavel("2º Trimestre de 2026") == "2026T2"
    assert periodo_ordenavel("4.º Trimestre de 2025") == "2025T4"
    assert periodo_ordenavel("2024") == "2024"
    with pytest.raises(ValueError):
        periodo_ordenavel("abril")


def test_bpstat_ultima_observacao():
    assert ler_bpstat(carregar("bpstat_12904069.json")) == Ponto(periodo="2026-10", valor=2.98)


def test_bpstat_salta_observacoes_nulas_e_aguenta_lixo():
    resposta = carregar("bpstat_12904069.json")
    resposta["value"][-1] = None
    assert ler_bpstat(resposta) == Ponto(periodo="2026-09", valor=2.93)
    resposta["value"] = [None] * len(resposta["value"])
    assert ler_bpstat(resposta) is None
    assert ler_bpstat({"inesperado": True}) is None


def test_taxa_atual_grava_a_nova():
    repo = MemoryRepo()
    repo.guardar_taxa(Ponto(periodo="2020-01", valor=1.0))
    pedidos = []

    def obter(url, **kwargs):
        pedidos.append((url, kwargs))
        return obter_falso(url)

    taxa, da_copia = taxa_atual(repo, obter)
    assert (taxa, da_copia) == (Ponto(periodo="2026-10", valor=2.98), False)
    assert repo.ultima_taxa() == Ponto(periodo="2026-10", valor=2.98)
    assert pedidos[0][0] == URL_BPSTAT
    assert pedidos[0][1]["timeout"] == 3


def test_taxa_atual_falha_usa_guardada():
    repo = MemoryRepo()
    repo.guardar_taxa(Ponto(periodo="2026-09", valor=2.93))

    def obter(url, **kwargs):
        raise httpx.ConnectError("sem rede")

    assert taxa_atual(repo, obter) == (Ponto(periodo="2026-09", valor=2.93), True)


def test_taxa_atual_resposta_invalida_usa_guardada():
    repo = MemoryRepo()
    repo.guardar_taxa(Ponto(periodo="2026-09", valor=2.93))
    assert taxa_atual(repo, lambda url, **kw: RespostaFalsa({"x": 1})) == (
        Ponto(periodo="2026-09", valor=2.93),
        True,
    )
    assert taxa_atual(repo, lambda url, **kw: RespostaFalsa({}, estado=500)) == (
        Ponto(periodo="2026-09", valor=2.93),
        True,
    )


def test_taxa_atual_sem_guardada_devolve_none():
    def obter(url, **kwargs):
        raise httpx.ReadTimeout("lento")

    assert taxa_atual(MemoryRepo(), obter) == (None, False)


def test_importar_ine_grava_zonas_e_indicadores():
    repo = MemoryRepo()
    pedidos: list[str] = []

    def obter(url, **kwargs):
        pedidos.append(url)
        return obter_falso(url)

    resumo = importar_ine.importar(repo, obter, pausa=0)

    zonas = repo.listar_zonas()
    assert {z["codigo_ine"] for z in zonas} == {"1A0110601", "1A0110602", "1A0110608"}
    assert all(z["concelho"] == "Lisboa" and z["piloto"] is True for z in zonas)
    assert {z["nome"] for z in zonas} == {"Ajuda", "Alcântara", "Benfica"}
    assert resumo["zonas"] == 3

    ajuda = next(z for z in zonas if z["codigo_ine"] == "1A0110601")
    ind = repo.indicadores(ajuda["id"])
    # o falso devolve sempre o mesmo período: os repetidos não podem chegar duplicados ao repo
    assert [p.periodo for p in ind["venda_mediana_eur_m2"]] == ["2025T4"]
    assert [p.periodo for p in ind["renda_mediana_eur_m2"]] == ["2024"]

    assert any("varcd=0012234&Dim1=S5A" in u for u in pedidos)
    assert any("varcd=0012600&Dim1=S7A2020" in u for u in pedidos)
    assert any("varcd=0012600&Dim1=S7A2024" in u for u in pedidos)
    assert all(u.startswith("https://www.ine.pt/ine/json_indicador/pindica.jsp?op=2&") for u in pedidos)
    assert url_xurl("0012234") == "https://www.ine.pt/xurl/indx/0012234/PT"


def test_importar_ine_fonte_url_certa():
    class RepoEspia(MemoryRepo):
        def __init__(self):
            super().__init__()
            self.fontes: set[tuple[str, str]] = set()

        def guardar_indicadores(self, zona_id, indicador, pontos, fonte_url):
            self.fontes.add((indicador, fonte_url))
            super().guardar_indicadores(zona_id, indicador, pontos, fonte_url)

    repo = RepoEspia()
    importar_ine.importar(repo, obter_falso, pausa=0)
    assert repo.fontes == {
        ("venda_mediana_eur_m2", "https://www.ine.pt/xurl/indx/0012234/PT"),
        ("renda_mediana_eur_m2", "https://www.ine.pt/xurl/indx/0012600/PT"),
    }


def test_importar_ine_repete_pedido_quando_ha_429():
    chamadas = {"n": 0}

    def obter(url, **kwargs):
        chamadas["n"] += 1
        if chamadas["n"] == 1:
            return RespostaFalsa(None, estado=429)
        return obter_falso(url)

    esperas: list[float] = []
    repo = MemoryRepo()
    importar_ine.importar(repo, obter, pausa=0, esperar=esperas.append)
    assert esperas  # esperou antes de repetir
    assert len(repo.listar_zonas()) == 3


def test_importar_bpstat_grava_a_taxa():
    repo = MemoryRepo()
    resumo = importar_bpstat.importar(repo, obter_falso)
    assert repo.ultima_taxa() == Ponto(periodo="2026-10", valor=2.98)
    assert resumo["taxa"] == Ponto(periodo="2026-10", valor=2.98)


def test_importar_ine_avisa_se_nao_forem_24_freguesias(capsys, monkeypatch):
    assert importar_ine.aviso_freguesias(24) is None
    assert "24" in importar_ine.aviso_freguesias(3) and "3" in importar_ine.aviso_freguesias(3)
    monkeypatch.setattr("app.deps.get_repo", lambda: MemoryRepo())
    monkeypatch.setattr(importar_ine, "importar", lambda repo: {"zonas": 3, "pontos": 10, "pedidos": 2})
    importar_ine.main()
    saida = capsys.readouterr().out
    assert "AVISO" in saida and "24" in saida
