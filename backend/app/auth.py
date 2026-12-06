"""Sessão do Clerk: o token (JWT RS256) verifica-se com o JWKS da instância (NF04: o utilizador é o `sub`)."""

import json
import logging
from functools import lru_cache

import jwt
from fastapi import Header, HTTPException

from app.config import get_settings

log = logging.getLogger(__name__)

SESSAO_INVALIDA = "Sessão inválida ou expirada"
AUTENTICACAO_NAO_CONFIGURADA = "Autenticação não configurada"
AUTENTICACAO_INDISPONIVEL = "Autenticação indisponível"
FOLGA_RELOGIO_S = 10
TIMEOUT_JWKS_S = 5


@lru_cache
def cliente_jwks(url: str) -> jwt.PyJWKClient:
    """Um cliente por URL: guarda as chaves do Clerk em cache entre pedidos."""
    return jwt.PyJWKClient(url, timeout=TIMEOUT_JWKS_S, headers={"User-Agent": "reii-api"})


def _sessao_invalida() -> HTTPException:
    return HTTPException(401, SESSAO_INVALIDA, headers={"WWW-Authenticate": "Bearer"})


def utilizador_atual(authorization: str | None = Header(None)) -> str:
    """O `sub` do token `Authorization: Bearer <jwt>`.

    Qualquer falha do token (em falta, mal formado, assinatura, `iss`, `azp`, expirado) → 401.
    Os problemas do servidor dão 503, porque um 401 levaria o app a pedir o login outra vez, em ciclo:
    sem `CLERK_JWKS_URL`/`CLERK_ISSUER` → «Autenticação não configurada»; sem chegar ao JWKS do
    Clerk (R35) → «Autenticação indisponível».
    """
    s = get_settings()
    if not s.clerk_jwks_url or not s.clerk_issuer:
        raise HTTPException(503, AUTENTICACAO_NAO_CONFIGURADA)

    esquema, _, token = (authorization or "").partition(" ")
    token = token.strip()
    if esquema.lower() != "bearer" or not token:
        raise _sessao_invalida()

    try:
        jwt.get_unverified_header(token)  # um token mal formado é 401 sem pedir as chaves
    except jwt.PyJWTError:
        raise _sessao_invalida() from None

    jwks = cliente_jwks(s.clerk_jwks_url)
    try:  # R45: não conseguir obter ou ler as chaves é problema do servidor (503), não do token
        jwks.get_jwk_set()
    except (jwt.PyJWKClientError, jwt.PyJWKSetError, ValueError):
        raise HTTPException(503, AUTENTICACAO_INDISPONIVEL) from None

    try:
        chave = jwks.get_signing_key_from_jwt(token)
        dados = jwt.decode(
            token,
            chave.key,
            algorithms=["RS256"],
            issuer=s.clerk_issuer,
            leeway=FOLGA_RELOGIO_S,
            options={"require": ["exp", "sub", "iss"]},
        )
    except (jwt.PyJWKClientConnectionError, json.JSONDecodeError):  # a renovação das chaves (kid novo) falhou
        raise HTTPException(503, AUTENTICACAO_INDISPONIVEL) from None
    except jwt.PyJWTError:
        raise _sessao_invalida() from None

    # R21: o token tem de ter sido emitido para o nosso app (o Clerk põe a origem no `azp`)
    azp = dados.get("azp")
    if not isinstance(azp, str) or azp.rstrip("/") != s.app_url.rstrip("/"):
        log.warning("azp do token (%s) diferente do esperado (%s)", azp, s.app_url.rstrip("/"))
        raise _sessao_invalida()
    sub = dados.get("sub")
    if not isinstance(sub, str) or not sub:
        raise _sessao_invalida()
    return sub
