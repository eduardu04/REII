"""Freguesias e a estimativa de mercado de cada uma (públicas: não pedem sessão)."""

from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.deps import get_repo
from app.repo import Repo
from app.schemas import EstimativaZona
from app.servicos import mercado_zona, zona_ou_404

router = APIRouter(tags=["zonas"])


class ZonaComEstimativa(BaseModel):
    zona: dict
    estimativa: EstimativaZona


@router.get("/zonas")
def listar_zonas(repo: Repo = Depends(get_repo)) -> list[dict]:
    return repo.listar_zonas()


@router.get("/zonas/{zona_id}")
def obter_zona(zona_id: UUID, repo: Repo = Depends(get_repo)) -> ZonaComEstimativa:
    zona = zona_ou_404(repo, zona_id)
    return ZonaComEstimativa(zona=zona, estimativa=mercado_zona(repo, zona_id).estimativa)
