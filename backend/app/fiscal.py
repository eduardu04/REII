"""Regras fiscais da REII-34: funções puras, sem arredondamentos (arredonda quem mostra)."""

from datetime import date
from typing import NamedTuple

from app.schemas import MaisValia, RegimeIRS


class Parametro(NamedTuple):
    valor: float
    unidade: str
    fonte_url: str


_CIRS = "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs/"

# Valores por omissão de 2026; definem-se aqui uma vez e o script grava-os na BD.
PARAMETROS_2026: dict[str, Parametro] = {
    "imi_taxa_lisboa": Parametro(
        0.003,
        "fração",
        "https://informacao.lisboa.pt/noticias/detalhe/impostos-municipais-nao-aumentam-em-2026",
    ),
    "selo_arrendamento": Parametro(
        0.10,
        "fração",
        "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cis/",
    ),
    "irs_taxa_autonoma_rendas": Parametro(0.25, "fração", _CIRS),
    "mais_valia_englobamento": Parametro(0.5, "fração", _CIRS),
    "custos_venda_pct": Parametro(
        0.0615,
        "fração",
        "https://github.com/eduardu04/REII/blob/main/docs/motor.md",
    ),
}


def imi(vpt: float | None, taxa: float) -> float | None:
    if vpt is None:
        return None
    return vpt * taxa


def receita_renda(renda_mensal: float, meses_arrendados: float) -> float:
    return renda_mensal * meses_arrendados


def base_categoria_f(rendas: float, despesas_dedutiveis: float) -> float:
    return max(rendas - despesas_dedutiveis, 0.0)


def irs_categoria_f(
    base: float,
    regime: RegimeIRS,
    taxa_autonoma: float,
    taxa_marginal: float | None,
) -> float | None:
    if regime == "autonoma":
        return base * taxa_autonoma
    if regime == "englobamento":
        return None if taxa_marginal is None else base * taxa_marginal
    return None


def imposto_selo_arrendamento(renda_mensal: float, taxa: float = 0.10) -> float:
    return renda_mensal * taxa


def mais_valia(
    realizacao: float,
    valor_aquisicao: float | None,
    data_aquisicao: date | None,
    encargos: float,
    taxa_marginal: float | None,
    fator_englobamento: float = 0.5,
) -> MaisValia | None:
    if valor_aquisicao is None or data_aquisicao is None:
        return None
    saldo = realizacao - valor_aquisicao - encargos
    a_englobar = fator_englobamento * max(saldo, 0.0)
    imposto = None if taxa_marginal is None else a_englobar * taxa_marginal
    return MaisValia(saldo=saldo, a_englobar=a_englobar, imposto=imposto)
