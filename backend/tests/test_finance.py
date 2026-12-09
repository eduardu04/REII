from datetime import date, datetime
from uuid import UUID

import pytest

from app.finance import analisar, irr, npv, pressupostos_por_omissao
from app.fiscal import PARAMETROS_2026
from app.schemas import (
    Estimativa,
    Fonte,
    Imovel,
    Intervalo,
    Ponto,
    Pressupostos,
    Resultado,
    ValorPraticado,
)

ZONA = UUID("00000000-0000-0000-0000-00000000000a")
PARAMETROS = {k: p.valor for k, p in PARAMETROS_2026.items()}
CUSTOS = PARAMETROS["custos_venda_pct"]  # 0,0615
PONTO_DE_COMPARACAO = "É o ponto de comparação: o valor que recebe hoje"


def test_npv_zero_rate_is_sum():
    assert npv(0, [-100, 50, 60]) == 10


def test_irr_simple():
    assert abs(irr([-100, 110]) - 0.10) < 1e-6


# --- construtores ------------------------------------------------------------


def imovel(**campos) -> Imovel:
    """T2 de 88 m² em Benfica, sem dados opcionais."""
    dados = {
        "id": UUID(int=1),
        "criado_em": datetime(2026, 12, 6, 10, 0),
        "zona_id": ZONA,
        "tipologia": "T2",
        "area_m2": 88.0,
        "estado": "bom",
    }
    return Imovel(**(dados | campos))


def intervalo(eur_m2: float, area: float = 88.0) -> Intervalo:
    mediana = eur_m2 * area
    return Intervalo(minimo=mediana * 0.9, mediana=mediana, maximo=mediana * 1.1, eur_m2=eur_m2)


VENDA_T2 = intervalo(4392.0)  # INE, Benfica, 2025T4
RENDA_T2 = intervalo(14.89)  # INE, Benfica, 2024


def estimativa(
    venda: Intervalo | None = VENDA_T2,
    renda: Intervalo | None = RENDA_T2,
    valorizacao: float | None = 0.05,
) -> Estimativa:
    return Estimativa(
        zona_id=ZONA,
        venda_eur_m2=venda.eur_m2 if venda else None,
        renda_eur_m2=renda.eur_m2 if renda else None,
        comparaveis_venda=0,
        comparaveis_renda=0,
        dados_insuficientes_venda=True,
        dados_insuficientes_renda=True,
        fonte_venda=Fonte(
            nome="INE, indicador 0012234", periodo="2025T4", url="https://www.ine.pt/xurl/indx/0012234/PT"
        ),
        fonte_renda=Fonte(
            nome="INE, indicador 0012600", periodo="2024", url="https://www.ine.pt/xurl/indx/0012600/PT"
        ),
        valorizacao_anual=valorizacao,
        serie_venda=[],
        venda=venda,
        renda=renda,
    )


def pressupostos(**campos) -> Pressupostos:
    """Os pressupostos por omissão do T2 de Benfica (5 anos, 94 % de ocupação, sem regime de IRS)."""
    dados = {
        "valor_venda": 386_496.0,
        "renda_mensal": 1_310.32,
        "manutencao_anual": 792.0,
        "taxa_desconto": 0.0298,
        "valorizacao_anual": 0.03,
    }
    return Pressupostos(**(dados | campos))


def analise(im: Imovel | None = None, **campos) -> Resultado:
    return analisar(im or imovel(), estimativa(), pressupostos(**campos), PARAMETROS)


COM_COMPRA = {"valor_aquisicao": 200_000.0, "data_aquisicao": date(2015, 1, 1)}


# --- pressupostos por omissão ------------------------------------------------


def test_pressupostos_por_omissao_usam_estimativa_bpstat_e_f30():
    p = pressupostos_por_omissao(estimativa(), 88.0, Ponto(periodo="2026-10", valor=2.98), PARAMETROS)
    assert p.valor_venda == VENDA_T2.mediana
    assert p.renda_mensal == round(RENDA_T2.mediana)  # 1310,32 € → 1310 €
    assert p.manutencao_anual == pytest.approx(792)  # 9 €/m² × 88 m² (F30: 800 €)
    assert p.taxa_desconto == pytest.approx(0.0298)
    assert p.valorizacao_anual == 0.05
    assert p.custos_venda_pct == CUSTOS
    assert (p.ocupacao, p.horizonte_anos, p.condominio_mensal) == (0.94, 5, 0)
    assert p.regime_irs == "nao_estimar" and p.prestacao_mensal_credito is None
    assert p.origem == {
        "valor_venda": "INE, indicador 0012234, 2025T4",
        "renda_mensal": "INE, indicador 0012600, 2024",
        "taxa_desconto": "BPstat, série 12904069, 2026-10",
        "manutencao_anual": "Valor por omissão do REII: 9 €/m² por ano",
        "valorizacao_anual": "INE 0012234: crescimento médio anual em 5 anos",
        "custos_venda_pct": "Comissão de 5 % + IVA de 23 %",
        "ocupacao": "Valor por omissão do REII",
        "horizonte_anos": "Valor por omissão do REII",
        "condominio_mensal": "Valor por omissão do REII",
    }


def test_pressupostos_por_omissao_arredondam_euros_e_taxas():
    """Euros às unidades e taxas a 4 casas da fração: o mesmo número no app, no relatório e na IA."""
    est = estimativa(venda=intervalo(4392.37), renda=intervalo(14.893), valorizacao=0.0512345)
    p = pressupostos_por_omissao(est, 88.3, Ponto(periodo="2026-10", valor=2.98765), PARAMETROS)
    assert p.valor_venda == 386_529  # 4392,37 × 88 = 386 528,56
    assert p.renda_mensal == 1_311  # 14,893 × 88 = 1310,58
    assert p.manutencao_anual == 795  # 9 × 88,3 = 794,7
    assert p.taxa_desconto == 0.0299
    assert p.valorizacao_anual == 0.0512
    assert p.custos_venda_pct == round(CUSTOS, 4)


def test_pressupostos_arredondam_a_meio_para_cima_como_o_excel():
    est = estimativa(venda=intervalo(386_528.5, area=1.0), renda=intervalo(1310.5, area=1.0), valorizacao=0.03125)
    p = pressupostos_por_omissao(est, 88.5, Ponto(periodo="2026-10", valor=2.985), PARAMETROS)
    assert (p.valor_venda, p.renda_mensal, p.manutencao_anual) == (386_529, 1_311, 797)  # 9 × 88,5 = 796,5
    assert (p.taxa_desconto, p.valorizacao_anual) == (0.0299, 0.0313)


def test_arredondar_depois_de_limitar_nao_diz_limitado():
    p = pressupostos_por_omissao(estimativa(valorizacao=0.19996), 88.0, None, PARAMETROS)
    assert p.valorizacao_anual == 0.2
    assert p.origem["valorizacao_anual"] == "INE 0012234: crescimento médio anual em 5 anos"


def test_pressupostos_nao_arredondam_o_valor_indicado_pelo_proprietario():
    praticado = ValorPraticado(tipo="renda", valor=1800.5, data_ref=date(2026, 3, 15))
    p = pressupostos_por_omissao(estimativa(), 88.0, None, PARAMETROS, praticado)
    assert p.renda_mensal == 1800.5


def test_pressupostos_usam_a_renda_praticada_com_origem():
    praticado = ValorPraticado(tipo="renda", valor=1800.0, data_ref=date(2026, 3, 15))
    p = pressupostos_por_omissao(estimativa(renda=None), 88.0, None, PARAMETROS, praticado)
    assert p.renda_mensal == 1800.0
    assert p.origem["renda_mensal"] == "Indicado por si: renda praticada (03/2026)"
    assert p.valor_venda == VENDA_T2.mediana  # o outro valor continua a vir da estimativa
    assert p.origem["valor_venda"] == "INE, indicador 0012234, 2025T4"


def test_pressupostos_usam_o_preco_praticado_com_origem():
    praticado = ValorPraticado(tipo="venda", valor=420_000.0, data_ref=date(2026, 3, 15))
    p = pressupostos_por_omissao(estimativa(venda=None), 88.0, None, PARAMETROS, praticado)
    assert p.valor_venda == 420_000.0
    assert p.origem["valor_venda"] == "Indicado por si: preço praticado (03/2026)"
    assert p.renda_mensal == round(RENDA_T2.mediana)
    # o valor que o praticado não cobre continua a exigir estimativa (R52)
    with pytest.raises(ValueError):
        pressupostos_por_omissao(estimativa(renda=None), 88.0, None, PARAMETROS, praticado)


def test_pressupostos_sem_bpstat_nem_valorizacao():
    p = pressupostos_por_omissao(estimativa(valorizacao=None), 88.0, None, PARAMETROS)
    assert p.taxa_desconto == 0.05
    assert p.valorizacao_anual == 0
    assert p.origem["taxa_desconto"] == "Valor por omissão: 5 % (BPstat indisponível)"
    assert p.origem["valorizacao_anual"] == "0 % (série do INE incompleta)"


def test_pressupostos_limitam_a_valorizacao():
    alta = pressupostos_por_omissao(estimativa(valorizacao=0.35), 88.0, None, PARAMETROS)
    assert alta.valorizacao_anual == 0.2
    assert "limitado" in alta.origem["valorizacao_anual"]
    baixa = pressupostos_por_omissao(estimativa(valorizacao=-0.3), 88.0, None, PARAMETROS)
    assert baixa.valorizacao_anual == -0.1


def test_pressupostos_sem_estimativa_dao_value_error():
    with pytest.raises(ValueError):
        pressupostos_por_omissao(estimativa(renda=None), 88.0, None, PARAMETROS)
    with pytest.raises(ValueError):
        pressupostos_por_omissao(estimativa(venda=None), 88.0, None, PARAMETROS)


# --- vender ------------------------------------------------------------------


def test_vender_nao_tem_val():
    v = analise().vender
    assert v.nome == "vender"
    assert "val" in v.nao_aplicavel
    assert v.nao_aplicavel["val"] == PONTO_DE_COMPARACAO
    assert v.nao_aplicavel["tir"] == PONTO_DE_COMPARACAO
    assert {"cash_on_cash", "dscr"} <= v.nao_aplicavel.keys()
    assert (v.val, v.tir, v.cash_on_cash, v.dscr) == (None, None, None, None)
    assert v.valor_liquido == 386_496.0 * (1 - CUSTOS)  # sem arredondamentos
    assert v.fluxos == [v.valor_liquido]


def test_vender_desconta_o_imposto_da_mais_valia():
    im = imovel(**COM_COMPRA, encargos_aquisicao=5_000.0)
    r = analise(im, valor_venda=300_000.0, taxa_marginal_irs=0.35)
    custos = 300_000 * CUSTOS  # 18 450
    saldo = 300_000 - 200_000 - (5_000 + custos)  # CIRS 51.º: os encargos incluem os custos de venda
    imposto = 0.5 * saldo * 0.35
    assert r.fiscal.mais_valia_hoje.saldo == pytest.approx(saldo)
    assert r.fiscal.mais_valia_hoje.imposto == pytest.approx(imposto)
    assert r.vender.valor_liquido == pytest.approx(300_000 - custos - imposto)


def test_mudar_valor_venda_muda_resultado():
    p = pressupostos()
    r = analisar(imovel(), estimativa(), p, PARAMETROS)
    mais_alto = p.model_copy(update={"valor_venda": p.valor_venda * 1.1})
    r2 = analisar(imovel(), estimativa(), mais_alto, PARAMETROS)
    assert r2.vender.valor_liquido > r.vender.valor_liquido
    assert r2.arrendar.fluxos != r.arrendar.fluxos


# --- arrendar ----------------------------------------------------------------


def test_arrendar_fluxo_zero_e_menos_venda_liquida():
    r = analise()
    assert r.arrendar.nome == "arrendar"
    assert r.arrendar.fluxos[0] == -r.vender.valor_liquido
    assert len(r.arrendar.fluxos) == 5 + 1


def test_fluxos_de_arrendar_seguem_a_formula():
    im = imovel(vpt=100_000.0)
    p = pressupostos(
        valor_venda=300_000.0,
        renda_mensal=1_000.0,
        ocupacao=0.9,
        manutencao_anual=800.0,
        condominio_mensal=50.0,
        horizonte_anos=3,
        valorizacao_anual=0.02,
        regime_irs="autonoma",
        taxa_desconto=0.03,
    )
    r = analisar(im, estimativa(), p, PARAMETROS)
    receita = 1_000 * 12 * 0.9  # 10 800
    imi = 100_000 * 0.003  # 300
    selo = 1_000 * 0.10  # 100
    despesas = 800 + 50 * 12 + imi  # 1 700
    ano_1 = receita - (despesas + selo) - 0.25 * (receita - despesas - selo)
    ano_tipico = receita - despesas - 0.25 * (receita - despesas)
    venda_fim = 300_000 * 1.02**3 * (1 - CUSTOS)
    esperado = [-300_000 * (1 - CUSTOS), ano_1, ano_tipico, ano_tipico + venda_fim]
    assert (ano_1, ano_tipico) == pytest.approx((6_750, 6_825))
    assert r.arrendar.fluxos == pytest.approx(esperado, rel=1e-12)
    val = sum(f / 1.03**t for t, f in enumerate(esperado))
    assert r.arrendar.val == pytest.approx(val, rel=1e-12)
    assert abs(npv(r.arrendar.tir, r.arrendar.fluxos)) < 1e-4
    assert r.arrendar.cash_on_cash == pytest.approx(ano_1 / (300_000 * (1 - CUSTOS)))
    assert r.arrendar.valor_liquido is None and "valor_liquido" in r.arrendar.nao_aplicavel
    assert r.fiscal.imi_anual == pytest.approx(300)
    assert r.fiscal.selo == pytest.approx(100)
    assert r.fiscal.irs_rendas_anual == pytest.approx(0.25 * (receita - despesas))


def test_venda_no_fim_desconta_a_mais_valia_no_fim():
    im = imovel(**COM_COMPRA)
    p = pressupostos(valor_venda=300_000.0, horizonte_anos=3, valorizacao_anual=0.02, taxa_marginal_irs=0.35)
    r = analisar(im, estimativa(), p, PARAMETROS)
    valor_fim = 300_000 * 1.02**3
    saldo = valor_fim - 200_000 - valor_fim * CUSTOS
    assert r.fiscal.mais_valia_fim.saldo == pytest.approx(saldo)
    sem_compra = analisar(imovel(), estimativa(), p, PARAMETROS)
    imposto_fim = 0.5 * saldo * 0.35
    assert sem_compra.arrendar.fluxos[3] - r.arrendar.fluxos[3] == pytest.approx(imposto_fim)


def test_imi_conta_uma_vez():
    # CT-08: com VPT, os fluxos baixam exatamente 1 × IMI por ano (regime nao_estimar)
    sem = analise(imovel())
    com = analise(imovel(vpt=150_000.0))
    assert com.fiscal.imi_anual == pytest.approx(450)  # CT-01
    assert sem.fiscal.imi_anual is None
    assert com.arrendar.fluxos[0] == sem.arrendar.fluxos[0]
    diferencas = [a - b for a, b in zip(sem.arrendar.fluxos[1:], com.arrendar.fluxos[1:])]
    assert diferencas == pytest.approx([450] * 5)


def test_selo_so_no_ano_1():
    r = analise(renda_mensal=900.0)
    assert r.fiscal.selo == pytest.approx(90)  # CT-04
    f = r.arrendar.fluxos
    assert f[2] - f[1] == pytest.approx(90)
    assert f[3] == pytest.approx(f[2])
    assert f[4] == pytest.approx(f[2])


def test_taxas_vem_dos_parametros():
    par = PARAMETROS | {"selo_arrendamento": 0.2, "imi_taxa_lisboa": 0.005, "mais_valia_englobamento": 1.0}
    im = imovel(vpt=100_000.0, **COM_COMPRA)
    r = analisar(im, estimativa(), pressupostos(renda_mensal=900.0, taxa_marginal_irs=0.35), par)
    assert r.fiscal.selo == pytest.approx(180)
    assert r.fiscal.imi_anual == pytest.approx(500)
    assert r.fiscal.mais_valia_hoje.a_englobar == pytest.approx(r.fiscal.mais_valia_hoje.saldo)


def test_dscr_nao_aplicavel_sem_credito():
    for prestacao in (None, 0.0):
        r = analise(prestacao_mensal_credito=prestacao)
        assert r.arrendar.dscr is None
        assert r.arrendar.nao_aplicavel["dscr"] == "Sem crédito à habitação indicado"


def test_dscr_com_credito():
    p = pressupostos(
        renda_mensal=1_000.0,
        ocupacao=0.9,
        manutencao_anual=800.0,
        condominio_mensal=50.0,
        prestacao_mensal_credito=600.0,
        regime_irs="autonoma",
    )
    r = analisar(imovel(vpt=100_000.0), estimativa(), p, PARAMETROS)
    # ano típico, sem Selo nem IRS: (10 800 − 800 − 600 − 300) / (600 × 12)
    assert r.arrendar.dscr == pytest.approx(9_100 / 7_200)
    assert "dscr" not in r.arrendar.nao_aplicavel


# --- avisos ------------------------------------------------------------------


def test_avisos_sem_vpt_sem_aquisicao_sem_regime():
    r = analise()
    assert r.avisos == [
        "IMI não incluído: indique o VPT",
        "Mais-valias sem estimativa de IRS: indique o valor e a data de compra",
        "IRS sobre rendas não estimado: escolha o regime",
    ]
    assert r.fiscal.irs_rendas_anual is None
    assert r.fiscal.mais_valia_hoje is None and r.fiscal.mais_valia_fim is None


def test_avisos_com_tudo_indicado_nao_ha():
    im = imovel(vpt=150_000.0, **COM_COMPRA)
    r = analise(im, regime_irs="englobamento", taxa_marginal_irs=0.35)
    assert r.avisos == []


def test_avisos_sem_taxa_marginal():
    # RF-08: nunca omitir sem dizer
    im = imovel(vpt=150_000.0, **COM_COMPRA)
    r = analise(im, regime_irs="englobamento")
    assert r.avisos == [
        "Mais-valias sem estimativa de IRS: indique a sua taxa marginal de IRS",
        "IRS sobre rendas não estimado: indique a sua taxa marginal de IRS",
    ]
    assert r.fiscal.mais_valia_hoje.imposto is None
    assert r.vender.valor_liquido == 386_496.0 * (1 - CUSTOS)


# --- renda de equilíbrio, TIR e cenários -------------------------------------


def test_renda_equilibrio_da_val_zero():
    im = imovel(vpt=150_000.0)
    p = pressupostos(regime_irs="autonoma", valorizacao_anual=0.0)
    r = analisar(im, estimativa(), p, PARAMETROS)
    renda = r.renda_equilibrio_mensal
    assert renda is not None and 0 < renda < 5 * p.renda_mensal
    r2 = analisar(im, estimativa(), p.model_copy(update={"renda_mensal": renda}), PARAMETROS)
    assert abs(npv(p.taxa_desconto, r2.arrendar.fluxos)) < 1


def test_renda_equilibrio_sem_solucao_e_none():
    # 20 % ao ano durante 15 anos: arrendar ganha mesmo com renda 0, o VAL nunca cruza 0
    r = analise(valorizacao_anual=0.2, horizonte_anos=15)
    assert r.renda_equilibrio_mensal is None
    motivo = "Sem renda de equilíbrio: arrendar tem VAL positivo mesmo com 0 €/mês de renda"
    assert motivo in r.avisos
    assert r.arrendar.nao_aplicavel["renda_equilibrio"] == motivo


def test_renda_equilibrio_sem_solucao_com_val_sempre_negativo():
    # manutenção absurda: nem com 5 × a renda (5 × 1 310,32 = 6 551,6 €/mês) o VAL chega a 0
    r = analise(manutencao_anual=10_000_000.0)
    assert r.renda_equilibrio_mensal is None
    motivo = "Sem renda de equilíbrio: nem com 6 552 €/mês o VAL de arrendar chega a 0"
    assert motivo in r.avisos
    assert r.arrendar.nao_aplicavel["renda_equilibrio"] == motivo
    assert not any("VAL positivo" in a for a in r.avisos)


def test_irr_sem_mudanca_de_sinal_e_none_sem_excecao():
    assert irr([-100, -10, -5]) is None
    assert irr([100, 10, 5]) is None
    # manutenção absurda: todos os fluxos de arrendar são negativos
    r = analise(manutencao_anual=10_000_000.0)
    assert all(f < 0 for f in r.arrendar.fluxos)
    assert r.arrendar.tir is None
    assert r.arrendar.nao_aplicavel["tir"]
    assert r.arrendar.val is not None
    assert r.renda_equilibrio_mensal is None
    assert all(c.tir is None for c in r.cenarios)


def test_cenarios_ordenados():
    r = analise(regime_irs="autonoma")
    assert [c.nome for c in r.cenarios] == ["conservador", "central", "otimista"]
    conservador, central, otimista = r.cenarios
    assert conservador.val <= central.val <= otimista.val
    assert conservador.val < otimista.val
    assert (central.val, central.tir) == (r.arrendar.val, r.arrendar.tir)


def test_cenarios_somam_e_tiram_um_ponto():
    p = pressupostos(ocupacao=0.9, valorizacao_anual=0.02)
    r = analisar(imovel(), estimativa(), p, PARAMETROS)
    for cenario, ocupacao, valorizacao in ((r.cenarios[0], 0.89, 0.01), (r.cenarios[2], 0.91, 0.03)):
        q = p.model_copy(update={"ocupacao": ocupacao, "valorizacao_anual": valorizacao})
        esperado = analisar(imovel(), estimativa(), q, PARAMETROS).arrendar
        assert cenario.val == pytest.approx(esperado.val, rel=1e-12)
        assert cenario.tir == pytest.approx(esperado.tir, abs=1e-6)


def test_cenarios_respeitam_os_limites():
    topo = analise(ocupacao=1.0, valorizacao_anual=0.2)
    assert topo.cenarios[2].val == topo.cenarios[1].val  # 100 % e 20 % não sobem
    fundo = analise(ocupacao=0.5, valorizacao_anual=-0.1)
    assert fundo.cenarios[0].val == fundo.cenarios[1].val  # 50 % e −10 % não descem
