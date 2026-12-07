"""Perfil do onboarding: a situação e a prioridade do utilizador (sem dados pessoais, NF04)."""

from fastapi import APIRouter, Depends

from app.auth import utilizador_atual
from app.deps import get_repo
from app.repo import Repo
from app.schemas import Perfil

router = APIRouter(tags=["perfil"])


@router.get("/perfil")
def obter_perfil(uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)) -> Perfil:
    return repo.obter_perfil(uid)


@router.put("/perfil")
def guardar_perfil(
    perfil: Perfil, uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)
) -> Perfil:
    repo.guardar_perfil(uid, perfil)
    return repo.obter_perfil(uid)
