"""O que os routers partilham: estimativas a partir do repositório, parâmetros fiscais e os erros comuns."""

from dataclasses import dataclass
from datetime import date
from uuid import UUID

from fastapi import HTTPException

from app.estimate import (
    contributo_valido,
    estimar_imovel,
    estimar_zona,
    inicio_validade,
)
from app.fiscal import PARAMETROS_2026
from app.repo import Repo
from app.schemas import (
    ContributoIn,
    Estimativa,
    EstimativaZona,
    Imovel,
    TipoContributo,
    ValorPraticado,
)

ANO_PARAMETROS = 2026

FREGUESIA_NAO_ENCONTRADA = "Freguesia não encontrada"
IMOVEL_NAO_ENCONTRADO = "Imóvel não encontrado"
ANALISE_NAO_ENCONTRADA = "Análise não encontrada"
SEM_DADOS_DE_MERCADO = "Sem dados de mercado para esta freguesia"
CREDITOS_INSUFICIENTES = "Créditos insuficientes"


def parametros(repo: Repo) -> dict[str, float]:
    """R13: os de 2026 de `app.fiscal`, substituídos pelos que estiverem na BD."""
    return {**{k: p.valor for k, p in PARAMETROS_2026.items()}, **repo.parametros(ANO_PARAMETROS)}


def contributos_validos(repo: Repo, zona_id: UUID, tipo: TipoContributo, hoje: date) -> list[ContributoIn]:
    """Os contributos da freguesia e do tipo, dos últimos 24 meses, que passam `contributo_valido`."""
    return [
        c for c in repo.contributos(zona_id, tipo, desde=inicio_validade(hoje)) if contributo_valido(c, hoje)
    ]


@dataclass(frozen=True)
class MercadoZona:
    """A estimativa da freguesia e os contributos válidos que a formaram."""

    estimativa: EstimativaZona
    venda: list[ContributoIn]
    renda: list[ContributoIn]


def mercado_zona(repo: Repo, zona_id: UUID) -> MercadoZona:
    hoje = date.today()
    venda = contributos_validos(repo, zona_id, "venda", hoje)
    renda = contributos_validos(repo, zona_id, "renda", hoje)
    return MercadoZona(estimar_zona(zona_id, repo.indicadores(zona_id), venda, renda, hoje), venda, renda)


def estimativa_imovel(repo: Repo, imovel: Imovel) -> Estimativa:
    m = mercado_zona(repo, imovel.zona_id)
    return estimar_imovel(m.estimativa, imovel.area_m2, imovel.estado, m.venda, m.renda)


def zona_ou_404(repo: Repo, zona_id: UUID) -> dict:
    zona = repo.obter_zona(zona_id)
    if zona is None:
        raise HTTPException(404, FREGUESIA_NAO_ENCONTRADA)
    return zona


def imovel_ou_404(repo: Repo, uid: str, imovel_id: UUID) -> Imovel:
    imovel = repo.obter_imovel(uid, imovel_id)
    if imovel is None:
        raise HTTPException(404, IMOVEL_NAO_ENCONTRADO)
    return imovel


def exigir_dados_de_mercado(est: Estimativa, praticado: ValorPraticado | None = None) -> None:
    """R14, R52: sem estimativa de venda ou de renda não há pressupostos nem análise.

    O valor praticado dispensa a estimativa do tipo que cobre.
    """
    sem_venda = est.venda is None and (praticado is None or praticado.tipo != "venda")
    sem_renda = est.renda is None and (praticado is None or praticado.tipo != "renda")
    if sem_venda or sem_renda:
        raise HTTPException(409, SEM_DADOS_DE_MERCADO)
