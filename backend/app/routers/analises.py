"""Análises completas (gastam créditos), a consulta e a simulação (grátis)."""

import logging
import threading
from datetime import date, datetime, timezone
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, StringConstraints

from app.auth import utilizador_atual
from app.deps import cliente_ia, get_repo
from app.finance import analisar
from app.ia import explicar, responder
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

log = logging.getLogger(__name__)

router = APIRouter(tags=["análises"])

MAX_PERGUNTAS_POR_DIA = 20
LIMITE_PERGUNTAS = "Limite de perguntas de hoje atingido. Tente amanhã."
_perguntas: dict[str, tuple[date, int]] = {}  # uid → (dia UTC, perguntas feitas); em memória, por processo
_trinco = threading.Lock()


def reiniciar_limites() -> None:
    _perguntas.clear()


def _contar_pergunta(uid: str) -> None:
    """R47: teto diário de perguntas à IA por utilizador (UTC). Lança 429 ao passar."""
    hoje = datetime.now(timezone.utc).date()
    with _trinco:
        dia, n = _perguntas.get(uid, (hoje, 0))
        if dia != hoje:
            n = 0
        if n >= MAX_PERGUNTAS_POR_DIA:
            raise HTTPException(429, LIMITE_PERGUNTAS)
        _perguntas[uid] = (hoje, n + 1)


class PedidoAnalise(BaseModel):
    imovel_id: UUID
    pressupostos: Pressupostos


class PedidoSimulacao(BaseModel):
    pressupostos: Pressupostos


class PedidoPergunta(BaseModel):
    pergunta: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class RespostaPergunta(BaseModel):
    resposta: str | None


def _analise_ou_404(repo: Repo, uid: str, analise_id: UUID) -> Analise:
    analise = repo.obter_analise(uid, analise_id)
    if analise is None:
        raise HTTPException(404, ANALISE_NAO_ENCONTRADA)
    return analise


@router.post("/analises", status_code=201)
def criar_analise(
    pedido: PedidoAnalise,
    uid: str = Depends(utilizador_atual),
    repo: Repo = Depends(get_repo),
    ia=Depends(cliente_ia),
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
    # `explicar` engole qualquer falha (NF10): depois do débito nada pode impedir a gravação
    explicacao = explicar(resultado, pedido.pressupostos, est, ia)
    analise = Analise(
        id=uuid4(),
        imovel_id=imovel.id,
        pressupostos=pedido.pressupostos,
        estimativa=est,
        resultado=resultado,
        explicacao=explicacao,
        criado_em=datetime.now(timezone.utc),
    )
    try:
        return repo.criar_analise(uid, analise)
    except Exception as erro:
        # o débito já foi feito: fica o rasto para devolver os créditos à mão
        log.error(
            "Análise não gravada depois do débito: utilizador %s, %s créditos debitados, erro %s",
            uid,
            CUSTO_ANALISE,
            type(erro).__name__,
        )
        raise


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


@router.post("/analises/{analise_id}/perguntas")
def perguntar(
    analise_id: UUID,
    pedido: PedidoPergunta,
    uid: str = Depends(utilizador_atual),
    repo: Repo = Depends(get_repo),
    ia=Depends(cliente_ia),
) -> RespostaPergunta:
    """Responde a uma pergunta sobre a análise (RF10). Não debita; `resposta = None` se a IA falhar."""
    analise = _analise_ou_404(repo, uid, analise_id)
    _contar_pergunta(uid)
    return RespostaPergunta(resposta=responder(pedido.pergunta, analise, ia))
