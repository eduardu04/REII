"""Créditos: saldo, checkout do Stripe (só modo de teste) e o webhook que credita o pagamento."""

import logging
from typing import Literal

import stripe
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel

from app.auth import utilizador_atual
from app.config import Settings, get_settings
from app.deps import get_repo
from app.repo import Repo
from app.schemas import PACOTES, Creditos

logger = logging.getLogger(__name__)

router = APIRouter(tags=["creditos"])

PAGAMENTOS_NAO_CONFIGURADOS = "Pagamentos não configurados"
ASSINATURA_INVALIDA = "Assinatura do webhook inválida"
CHAVE_NAO_E_DE_TESTE = "O REII só aceita chaves do Stripe em modo de teste (sk_test_…)"


def verificar_stripe(settings: Settings) -> None:
    """R24: o backend recusa arrancar com uma chave do Stripe que não seja de teste."""
    chave = settings.stripe_secret_key
    if chave and not chave.startswith("sk_test_"):
        raise RuntimeError(CHAVE_NAO_E_DE_TESTE)


class PedidoCheckout(BaseModel):
    pacote_id: Literal["uma", "familia", "investidor"]


class SessaoCheckout(BaseModel):
    url: str


@router.get("/creditos")
def obter_creditos(uid: str = Depends(utilizador_atual), repo: Repo = Depends(get_repo)) -> Creditos:
    return Creditos(saldo=repo.saldo(uid), pacotes=PACOTES)


@router.post("/creditos/checkout")
def criar_checkout(pedido: PedidoCheckout, uid: str = Depends(utilizador_atual)) -> SessaoCheckout:
    s = get_settings()
    if not s.stripe_secret_key:
        raise HTTPException(503, PAGAMENTOS_NAO_CONFIGURADOS)
    pacote = next(p for p in PACOTES if p.id == pedido.pacote_id)
    app_url = s.app_url.rstrip("/")
    try:
        sessao = stripe.checkout.Session.create(
            api_key=s.stripe_secret_key,
            mode="payment",
            allowed_payment_method_types=["card"],
            line_items=[
                {
                    "quantity": 1,
                    "price_data": {
                        "currency": "eur",
                        "unit_amount": round(pacote.preco_eur * 100),
                        "product_data": {"name": f"REII · {pacote.nome} ({pacote.creditos} créditos)"},
                    },
                }
            ],
            client_reference_id=uid,
            metadata={"pacote_id": pacote.id},
            success_url=f"{app_url}/creditos?estado=sucesso",
            cancel_url=f"{app_url}/creditos?estado=cancelado",
        )
    except stripe.StripeError:
        logger.exception("Falha a criar a sessão de checkout do Stripe")
        raise HTTPException(502, "Pagamentos indisponíveis") from None
    return SessaoCheckout(url=sessao["url"])


@router.post("/stripe/webhook")
async def webhook_stripe(request: Request, repo: Repo = Depends(get_repo)) -> dict:
    """Sem Clerk: a autenticidade vem da assinatura. Depois de validada, responde sempre 200."""
    segredo = get_settings().stripe_webhook_secret
    if not segredo:
        raise HTTPException(503, PAGAMENTOS_NAO_CONFIGURADOS)

    corpo = await request.body()
    try:
        evento = stripe.Webhook.construct_event(corpo, request.headers.get("stripe-signature"), segredo)
    except (ValueError, stripe.SignatureVerificationError):
        raise HTTPException(400, ASSINATURA_INVALIDA) from None

    if evento["type"] != "checkout.session.completed":
        return {"recebido": True}

    sessao = evento["data"]["object"].to_dict()
    if sessao.get("payment_status") != "paid":
        return {"recebido": True}

    uid = sessao.get("client_reference_id")
    pacote_id = (sessao.get("metadata") or {}).get("pacote_id")
    pacote = next((p for p in PACOTES if p.id == pacote_id), None)
    if not uid or pacote is None:
        logger.warning("Pagamento %s sem utilizador ou com pacote desconhecido", sessao.get("id"))
        return {"recebido": True}

    # Os créditos vêm sempre de PACOTES; a sessão só se credita uma vez (o Stripe reenvia eventos).
    # (o endpoint é `async` por causa de `request.body()`: a chamada bloqueante ao repo vai para um fio)
    await run_in_threadpool(repo.creditar_pagamento, sessao["id"], uid, pacote.id, pacote.creditos)
    return {"recebido": True}
