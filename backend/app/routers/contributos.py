"""Contributos de preços (RF02, RF03, NF05). São anónimos: quem os regista não fica guardado (NF04)."""

from datetime import date
from typing import get_args
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, HttpUrl

from app.auth import utilizador_atual
from app.deps import get_repo
from app.estimate import INTERVALO_EUR_M2, contributo_valido, eur_m2
from app.repo import Repo
from app.schemas import ContributoIn, EstimativaZona, Origem, TipoContributo, Tipologia
from app.servicos import contributos_validos, mercado_zona, zona_ou_404

router = APIRouter(tags=["contributos"])


class ContributoPublico(BaseModel):
    """O que se mostra de um contributo: nunca o id nem quem o registou."""

    tipo: TipoContributo
    eur_m2: float
    tipologia: Tipologia
    data_ref: date
    origem: Origem
    fonte_url: HttpUrl | None


class ContributosZona(BaseModel):
    venda: int
    renda: int
    por_origem: dict[str, int]
    lista: list[ContributoPublico]


class ContributoCriado(BaseModel):
    id: UUID
    antes: EstimativaZona
    depois: EstimativaZona
    conta: bool  # False: fica gravado mas não entra nas estatísticas (R42)
    motivo: str | None = None  # só quando `conta` é False


def _motivo(c: ContributoIn) -> str:
    minimo, maximo = INTERVALO_EUR_M2[c.tipo]
    unidade = "€/m² por mês" if c.tipo == "renda" else "€/m²"
    intervalo = f"{_milhares(minimo)} e {_milhares(maximo)}"
    return f"Fica registado, mas não conta para a estimativa: o valor ({eur_m2(c):.2f} {unidade}) está fora do intervalo de {c.tipo} aceite, entre {intervalo} {unidade}."


def _milhares(n: float) -> str:
    return f"{n:,.0f}".replace(",", " ")


@router.get("/zonas/{zona_id}/contributos")
def contributos_da_zona(zona_id: UUID, repo: Repo = Depends(get_repo)) -> ContributosZona:
    """R20: contagens, origens e lista só com os contributos válidos dos últimos 24 meses. Público."""
    zona_ou_404(repo, zona_id)
    hoje = date.today()
    venda = contributos_validos(repo, zona_id, "venda", hoje)
    renda = contributos_validos(repo, zona_id, "renda", hoje)
    validos = sorted(venda + renda, key=lambda c: c.data_ref, reverse=True)
    return ContributosZona(
        venda=len(venda),
        renda=len(renda),
        por_origem={o: sum(c.origem == o for c in validos) for o in get_args(Origem)},
        lista=[
            ContributoPublico(
                tipo=c.tipo,
                eur_m2=eur_m2(c),
                tipologia=c.tipologia,
                data_ref=c.data_ref,
                origem=c.origem,
                fonte_url=c.fonte_url,
            )
            for c in validos
        ],
    )


@router.post("/contributos", status_code=201, dependencies=[Depends(utilizador_atual)])
def criar_contributo(c: ContributoIn, repo: Repo = Depends(get_repo)) -> ContributoCriado:
    """Grava o contributo e devolve a estimativa da freguesia antes e depois dele.

    Pede sessão, mas não guarda quem o registou (R2). Um contributo fora dos intervalos
    fica gravado e não conta para as estatísticas (`contributo_valido`).
    """
    zona_ou_404(repo, c.zona_id)
    antes = mercado_zona(repo, c.zona_id).estimativa
    contributo_id = repo.criar_contributo(c)
    depois = mercado_zona(repo, c.zona_id).estimativa
    conta = contributo_valido(c, date.today())
    return ContributoCriado(
        id=contributo_id, antes=antes, depois=depois, conta=conta, motivo=None if conta else _motivo(c)
    )
