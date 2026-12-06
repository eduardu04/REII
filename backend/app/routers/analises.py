"""Análises completas (gastam créditos), a consulta e a simulação (grátis)."""

from datetime import datetime, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.auth import utilizador_atual
from app.deps import get_repo
from app.finance import analisar
from app.repo import Repo, SaldoInsuficiente
from app.schemas import CUSTO_ANALISE, Analise, Pressupostos, Resultado
from app.servicos import (
    ANALISE_NAO_ENCONTRADA,
    CREDITOS_INSUFICIENTES,
    estimativa_imovel,
    exigir_dados_de_mercado,
    imovel_ou_404,
    parametros,
)

router = APIRouter(tags=["análises"])


class PedidoAnalise(BaseModel):
    imovel_id: UUID
    pressupostos: Pressupostos


class PedidoSimulacao(BaseModel):
    pressupostos: Pressupostos


def _analise_ou_404(repo: Repo, uid: str, analise_id: UUID) -> Analise:
    analise = repo.obter_analise(uid, analise_id)
    if analise is None:
        raise HTTPException(404, ANALISE_NAO_ENCONTRADA)
    return analise


@router.post("/analises", status_code=201)
def criar_analise(
    pedido: PedidoAnalise, uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)
) -> Analise:
    """R18: imóvel (404) → estimativa (409, sem debitar) → contas → débito (402) → explicação → gravar.

    Cada pedido debita uma vez, num só passo atómico do repositório, que nunca deixa o saldo
    negativo. O duplo clique em «Calcular» evita-o o app, que desliga o botão (Review Focus 1).
    """
    imovel = imovel_ou_404(repo, uid, pedido.imovel_id)
    est = estimativa_imovel(repo, imovel)
    exigir_dados_de_mercado(est)
    resultado = analisar(imovel, est, pedido.pressupostos, parametros(repo))
    try:
        repo.debitar(uid, CUSTO_ANALISE)
    except SaldoInsuficiente:
        raise HTTPException(402, CREDITOS_INSUFICIENTES) from None
    # Tarefa 9: a explicação por IA entra aqui (depois do débito, antes de gravar)
    explicacao: str | None = None
    analise = Analise(
        id=uuid4(),
        imovel_id=imovel.id,
        pressupostos=pedido.pressupostos,
        estimativa=est,
        resultado=resultado,
        explicacao=explicacao,
        criado_em=datetime.now(timezone.utc),
    )
    return repo.criar_analise(uid, analise)


@router.get("/analises")
def listar_analises(
    imovel_id: UUID | None = None, uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)
) -> list[Analise]:
    return repo.listar_analises(uid, imovel_id)


@router.get("/analises/{analise_id}")
def obter_analise(
    analise_id: UUID, uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)
) -> Analise:
    return _analise_ou_404(repo, uid, analise_id)


@router.post("/analises/{analise_id}/simular")
def simular(
    analise_id: UUID,
    pedido: PedidoSimulacao,
    uid: str = Depends(utilizador_atual),
    repo: Repo = Depends(get_repo),
) -> Resultado:
    """Refaz as contas com outros pressupostos, a partir da estimativa guardada. Não debita nem grava."""
    analise = _analise_ou_404(repo, uid, analise_id)
    imovel = imovel_ou_404(repo, uid, analise.imovel_id)
    return analisar(imovel, analise.estimativa, pedido.pressupostos, parametros(repo))
