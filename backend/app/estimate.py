"""Estimativa de mercado por freguesia (RF02, RF03, NF05): INE e contributos, com o limiar de 5.

Sem arredondamentos: quem mostra é que arredonda. As regras estão em `docs/motor.md`.
"""

import re
import statistics
from datetime import date
from uuid import UUID

from app.fontes.ine import CODIGO_INE, INDICADOR_RENDA, INDICADOR_VENDA, url_xurl
from app.schemas import (
    ContributoIn,
    Estado,
    Estimativa,
    EstimativaZona,
    Fonte,
    Intervalo,
    Ponto,
    TipoContributo,
)

LIMIAR_CONTRIBUTOS = 5  # válidos, da mesma freguesia e do mesmo tipo
ANOS_VALIDADE = 2  # 24 meses
INTERVALO_EUR_M2: dict[str, tuple[float, float]] = {"renda": (1.0, 50.0), "venda": (500.0, 30_000.0)}
FATOR_ESTADO: dict[str, float] = {"novo": 1.05, "bom": 1.0, "para_obras": 0.85}
MARGEM_INE = 0.10  # só com o INE, o intervalo é a mediana × [0,9; 1,1]
ANOS_VALORIZACAO = 5

INDICADOR: dict[str, str] = {"venda": INDICADOR_VENDA, "renda": INDICADOR_RENDA}
SEM_DADOS = Fonte(nome="Sem dados", periodo="", url="")

_TRIMESTRE = re.compile(r"^(\d{4})T([1-4])$")
_ANO = re.compile(r"^\d{4}$")


def eur_m2(c: ContributoIn) -> float:
    """Renda: renda mensal / área. Venda: preço total / área."""
    return c.valor / c.area_m2


def inicio_validade(hoje: date) -> date:
    """O mesmo dia dois anos antes (29/02 → 28/02)."""
    try:
        return hoje.replace(year=hoje.year - ANOS_VALIDADE)
    except ValueError:
        return hoje.replace(year=hoje.year - ANOS_VALIDADE, day=28)


def contributo_valido(c: ContributoIn, hoje: date) -> bool:
    """€/m² dentro do intervalo do tipo (limites incluídos) e data nos últimos 24 meses, sem passar de hoje."""
    minimo, maximo = INTERVALO_EUR_M2[c.tipo]
    return minimo <= eur_m2(c) <= maximo and inicio_validade(hoje) <= c.data_ref <= hoje


def _ordenada(pontos: list[Ponto]) -> list[Ponto]:
    return sorted(pontos, key=lambda p: p.periodo)


def _periodo_anos_antes(periodo: str, anos: int) -> str | None:
    """«2026T2» → «2021T2»; «2024» → «2019». Pelo rótulo, não pela posição na série."""
    if m := _TRIMESTRE.match(periodo):
        return f"{int(m.group(1)) - anos}T{m.group(2)}"
    if _ANO.match(periodo):
        return str(int(periodo) - anos)
    return None


def valorizacao_anual(serie_venda: list[Ponto]) -> float | None:
    """(último / valor de há 5 anos) ** (1/5) − 1; `None` se faltar o ponto de há 5 anos."""
    serie = _ordenada(serie_venda)
    if not serie:
        return None
    ultimo = serie[-1]
    alvo = _periodo_anos_antes(ultimo.periodo, ANOS_VALORIZACAO)
    base = next((p for p in serie if p.periodo == alvo), None)
    if base is None or base.valor <= 0 or ultimo.valor <= 0:
        return None
    return (ultimo.valor / base.valor) ** (1 / ANOS_VALORIZACAO) - 1


def _estimar_tipo(
    tipo: TipoContributo,
    zona_id: UUID,
    serie_ine: list[Ponto],
    contributos: list[ContributoIn],
    hoje: date,
) -> tuple[float | None, int, bool, Fonte]:
    """(€/m², comparáveis, dados insuficientes, fonte) de um tipo."""
    validos = [
        eur_m2(c)
        for c in contributos
        if c.tipo == tipo and c.zona_id == zona_id and contributo_valido(c, hoje)
    ]
    n = len(validos)
    if n >= LIMIAR_CONTRIBUTOS:
        fonte = Fonte(nome=f"Contributos REII (n={n})", periodo="últimos 24 meses", url="")
        return statistics.median(validos), n, False, fonte
    if serie_ine:
        return serie_ine[-1].valor, n, True, _fonte_ine(tipo, serie_ine)
    return None, n, True, SEM_DADOS


def _fonte_ine(tipo: TipoContributo, serie_ine: list[Ponto]) -> Fonte | None:
    """O indicador do INE, o período do último ponto da série (já ordenada) e a ligação; `None` sem série."""
    if not serie_ine:
        return None
    codigo = CODIGO_INE[INDICADOR[tipo]]
    return Fonte(nome=f"INE, indicador {codigo}", periodo=serie_ine[-1].periodo, url=url_xurl(codigo))


def estimar_zona(
    zona_id: UUID,
    indicadores: dict[str, list[Ponto]],
    contributos_venda: list[ContributoIn],
    contributos_renda: list[ContributoIn],
    hoje: date,
) -> EstimativaZona:
    """€/m² de venda e de renda da freguesia.

    Com 5 ou mais contributos válidos de um tipo, a mediana dos seus €/m²; com menos, o último valor
    do INE e «dados insuficientes»; sem nenhum dos dois, `None`. Os contributos filtram-se aqui com
    `contributo_valido` (e só contam os desta freguesia e deste tipo).
    """
    serie_venda = _ordenada(indicadores.get(INDICADOR_VENDA, []))
    serie_renda = _ordenada(indicadores.get(INDICADOR_RENDA, []))
    venda, n_venda, insuf_venda, fonte_venda = _estimar_tipo(
        "venda", zona_id, serie_venda, contributos_venda, hoje
    )
    renda, n_renda, insuf_renda, fonte_renda = _estimar_tipo(
        "renda", zona_id, serie_renda, contributos_renda, hoje
    )
    return EstimativaZona(
        zona_id=zona_id,
        venda_eur_m2=venda,
        renda_eur_m2=renda,
        comparaveis_venda=n_venda,
        comparaveis_renda=n_renda,
        dados_insuficientes_venda=insuf_venda,
        dados_insuficientes_renda=insuf_renda,
        fonte_venda=fonte_venda,
        fonte_renda=fonte_renda,
        valorizacao_anual=valorizacao_anual(serie_venda),
        serie_venda=serie_venda,
        fonte_serie_venda=_fonte_ine("venda", serie_venda),
    )


def _intervalo(
    tipo: TipoContributo,
    eur_m2_zona: float | None,
    insuficiente: bool,
    contributos: list[ContributoIn],
    area_m2: float,
    fator: float,
) -> Intervalo | None:
    if eur_m2_zona is None:
        return None
    mediana = eur_m2_zona * fator * area_m2
    valores = sorted(eur_m2(c) for c in contributos if c.tipo == tipo)
    if not insuficiente and len(valores) >= LIMIAR_CONTRIBUTOS:
        q1, _, q3 = statistics.quantiles(valores, n=4, method="inclusive")
        minimo, maximo = q1 * fator * area_m2, q3 * fator * area_m2
    else:
        minimo, maximo = mediana * (1 - MARGEM_INE), mediana * (1 + MARGEM_INE)
    return Intervalo(minimo=minimo, mediana=mediana, maximo=maximo, eur_m2=eur_m2_zona * fator)


def estimar_imovel(
    zona: EstimativaZona,
    area_m2: float,
    estado: Estado,
    contributos_venda: list[ContributoIn],
    contributos_renda: list[ContributoIn],
) -> Estimativa:
    """Valor de venda e renda mensal do imóvel, em euros: €/m² da zona × fator de estado × área.

    Quem chama passa os contributos JÁ filtrados por `contributo_valido` (os mesmos que deram a zona).
    Com contributos (a zona não tem «dados insuficientes» nesse tipo), o intervalo vai do 1.º ao 3.º
    quartil dos €/m²; só com o INE, é a mediana × [0,9; 1,1]; sem nenhum dos dois, `None`.
    """
    fator = FATOR_ESTADO[estado]
    venda = _intervalo(
        "venda", zona.venda_eur_m2, zona.dados_insuficientes_venda, contributos_venda, area_m2, fator
    )
    renda = _intervalo(
        "renda", zona.renda_eur_m2, zona.dados_insuficientes_renda, contributos_renda, area_m2, fator
    )
    return Estimativa(**zona.model_dump(), venda=venda, renda=renda)
