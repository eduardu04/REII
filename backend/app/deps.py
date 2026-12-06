"""Dependências da API (FastAPI)."""

from collections.abc import Callable
from functools import lru_cache

import httpx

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


def obter_bpstat() -> Callable[..., httpx.Response]:
    """A função que faz o pedido à BPstat (R22): os testes substituem-na para não usar a rede."""
    return httpx.get


def cliente_ia():
    """O cliente da Anthropic (15 s, sem repetições: RF10/NF02) ou `None` sem chave; os testes substituem-no."""
    chave = get_settings().anthropic_api_key
    if not chave:
        return None
    import anthropic

    return anthropic.Anthropic(api_key=chave, timeout=15.0, max_retries=0)
