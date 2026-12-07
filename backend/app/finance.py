"""Motor financeiro do REII: determinístico e testável. A IA só explica estes números.

Sem arredondamentos: quem mostra é que arredonda. As fórmulas estão em `docs/motor.md`.
"""

from decimal import ROUND_HALF_UP, Decimal
from typing import NamedTuple

from app.fiscal import (
    base_categoria_f,
    imi,
    imposto_selo_arrendamento,
    irs_categoria_f,
    mais_valia,
    receita_renda,
)
from app.fontes.bpstat import SERIE_BPSTAT
from app.schemas import (
    Cenario,
    DetalheFiscal,
    Estimativa,
    Estrategia,
    Imovel,
    MaisValia,
    Ponto,
    Pressupostos,
    Resultado,
    ValorPraticado,
)

TAXA_DESCONTO_OMISSAO = 0.05
MANUTENCAO_EUR_M2_ANO = 9.0  # F30: 800 € para 88 m²
LIMITES_TAXA_DESCONTO = (0.0, 0.2)
LIMITES_VALORIZACAO = (-0.1, 0.2)
LIMITES_OCUPACAO = (0.5, 1.0)
DELTA_CENARIOS = 0.01  # ± 1 p.p. na valorização e na ocupação
MULTIPLO_RENDA_EQUILIBRIO = 5  # procura entre 0 e 5 × a renda
TOLERANCIA_VAL = 1.0  # €
ITERACOES_MAX = 200

ORIGEM_OMISSAO = "Valor por omissão do REII"
PONTO_DE_COMPARACAO = "É o ponto de comparação: o valor que recebe hoje"
SEM_CREDITO = "Sem crédito à habitação indicado"
SEM_TIR = "Sem TIR: o VAL não muda de sinal entre −99 % e 100 %"
VENDER_SEM_COC = "Ao vender não há rendimento anual: só se aplica a arrendar"
VENDER_SEM_DSCR = "Ao vender não há rendas para cobrir a prestação: só se aplica a arrendar"
ARRENDAR_SEM_VALOR_LIQUIDO = "Ao arrendar não recebe um valor hoje: compare pelo VAL"

AVISO_IMI = "IMI não incluído: indique o VPT"
AVISO_MAIS_VALIA = "Mais-valias sem estimativa de IRS: indique o valor e a data de compra"
AVISO_MAIS_VALIA_TAXA = "Mais-valias sem estimativa de IRS: indique a sua taxa marginal de IRS"
AVISO_IRS_RENDAS = "IRS sobre rendas não estimado: escolha o regime"
AVISO_IRS_RENDAS_TAXA = "IRS sobre rendas não estimado: indique a sua taxa marginal de IRS"


def npv(rate: float, cash_flows: list[float]) -> float:
    """VAL: cash_flows[0] é o momento 0."""
    return sum(cf / (1 + rate) ** t for t, cf in enumerate(cash_flows))


def irr(cash_flows: list[float], lo: float = -0.99, hi: float = 1.0, tol: float = 1e-7) -> float | None:
    """TIR por bissecção. Devolve None se não houver mudança de sinal."""
    f_lo, f_hi = npv(lo, cash_flows), npv(hi, cash_flows)
    if f_lo * f_hi > 0:
        return None
    for _ in range(200):
        mid = (lo + hi) / 2
        f_mid = npv(mid, cash_flows)
        if abs(f_mid) < tol:
            return mid
        if f_lo * f_mid < 0:
            hi = mid
        else:
            lo, f_lo = mid, f_mid
    return (lo + hi) / 2


# --- Pressupostos por omissão -------------------------------------------------


def _limitar(valor: float, limites: tuple[float, float]) -> float:
    return min(max(valor, limites[0]), limites[1])


CASAS_TAXA = 4  # taxas a 4 casas da fração (0,0298 = 2,98 %)


def _arredondar(valor: float, casas: int = 0) -> float:
    """A meio para cima, como o Excel da folha de referência (o `round` do Python arredonda a meio para o par).

    Como o Excel, parte de 15 algarismos significativos: 2,985 / 100 é 0,029849999999999998 em vírgula flutuante.
    """
    return float(Decimal(f"{valor:.15g}").quantize(Decimal(1).scaleb(-casas), rounding=ROUND_HALF_UP))


def pressupostos_por_omissao(
    est: Estimativa,
    area_m2: float,
    taxa: Ponto | None,
    parametros: dict[str, float],
    valor_praticado: ValorPraticado | None = None,
) -> Pressupostos:
    """Os pressupostos editáveis, cada um com a sua origem (RF11).

    Exige a estimativa de venda e de renda, menos a do valor que o `valor_praticado` já cobre (RF01A).
    Os valores por omissão vêm arredondados (euros às unidades, taxas a 4 casas), para o número ser o mesmo
    no app, no relatório e na explicação; o valor indicado pelo proprietário fica como ele o deu.
    """
    praticado_venda = valor_praticado if valor_praticado and valor_praticado.tipo == "venda" else None
    praticado_renda = valor_praticado if valor_praticado and valor_praticado.tipo == "renda" else None
    if (est.venda is None and praticado_venda is None) or (est.renda is None and praticado_renda is None):
        raise ValueError("Sem estimativa de venda ou de renda para esta freguesia")

    if praticado_venda is not None:
        valor_venda = praticado_venda.valor
        origem_venda = f"Indicado por si: preço praticado ({praticado_venda.data_ref:%m/%Y})"
    else:
        valor_venda = _arredondar(est.venda.mediana)
        origem_venda = f"{est.fonte_venda.nome}, {est.fonte_venda.periodo}"
    if praticado_renda is not None:
        renda_mensal = praticado_renda.valor
        origem_renda = f"Indicado por si: renda praticada ({praticado_renda.data_ref:%m/%Y})"
    else:
        renda_mensal = _arredondar(est.renda.mediana)
        origem_renda = f"{est.fonte_renda.nome}, {est.fonte_renda.periodo}"

    if taxa is not None:
        taxa_desconto = _limitar(taxa.valor / 100, LIMITES_TAXA_DESCONTO)
        origem_taxa = f"BPstat, série {SERIE_BPSTAT}, {taxa.periodo}"
    else:
        taxa_desconto = TAXA_DESCONTO_OMISSAO
        origem_taxa = "Valor por omissão: 5 % (BPstat indisponível)"

    if est.valorizacao_anual is not None:
        valorizacao = _limitar(est.valorizacao_anual, LIMITES_VALORIZACAO)
        origem_valorizacao = "INE 0012234: crescimento médio anual em 5 anos"
        if valorizacao > est.valorizacao_anual:
            origem_valorizacao += " (limitado ao mínimo de −10 %)"
        elif valorizacao < est.valorizacao_anual:
            origem_valorizacao += " (limitado ao máximo de 20 %)"
    else:
        valorizacao = 0.0
        origem_valorizacao = "0 % (série do INE incompleta)"

    return Pressupostos(
        valor_venda=valor_venda,
        renda_mensal=renda_mensal,
        manutencao_anual=_arredondar(MANUTENCAO_EUR_M2_ANO * area_m2),
        custos_venda_pct=_arredondar(parametros["custos_venda_pct"], CASAS_TAXA),
        taxa_desconto=_arredondar(taxa_desconto, CASAS_TAXA),
        valorizacao_anual=_arredondar(valorizacao, CASAS_TAXA),
        origem={
            "valor_venda": origem_venda,
            "renda_mensal": origem_renda,
            "taxa_desconto": origem_taxa,
            "manutencao_anual": "9 €/m² por ano (F30: 800 € para 88 m²)",
            "valorizacao_anual": origem_valorizacao,
            "custos_venda_pct": "Comissão de 5 % + IVA de 23 %",
            "ocupacao": ORIGEM_OMISSAO,
            "horizonte_anos": ORIGEM_OMISSAO,
            "condominio_mensal": ORIGEM_OMISSAO,
        },
    )


# --- Análise ------------------------------------------------------------------


class _Taxas(NamedTuple):
    imi: float
    selo: float
    irs_autonoma: float
    englobamento: float


def _taxas(parametros: dict[str, float]) -> _Taxas:
    return _Taxas(
        imi=parametros["imi_taxa_lisboa"],
        selo=parametros["selo_arrendamento"],
        irs_autonoma=parametros["irs_taxa_autonoma_rendas"],
        englobamento=parametros["mais_valia_englobamento"],
    )


class _Ano(NamedTuple):
    receita: float
    despesas: float  # dedutíveis: manutenção + condomínio + IMI (+ Selo no ano 1)
    irs: float | None
    fluxo: float  # receita − despesas − IRS (0 quando não se estima)


def _ano(p: Pressupostos, imi_anual: float, selo_do_ano: float, taxas: _Taxas) -> _Ano:
    receita = receita_renda(p.renda_mensal, 12 * p.ocupacao)
    despesas = p.manutencao_anual + p.condominio_mensal * 12 + imi_anual + selo_do_ano
    irs = irs_categoria_f(
        base_categoria_f(receita, despesas), p.regime_irs, taxas.irs_autonoma, p.taxa_marginal_irs
    )
    return _Ano(receita, despesas, irs, receita - despesas - (irs if irs is not None else 0.0))


def _venda_liquida(
    valor: float, imovel: Imovel, p: Pressupostos, taxas: _Taxas
) -> tuple[float, MaisValia | None]:
    """valor × (1 − custos) − imposto da mais-valia (0 quando não se estima).

    Encargos da mais-valia = encargos de aquisição + custos de venda (CIRS 51.º).
    """
    custos = valor * p.custos_venda_pct
    mv = mais_valia(
        valor,
        imovel.valor_aquisicao,
        imovel.data_aquisicao,
        (imovel.encargos_aquisicao or 0.0) + custos,
        p.taxa_marginal_irs,
        taxas.englobamento,
    )
    imposto = mv.imposto if mv is not None and mv.imposto is not None else 0.0
    return valor * (1 - p.custos_venda_pct) - imposto, mv


def _valor_no_fim(p: Pressupostos) -> float:
    return p.valor_venda * (1 + p.valorizacao_anual) ** p.horizonte_anos


def _fluxos_arrendar(imovel: Imovel, p: Pressupostos, investimento: float, taxas: _Taxas) -> list[float]:
    """Ano 0: −investimento (a venda líquida de hoje). Anos 1..N: o fluxo do ano; no ano N, + a venda no fim."""
    imi_anual = imi(imovel.vpt, taxas.imi)
    imi_nos_fluxos = imi_anual if imi_anual is not None else 0.0
    selo = imposto_selo_arrendamento(p.renda_mensal, taxas.selo)
    fluxos = [-investimento]
    for t in range(1, p.horizonte_anos + 1):
        fluxos.append(_ano(p, imi_nos_fluxos, selo if t == 1 else 0.0, taxas).fluxo)
    venda_fim, _ = _venda_liquida(_valor_no_fim(p), imovel, p, taxas)
    fluxos[-1] += venda_fim
    return fluxos


def _euros(valor: float) -> str:
    """Para os textos dos avisos: 6551,6 → «6 552»."""
    return f"{valor:,.0f}".replace(",", " ")


def _motivo_sem_equilibrio(val_sem_renda: float, teto: float) -> str:
    """O VAL cresce com a renda: se não cruza 0 entre 0 € e o teto, diz para que lado falhou."""
    if val_sem_renda > 0:
        return "Sem renda de equilíbrio: arrendar tem VAL positivo mesmo com 0 €/mês de renda"
    return f"Sem renda de equilíbrio: nem com {_euros(teto)} €/mês o VAL de arrendar chega a 0"


def _renda_equilibrio(
    imovel: Imovel, p: Pressupostos, investimento: float, taxas: _Taxas
) -> tuple[float | None, str | None]:
    """A renda mensal com VAL = 0, por bissecção entre 0 e 5 × a renda.

    Devolve (renda, None); ou (None, motivo) se o VAL tiver o mesmo sinal nos dois extremos.
    """

    def val(renda: float) -> float:
        q = p.model_copy(update={"renda_mensal": renda})
        return npv(q.taxa_desconto, _fluxos_arrendar(imovel, q, investimento, taxas))

    lo, hi = 0.0, MULTIPLO_RENDA_EQUILIBRIO * p.renda_mensal
    f_lo, f_hi = val(lo), val(hi)
    if abs(f_lo) < TOLERANCIA_VAL:
        return lo, None
    if abs(f_hi) < TOLERANCIA_VAL:
        return hi, None
    if (f_lo > 0) == (f_hi > 0):
        return None, _motivo_sem_equilibrio(f_lo, hi)
    for _ in range(ITERACOES_MAX):
        mid = (lo + hi) / 2
        f_mid = val(mid)
        if abs(f_mid) < TOLERANCIA_VAL:
            return mid, None
        if (f_mid > 0) == (f_lo > 0):
            lo, f_lo = mid, f_mid
        else:
            hi = mid
    return (lo + hi) / 2, None


def _cenarios(imovel: Imovel, p: Pressupostos, investimento: float, taxas: _Taxas) -> list[Cenario]:
    cenarios = []
    for nome, delta in (("conservador", -DELTA_CENARIOS), ("central", 0.0), ("otimista", DELTA_CENARIOS)):
        q = p.model_copy(
            update={
                "valorizacao_anual": _limitar(p.valorizacao_anual + delta, LIMITES_VALORIZACAO),
                "ocupacao": _limitar(p.ocupacao + delta, LIMITES_OCUPACAO),
            }
        )
        fluxos = _fluxos_arrendar(imovel, q, investimento, taxas)
        cenarios.append(Cenario(nome=nome, val=npv(q.taxa_desconto, fluxos), tir=irr(fluxos)))
    return cenarios


def analisar(imovel: Imovel, est: Estimativa, p: Pressupostos, parametros: dict[str, float]) -> Resultado:
    """Vender hoje vs arrendar N anos e vender no fim (RF04–RF09, REII-34).

    `parametros`: as chaves de `app.fiscal.PARAMETROS_2026` com os valores do ano. Os valores do imóvel
    vêm de `p` (editáveis); `est` não entra nas contas.
    """
    taxas = _taxas(parametros)

    # Vender hoje: o ponto de comparação
    liquido_hoje, mv_hoje = _venda_liquida(p.valor_venda, imovel, p, taxas)
    vender = Estrategia(
        nome="vender",
        valor_liquido=liquido_hoje,
        val=None,
        tir=None,
        cash_on_cash=None,
        dscr=None,
        nao_aplicavel={
            "val": PONTO_DE_COMPARACAO,
            "tir": PONTO_DE_COMPARACAO,
            "cash_on_cash": VENDER_SEM_COC,
            "dscr": VENDER_SEM_DSCR,
        },
        fluxos=[liquido_hoje],
    )

    # Arrendar N anos e vender no fim
    fluxos = _fluxos_arrendar(imovel, p, liquido_hoje, taxas)
    val = npv(p.taxa_desconto, fluxos)
    tir = irr(fluxos)
    imi_anual = imi(imovel.vpt, taxas.imi)
    ano_tipico = _ano(p, imi_anual if imi_anual is not None else 0.0, 0.0, taxas)  # sem Selo
    renda_equilibrio, sem_equilibrio = _renda_equilibrio(imovel, p, liquido_hoje, taxas)
    nao_aplicavel = {"valor_liquido": ARRENDAR_SEM_VALOR_LIQUIDO}
    if tir is None:
        nao_aplicavel["tir"] = SEM_TIR
    if p.prestacao_mensal_credito:
        dscr = (ano_tipico.receita - ano_tipico.despesas) / (p.prestacao_mensal_credito * 12)
    else:
        dscr = None
        nao_aplicavel["dscr"] = SEM_CREDITO
    if sem_equilibrio is not None:
        nao_aplicavel["renda_equilibrio"] = sem_equilibrio
    arrendar = Estrategia(
        nome="arrendar",
        valor_liquido=None,
        val=val,
        tir=tir,
        cash_on_cash=fluxos[1] / liquido_hoje,
        dscr=dscr,
        nao_aplicavel=nao_aplicavel,
        fluxos=fluxos,
    )

    _, mv_fim = _venda_liquida(_valor_no_fim(p), imovel, p, taxas)
    fiscal = DetalheFiscal(
        imi_anual=imi_anual,
        selo=imposto_selo_arrendamento(p.renda_mensal, taxas.selo),
        irs_rendas_anual=ano_tipico.irs,
        mais_valia_hoje=mv_hoje,
        mais_valia_fim=mv_fim,
    )

    avisos = []
    if imi_anual is None:
        avisos.append(AVISO_IMI)
    if imovel.valor_aquisicao is None or imovel.data_aquisicao is None:
        avisos.append(AVISO_MAIS_VALIA)
    elif p.taxa_marginal_irs is None:
        avisos.append(AVISO_MAIS_VALIA_TAXA)
    if ano_tipico.irs is None:
        avisos.append(AVISO_IRS_RENDAS_TAXA if p.regime_irs == "englobamento" else AVISO_IRS_RENDAS)
    if sem_equilibrio is not None:
        avisos.append(sem_equilibrio)

    return Resultado(
        vender=vender,
        arrendar=arrendar,
        renda_equilibrio_mensal=renda_equilibrio,
        cenarios=_cenarios(imovel, p, liquido_hoje, taxas),
        fiscal=fiscal,
        avisos=avisos,
    )
