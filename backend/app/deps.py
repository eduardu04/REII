"""Dependências da API (FastAPI)."""

from functools import lru_cache

from app.config import get_settings
from app.repo import Repo


@lru_cache
def get_repo() -> Repo:
    """Repositório Supabase, criado na 1.ª chamada (nada falha no import)."""
    from supabase import create_client

    from app.repo_supabase import SupabaseRepo

    s = get_settings()
    if not s.supabase_url or not s.supabase_secret_key:
        raise RuntimeError(
            "Faltam SUPABASE_URL e/ou SUPABASE_SECRET_KEY no ambiente. "
            "Define-as (ver backend/.env.example) antes de arrancar o servidor."
        )
    return SupabaseRepo(create_client(s.supabase_url, s.supabase_secret_key))
