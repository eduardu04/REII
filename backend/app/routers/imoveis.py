"""Imóveis do utilizador, a estimativa (grátis) e os pressupostos por omissão."""

from collections.abc import Callable
from uuid import UUID

from fastapi import APIRouter, Depends

from app.auth import utilizador_atual
from app.deps import get_repo, obter_bpstat
from app.finance import pressupostos_por_omissao
from app.fontes.bpstat import taxa_atual
from app.repo import Repo
from app.schemas import Estimativa, Imovel, ImovelIn, Pressupostos
from app.servicos import (
    estimativa_imovel,
    exigir_dados_de_mercado,
    imovel_ou_404,
    parametros,
    zona_ou_404,
)

router = APIRouter(tags=["imóveis"])

ORIGEM_COPIA = " · cópia guardada (BPstat indisponível)"


@router.post("/imoveis", status_code=201)
def criar_imovel(
    dados: ImovelIn, uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)
) -> Imovel:
    zona_ou_404(repo, dados.zona_id)
    return repo.criar_imovel(uid, dados)


@router.get("/imoveis")
def listar_imoveis(uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)) -> list[Imovel]:
    return repo.listar_imoveis(uid)


@router.get("/imoveis/{imovel_id}")
def obter_imovel(
    imovel_id: UUID, uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)
) -> Imovel:
    return imovel_ou_404(repo, uid, imovel_id)


@router.get("/imoveis/{imovel_id}/estimativa")
def obter_estimativa(
    imovel_id: UUID, uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)
) -> Estimativa:
    """O passo ③: não gasta créditos."""
    return estimativa_imovel(repo, imovel_ou_404(repo, uid, imovel_id))


@router.get("/imoveis/{imovel_id}/pressupostos")
def obter_pressupostos(
    imovel_id: UUID,
    uid: str = Depends(utilizador_atual),
    repo: Repo = Depends(get_repo),
    obter: Callable = Depends(obter_bpstat),
) -> Pressupostos:
    """Os pressupostos editáveis, com a origem de cada um. A BPstat consulta-se a cada pedido (RF09)."""
    imovel = imovel_ou_404(repo, uid, imovel_id)
    est = estimativa_imovel(repo, imovel)
    exigir_dados_de_mercado(est)
    taxa, da_copia = taxa_atual(repo, obter)
    p = pressupostos_por_omissao(est, imovel.area_m2, taxa, parametros(repo))
    if da_copia:  # R17
        p.origem["taxa_desconto"] += ORIGEM_COPIA
    return p
