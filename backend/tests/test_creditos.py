import hashlib
import hmac
import json
import time

import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import app
from tests.conftest import UTILIZADOR

SEGREDO_WEBHOOK = "whsec_teste"
CHAVE_TESTE = "sk_test_chave_falsa"


@pytest.fixture
def stripe_configurado(monkeypatch):
    """Variáveis do Stripe definidas no teste, para um `.env` local nunca mudar o resultado."""
    monkeypatch.setenv("STRIPE_SECRET_KEY", CHAVE_TESTE)
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", SEGREDO_WEBHOOK)
    monkeypatch.setenv("APP_URL", "http://app.teste")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def _evento(
    sessao: str = "cs_test_1",
    pacote: str | None = "familia",
    uid: str | None = UTILIZADOR,
    pago: str = "paid",
    tipo: str = "checkout.session.completed",
) -> bytes:
    objeto = {
        "id": sessao,
        "object": "checkout.session",
        "client_reference_id": uid,
        "payment_status": pago,
        "metadata": {"pacote_id": pacote} if pacote else {},
    }
    evento = {
        "id": "evt_test_1",
        "object": "event",
        "type": tipo,
        "data": {"object": objeto},
    }
    return json.dumps(evento).encode()


def _cabecalho(corpo: bytes, segredo: str = SEGREDO_WEBHOOK) -> dict:
    t = int(time.time())
    assinatura = hmac.new(
        segredo.encode(), f"{t}.".encode() + corpo, hashlib.sha256
    ).hexdigest()
    return {"Stripe-Signature": f"t={t},v1={assinatura}"}


def _enviar(cliente, corpo: bytes, cabecalho: dict | None = None):
    return cliente.post(
        "/api/stripe/webhook",
        content=corpo,
        headers=cabecalho if cabecalho is not None else _cabecalho(corpo),
    )


def test_saldo_e_pacotes(cliente, repo):
    repo.creditar_pagamento("cs_x", UTILIZADOR, "uma", 19)
    r = cliente.get("/api/creditos")
    assert r.status_code == 200
    assert r.json()["saldo"] == 19
    assert [p["id"] for p in r.json()["pacotes"]] == ["uma", "familia", "investidor"]


def test_checkout_pacote_invalido_422(cliente, stripe_configurado):
    r = cliente.post("/api/creditos/checkout", json={"pacote_id": "gratis"})
    assert r.status_code == 422


def test_checkout_devolve_url(cliente, stripe_configurado, monkeypatch):
    chamadas = []

    def falso_create(**params):
        chamadas.append(params)
        return {"url": "https://checkout.stripe.com/c/pay/cs_test_abc"}

    monkeypatch.setattr("stripe.checkout.Session.create", falso_create)
    r = cliente.post("/api/creditos/checkout", json={"pacote_id": "familia"})
    assert r.status_code == 200
    assert r.json() == {"url": "https://checkout.stripe.com/c/pay/cs_test_abc"}
    p = chamadas[0]
    assert p["mode"] == "payment"
    # API 2026-11-18.endive (stripe 17): `payment_method_types` foi removido nos Checkout Sessions.
    assert "payment_method_types" not in p
    assert p["allowed_payment_method_types"] == ["card"]
    assert p["api_key"] == CHAVE_TESTE
    assert p["client_reference_id"] == UTILIZADOR
    assert p["metadata"] == {"pacote_id": "familia"}
    assert p["success_url"] == "http://app.teste/creditos?estado=sucesso"
    assert p["cancel_url"] == "http://app.teste/creditos?estado=cancelado"
    [linha] = p["line_items"]
    assert linha["quantity"] == 1
    assert linha["price_data"]["currency"] == "eur"
    assert linha["price_data"]["unit_amount"] == 4900
    assert linha["price_data"]["product_data"]["name"] == "REII · Família (64 créditos)"


def test_checkout_sem_chave_503(cliente, monkeypatch):
    monkeypatch.delenv("STRIPE_SECRET_KEY", raising=False)
    get_settings.cache_clear()
    try:
        r = cliente.post("/api/creditos/checkout", json={"pacote_id": "uma"})
    finally:
        get_settings.cache_clear()
    assert r.status_code == 503
    assert r.json()["detail"] == "Pagamentos não configurados"


def test_webhook_assinatura_invalida_400(cliente, repo, stripe_configurado):
    corpo = _evento()
    r = _enviar(cliente, corpo, _cabecalho(corpo, segredo="whsec_outro"))
    assert r.status_code == 400
    assert repo.saldo(UTILIZADOR) == 0


def test_webhook_sem_cabecalho_400(cliente, repo, stripe_configurado):
    r = _enviar(cliente, _evento(), {})
    assert r.status_code == 400
    assert repo.saldo(UTILIZADOR) == 0


def test_webhook_sem_segredo_503(cliente, monkeypatch):
    monkeypatch.delenv("STRIPE_WEBHOOK_SECRET", raising=False)
    get_settings.cache_clear()
    try:
        r = _enviar(cliente, _evento())
    finally:
        get_settings.cache_clear()
    assert r.status_code == 503


def test_webhook_credita_pacote(cliente, repo, stripe_configurado):
    r = _enviar(cliente, _evento(pacote="familia"))
    assert r.status_code == 200
    assert repo.saldo(UTILIZADOR) == 64


def test_webhook_repetido_credita_uma_vez(cliente, repo, stripe_configurado):
    corpo = _evento(pacote="familia")
    assert _enviar(cliente, corpo).status_code == 200
    assert _enviar(cliente, corpo).status_code == 200
    assert repo.saldo(UTILIZADOR) == 64


def test_webhook_nao_pago_nao_credita(cliente, repo, stripe_configurado):
    r = _enviar(cliente, _evento(pago="unpaid"))
    assert r.status_code == 200
    assert repo.saldo(UTILIZADOR) == 0


def test_webhook_outro_evento_ignorado(cliente, repo, stripe_configurado):
    r = _enviar(cliente, _evento(tipo="payment_intent.created"))
    assert r.status_code == 200
    assert repo.saldo(UTILIZADOR) == 0


@pytest.mark.parametrize("pacote,uid", [("inventado", UTILIZADOR), (None, UTILIZADOR), ("uma", None)])
def test_webhook_dados_inuteis_200_sem_creditar(cliente, repo, stripe_configurado, pacote, uid):
    r = _enviar(cliente, _evento(pacote=pacote, uid=uid))
    assert r.status_code == 200
    assert repo.saldo(UTILIZADOR) == 0


def test_chave_live_recusada(monkeypatch):
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_live_chave_falsa")
    get_settings.cache_clear()
    try:
        with pytest.raises(RuntimeError, match="sk_test_"), TestClient(app):
            pass
    finally:
        get_settings.cache_clear()


def test_chave_de_teste_arranca(monkeypatch):
    monkeypatch.setenv("STRIPE_SECRET_KEY", CHAVE_TESTE)
    get_settings.cache_clear()
    try:
        with TestClient(app) as c:
            assert c.get("/health").status_code == 200
    finally:
        get_settings.cache_clear()


def test_checkout_urls_sem_barra_a_mais(cliente, monkeypatch, stripe_configurado):
    monkeypatch.setenv("APP_URL", "http://app.teste/")
    get_settings.cache_clear()
    chamadas = []
    monkeypatch.setattr("stripe.checkout.Session.create", lambda **p: chamadas.append(p) or {"url": "https://x"})
    assert cliente.post("/api/creditos/checkout", json={"pacote_id": "uma"}).status_code == 200
    assert chamadas[0]["success_url"] == "http://app.teste/creditos?estado=sucesso"
    assert chamadas[0]["cancel_url"] == "http://app.teste/creditos?estado=cancelado"
