"""O motor contra a folha de referência do Excel (RF04–RF07, tolerância de 1 %).

`docs/folha-referencia-indicadores.xlsx` calcula 5 casos só com fórmulas do Excel. Os valores
esperados vêm de lá: o Edu abre a folha no Excel, guarda, e corre
`python3 ~/Desktop/CVPBT-Projeto/scripts/gerar_folha_referencia.py --ler`, que reescreve o bloco
ESPERADOS. Os casos aqui têm de ser iguais aos da folha. Este teste não importa o openpyxl.
"""

from datetime import date, datetime
from uuid import UUID

import pytest

from app.finance import analisar
from app.fiscal import PARAMETROS_2026
from app.schemas import Estimativa, Fonte, Imovel, Intervalo, Pressupostos

ZONA = UUID("00000000-0000-0000-0000-00000000000a")
PARAMETROS = {k: p.valor for k, p in PARAMETROS_2026.items()}
TOLERANCIA = 0.01
MOTIVO = (
    "À espera dos valores do Excel: o Edu abre docs/folha-referencia-indicadores.xlsx no Excel, guarda, "
    "e corre `python3 ~/Desktop/CVPBT-Projeto/scripts/gerar_folha_referencia.py --ler`"
)

# --- ESPERADOS (gerado) ---
ESPERADOS: dict[int, dict[str, float | None]] = {
    1: {"val": None, "tir": None, "coc": None},
    2: {"val": None, "tir": None, "coc": None},
    3: {"val": None, "tir": None, "coc": None, "dscr": None},
    4: {"val": None, "tir": None, "coc": None},
    5: {"val": None, "tir": None, "coc": None},
}
# --- fim ---

# Iguais às entradas da folha (script gerar_folha_referencia.py).
CASOS = {
    1: {  # T2 de 88 m² sem VPT, sem regime
        "imovel": {"tipologia": "T2", "area_m2": 88.0},
        "pressupostos": {
            "valor_venda": 386_496.0,
            "renda_mensal": 1_310.32,
            "manutencao_anual": 792.0,
            "taxa_desconto": 0.0298,
            "valorizacao_anual": 0.03,
        },
    },
    2: {  # T1 com VPT, regime autónomo
        "imovel": {"tipologia": "T1", "area_m2": 52.0, "vpt": 142_000.0},
        "pressupostos": {
            "valor_venda": 265_000.0,
            "renda_mensal": 1_050.0,
            "manutencao_anual": 468.0,
            "condominio_mensal": 45.0,
            "taxa_desconto": 0.0357,
            "valorizacao_anual": 0.03,
            "regime_irs": "autonoma",
        },
    },
    3: {  # T3 com crédito, compra e englobamento
        "imovel": {
            "tipologia": "T3",
            "area_m2": 118.0,
            "vpt": 310_000.0,
            "valor_aquisicao": 280_000.0,
            "data_aquisicao": date(2014, 3, 15),
            "encargos_aquisicao": 12_000.0,
        },
        "pressupostos": {
            "valor_venda": 620_000.0,
            "renda_mensal": 2_100.0,
            "manutencao_anual": 1_062.0,
            "condominio_mensal": 80.0,
            "taxa_desconto": 0.0298,
            "valorizacao_anual": 0.04,
            "regime_irs": "englobamento",
            "taxa_marginal_irs": 0.35,
            "prestacao_mensal_credito": 1_850.0,
        },
    },
    4: {  # horizonte de 10 anos
        "imovel": {"tipologia": "T2", "area_m2": 75.0, "vpt": 180_000.0},
        "pressupostos": {
            "valor_venda": 330_000.0,
            "renda_mensal": 1_250.0,
            "manutencao_anual": 675.0,
            "condominio_mensal": 30.0,
            "taxa_desconto": 0.0298,
            "valorizacao_anual": 0.035,
            "regime_irs": "autonoma",
            "horizonte_anos": 10,
        },
    },
    5: {  # valorização negativa
        "imovel": {"tipologia": "T3", "area_m2": 95.0, "vpt": 200_000.0},
        "pressupostos": {
            "valor_venda": 410_000.0,
            "renda_mensal": 1_500.0,
            "manutencao_anual": 855.0,
            "taxa_desconto": 0.0298,
            "valorizacao_anual": -0.02,
        },
    },
}


def _estimativa() -> Estimativa:
    """Mínima: o motor não a usa nas contas."""
    intervalo = Intervalo(minimo=90.0, mediana=100.0, maximo=110.0, eur_m2=1.0)
    return Estimativa(
        zona_id=ZONA,
        venda_eur_m2=1.0,
        renda_eur_m2=1.0,
        comparaveis_venda=0,
        comparaveis_renda=0,
        dados_insuficientes_venda=True,
        dados_insuficientes_renda=True,
        fonte_venda=Fonte(nome="INE", periodo="2025T4", url="https://www.ine.pt/xurl/indx/0012234/PT"),
        fonte_renda=Fonte(nome="INE", periodo="2024", url="https://www.ine.pt/xurl/indx/0012600/PT"),
        valorizacao_anual=None,
        serie_venda=[],
        venda=intervalo,
        renda=intervalo,
    )


def _arrendar(caso: int):
    dados = CASOS[caso]
    imovel = Imovel(
        id=UUID(int=caso),
        criado_em=datetime(2026, 12, 6, 10, 0),
        zona_id=ZONA,
        estado="bom",
        **dados["imovel"],
    )
    pressupostos = Pressupostos(**dados["pressupostos"])
    return analisar(imovel, _estimativa(), pressupostos, PARAMETROS).arrendar


def _confere(caso: int, indicador: str, motor: float | None) -> None:
    esperado = ESPERADOS[caso][indicador]
    assert motor is not None, f"caso {caso}: o motor não deu {indicador}"
    assert abs(motor - esperado) <= TOLERANCIA * abs(esperado), (
        f"caso {caso}, {indicador}: motor {motor!r} contra folha {esperado!r}"
    )


def _sem_valores_do_excel(caso: int) -> bool:
    return any(v is None for v in ESPERADOS[caso].values())


def _verifica(caso: int) -> None:
    if _sem_valores_do_excel(caso):
        pytest.skip(MOTIVO)
    arrendar = _arrendar(caso)
    _confere(caso, "val", arrendar.val)
    _confere(caso, "tir", arrendar.tir)
    _confere(caso, "coc", arrendar.cash_on_cash)
    if "dscr" in ESPERADOS[caso]:
        _confere(caso, "dscr", arrendar.dscr)
    else:
        assert arrendar.dscr is None  # sem crédito, o DSCR não se aplica


def test_caso_1_dentro_de_1_por_cento():
    _verifica(1)


def test_caso_2_dentro_de_1_por_cento():
    _verifica(2)


def test_caso_3_dentro_de_1_por_cento():
    _verifica(3)


def test_caso_4_dentro_de_1_por_cento():
    _verifica(4)


def test_caso_5_dentro_de_1_por_cento():
    _verifica(5)


def test_horizonte_e_valorizacao_dos_casos():
    """Os casos 4 e 5 exercitam o que dizem: 10 anos e valorização negativa."""
    assert len(_arrendar(4).fluxos) == 11
    assert all(len(_arrendar(c).fluxos) == 6 for c in (1, 2, 3, 5))
    assert CASOS[5]["pressupostos"]["valorizacao_anual"] < 0
