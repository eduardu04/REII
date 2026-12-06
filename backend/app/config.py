"""Configuração lida do ambiente (variáveis de `backend/.env.example`)."""

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

# R36: só o `backend/.env`, por caminho fixo. Sem caminho, o python-dotenv sobe as pastas
# à procura de um `.env` e pode carregar um que não é do projeto (ex.: `~/.env`).
CAMINHO_ENV = Path(__file__).resolve().parent.parent / ".env"


@dataclass(frozen=True)
class Settings:
    supabase_url: str | None
    supabase_secret_key: str | None
    anthropic_api_key: str | None
    stripe_secret_key: str | None
    stripe_webhook_secret: str | None
    clerk_jwks_url: str | None
    clerk_issuer: str | None
    app_url: str
    frontend_origin: str | None


@lru_cache
def get_settings() -> Settings:
    load_dotenv(dotenv_path=CAMINHO_ENV)  # sem o ficheiro não faz nada; não substitui o ambiente
    env = os.environ.get
    return Settings(
        supabase_url=env("SUPABASE_URL") or None,
        supabase_secret_key=env("SUPABASE_SECRET_KEY") or None,
        anthropic_api_key=env("ANTHROPIC_API_KEY") or None,
        stripe_secret_key=env("STRIPE_SECRET_KEY") or None,
        stripe_webhook_secret=env("STRIPE_WEBHOOK_SECRET") or None,
        clerk_jwks_url=env("CLERK_JWKS_URL") or None,
        clerk_issuer=env("CLERK_ISSUER") or None,
        app_url=env("APP_URL") or "http://localhost:3000",
        frontend_origin=env("FRONTEND_ORIGIN") or None,
    )
