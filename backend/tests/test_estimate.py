"""Estimativa de mercado: INE + contributos, com o limiar de 5 (RF02, RF03, NF05)."""

from datetime import date
from uuid import UUID

import pytest

from app.estimate import contributo_valido, estimar_imovel, estimar_zona
from app.schemas import ContributoIn, Fonte, Ponto

ZONA = UUID("00000000-0000-0000-0000-00000000000a")
OUTRA_ZONA = UUID("00000000-0000-0000-0000-00000000000b")
HOJE = date(2026, 12, 6)
RECENTE = date(2026, 6, 1)

FONTE_INE_VENDA = Fonte(
    nome="INE, indicador 0012234", periodo="2026T2", url="https://www.ine.pt/xurl/indx/0012234/PT"
)
FONTE_INE_RENDA = Fonte(
    nome="INE, indicador 0012600", periodo="2024", url="https://www.ine.pt/xurl/indx/0012600/PT"
)


def contributo(
    tipo: str, valor: float, area: float = 100.0, data_ref: date = RECENTE, zona=ZONA
) -> ContributoIn:
    """`valor` é a renda mensal ou o preço total; com 100 m², o €/m² é `valor / 100`."""
    return ContributoIn(
        zona_id=zona, tipo=tipo, valor=valor, area_m2=area, tipologia="T2", data_ref=data_ref
    )


def rendas(*eur_m2: float) -> list[ContributoIn]:
    return [contributo("renda", v * 100) for v in eur_m2]


def vendas(*eur_m2: float) -> list[ContributoIn]:
    return [contributo("venda", v * 100) for v in eur_m2]


def serie_trimestral(valores: dict[str, float] | None = None, base: float = 4000.0) -> list[Ponto]:
    """Trimestres de 2019T4 a 2026T2 (como o INE real), com `base` onde não se indica valor."""
    valores = valores or {}
    periodos = [f"{ano}T{t}" for ano in range(2019, 2027) for t in range(1, 5)]
    return [
        Ponto(periodo=p, valor=valores.get(p, base)) for p in periodos if "2019T4" <= p <= "2026T2"
    ]


def indicadores(venda: float = 5000.0, renda: float = 15.0) -> dict[str, list[Ponto]]:
    return {
        "venda_mediana_eur_m2": serie_trimestral({"2026T2": venda}),
        "renda_mediana_eur_m2": [Ponto(periodo="2023", valor=14.0), Ponto(periodo="2024", valor=renda)],
    }


# --- estimar_zona -------------------------------------------------------------


def test_estimar_zona_4_contributos_dados_insuficientes():
    z = estimar_zona(ZONA, indicadores(renda=15.0), [], rendas(18, 19, 20, 21), HOJE)
    assert z.dados_insuficientes_renda is True
    assert z.renda_eur_m2 == 15.0  # fica a referência do INE
    assert z.comparaveis_renda == 4
    assert z.fonte_renda == FONTE_INE_RENDA


def test_estimar_zona_5_contributos_incorpora():
    z = estimar_zona(ZONA, indicadores(renda=15.0), [], rendas(18, 19, 20, 21, 30), HOJE)
    assert z.dados_insuficientes_renda is False
    assert z.renda_eur_m2 == 20.0  # mediana dos contributos, não a média nem o INE
    assert z.comparaveis_renda == 5
    assert z.fonte_renda == Fonte(nome="Contributos REII (n=5)", periodo="últimos 24 meses", url="")
    # a venda não tem contributos: fica o INE
    assert z.dados_insuficientes_venda is True
    assert z.venda_eur_m2 == 5000.0
    assert z.comparaveis_venda == 0
    assert z.fonte_venda == FONTE_INE_VENDA


def test_estimar_zona_5_contributos_de_venda_com_mediana_par():
    z = estimar_zona(ZONA, indicadores(), vendas(5000, 5200, 5400, 5600, 5800, 9000), [], HOJE)
    assert z.dados_insuficientes_venda is False
    assert z.venda_eur_m2 == 5500.0  # (5400 + 5600) / 2
    assert z.comparaveis_venda == 6
    assert z.fonte_venda.nome == "Contributos REII (n=6)"


def test_contributo_fora_do_intervalo_nao_conta():
    # renda: 1–50 €/m², limites incluídos (100 m²)
    assert contributo_valido(contributo("renda", 100), HOJE)  # 1 €/m²
    assert contributo_valido(contributo("renda", 5000), HOJE)  # 50 €/m²
    assert not contributo_valido(contributo("renda", 99), HOJE)  # 0,99 €/m²
    assert not contributo_valido(contributo("renda", 5001), HOJE)  # 50,01 €/m²
    # venda: 500–30 000 €/m², limites incluídos
    assert contributo_valido(contributo("venda", 50_000), HOJE)
    assert contributo_valido(contributo("venda", 3_000_000), HOJE)
    assert not contributo_valido(contributo("venda", 49_999), HOJE)
    assert not contributo_valido(contributo("venda", 3_000_001), HOJE)
    # 1 €/m² é renda válida mas venda inválida (Review Focus 5)
    assert not contributo_valido(contributo("venda", 100), HOJE)
    # na estimativa, 4 válidos + 1 fora do intervalo continuam a ser 4
    z = estimar_zona(ZONA, indicadores(), [], rendas(18, 19, 20, 21, 60), HOJE)
    assert z.comparaveis_renda == 4
    assert z.dados_insuficientes_renda is True
    assert z.renda_eur_m2 == 15.0


def test_contributo_com_mais_de_24_meses_nao_conta():
    def renda_em(dia: date) -> ContributoIn:
        # sem validação: a API recusa datas com mais de 24 meses (R42), mas a BD pode tê-las de antes
        return ContributoIn.model_construct(**contributo("renda", 1500).model_dump() | {"data_ref": dia})

    assert contributo_valido(renda_em(date(2024, 12, 6)), HOJE)  # o mesmo dia, dois anos antes
    assert not contributo_valido(renda_em(date(2024, 12, 5)), HOJE)
    assert contributo_valido(renda_em(HOJE), HOJE)
    assert not contributo_valido(renda_em(date(2026, 7, 1)), date(2026, 6, 1))  # depois de «hoje»
    # 29/02 → 28/02 dois anos antes
    assert contributo_valido(renda_em(date(2026, 2, 28)), date(2028, 2, 29))
    assert not contributo_valido(renda_em(date(2026, 2, 27)), date(2028, 2, 29))
    # na estimativa, 4 recentes + 1 antigo continuam a ser 4
    contribs = rendas(18, 19, 20, 21) + [renda_em(date(2023, 1, 1))]
    z = estimar_zona(ZONA, indicadores(), [], contribs, HOJE)
    assert z.comparaveis_renda == 4
    assert z.dados_insuficientes_renda is True


def test_contributos_de_outra_zona_ou_tipo_nao_contam():
    # uma renda de outra freguesia e uma venda (válida como venda) na lista das rendas
    contribs = rendas(18, 19, 20, 21) + [contributo("renda", 2000, zona=OUTRA_ZONA)] + vendas(5000)
    z = estimar_zona(ZONA, indicadores(), [], contribs, HOJE)
    assert z.comparaveis_renda == 4
    assert z.dados_insuficientes_renda is True


def test_sem_ine_e_sem_contributos_dados_insuficientes_e_none():
    z = estimar_zona(ZONA, {}, [], [], HOJE)
    assert z.venda_eur_m2 is None and z.renda_eur_m2 is None
    assert z.dados_insuficientes_venda is True and z.dados_insuficientes_renda is True
    assert z.comparaveis_venda == 0 and z.comparaveis_renda == 0
    assert z.fonte_venda == Fonte(nome="Sem dados", periodo="", url="")
    assert z.fonte_renda == Fonte(nome="Sem dados", periodo="", url="")
    assert z.valorizacao_anual is None
    assert z.serie_venda == []
    est = estimar_imovel(z, 80, "bom", [], [])
    assert est.venda is None and est.renda is None


def test_valorizacao_sobre_20_trimestres():
    serie = serie_trimestral({"2021T2": 4000.0, "2026T2": 5000.0}, base=3000.0)
    serie = [p for p in serie if p.periodo != "2023T3"]  # falta um trimestre pelo meio
    serie.reverse()  # e a série chega desordenada
    z = estimar_zona(ZONA, {"venda_mediana_eur_m2": serie}, [], [], HOJE)
    # pelo rótulo (2026T2 → 2021T2), não pela posição
    assert z.valorizacao_anual == pytest.approx((5000 / 4000) ** (1 / 5) - 1, rel=1e-12)
    assert [p.periodo for p in z.serie_venda] == sorted(p.periodo for p in serie)
    assert z.serie_venda[-1] == Ponto(periodo="2026T2", valor=5000.0)


def test_valorizacao_none_sem_o_trimestre_de_ha_5_anos():
    serie = [p for p in serie_trimestral({"2026T2": 5000.0}) if p.periodo != "2021T2"]
    z = estimar_zona(ZONA, {"venda_mediana_eur_m2": serie}, [], [], HOJE)
    assert z.valorizacao_anual is None
    assert z.venda_eur_m2 == 5000.0  # a estimativa continua


# --- estimar_imovel -----------------------------------------------------------


def test_fator_estado_para_obras():
    z = estimar_zona(ZONA, indicadores(venda=5000.0, renda=15.0), [], [], HOJE)
    est = estimar_imovel(z, 100, "para_obras", [], [])
    # só INE: mediana × [0,9; 1,1]
    assert est.venda.eur_m2 == pytest.approx(5000 * 0.85)
    assert est.venda.mediana == pytest.approx(5000 * 0.85 * 100)
    assert est.venda.minimo == pytest.approx(5000 * 0.85 * 100 * 0.9)
    assert est.venda.maximo == pytest.approx(5000 * 0.85 * 100 * 1.1)
    assert est.renda.mediana == pytest.approx(15 * 0.85 * 100)
    novo = estimar_imovel(z, 100, "novo", [], [])
    assert novo.venda.mediana == pytest.approx(5000 * 1.05 * 100)
    bom = estimar_imovel(z, 100, "bom", [], [])
    assert bom.venda.mediana == pytest.approx(5000 * 100)
    # a estimativa do imóvel leva os campos da zona
    assert est.fonte_venda == z.fonte_venda and est.serie_venda == z.serie_venda


def test_intervalo_com_contributos_usa_quartis():
    contribs = rendas(10, 12, 20, 22, 40)
    z = estimar_zona(ZONA, indicadores(), [], contribs, HOJE)
    est = estimar_imovel(z, 80, "novo", [], contribs)
    # quartis «inclusive» de [10, 12, 20, 22, 40]: 12, 20, 22
    assert est.renda.eur_m2 == pytest.approx(20 * 1.05)
    assert est.renda.minimo == pytest.approx(12 * 1.05 * 80)
    assert est.renda.mediana == pytest.approx(20 * 1.05 * 80)
    assert est.renda.maximo == pytest.approx(22 * 1.05 * 80)
    # a venda só tem o INE
    assert est.venda.minimo == pytest.approx(est.venda.mediana * 0.9)


def test_areas_no_limite():
    z = estimar_zona(ZONA, indicadores(venda=5000.0, renda=15.0), [], [], HOJE)
    assert estimar_imovel(z, 10, "bom", [], []).venda.mediana == pytest.approx(50_000)
    assert estimar_imovel(z, 1000, "bom", [], []).renda.mediana == pytest.approx(15_000)


def test_fonte_da_serie_de_venda_e_sempre_a_do_ine():
    """Com 5 contributos a `fonte_venda` passa a ser a do REII; a série continua a ser do INE (m33)."""
    z = estimar_zona(ZONA, indicadores(), vendas(5000, 5100, 5200, 5300, 5400), [], HOJE)
    assert z.fonte_venda.nome == "Contributos REII (n=5)"
    assert z.fonte_serie_venda == FONTE_INE_VENDA
    assert estimar_imovel(z, 80, "bom", [], []).fonte_serie_venda == FONTE_INE_VENDA


def test_sem_serie_de_venda_nao_ha_fonte_da_serie():
    assert estimar_zona(ZONA, {}, [], [], HOJE).fonte_serie_venda is None
