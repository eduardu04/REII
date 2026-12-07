"""Configuração (R36): só o `backend/.env`, por um caminho fixo; nunca um `.env` de uma pasta acima."""

import os
from pathlib import Path

import pytest

from app import config
from app.config import get_settings

VARIAVEL = "REII_TESTE_DOTENV"


@pytest.fixture
def limpo(monkeypatch):
    monkeypatch.delenv(VARIAVEL, raising=False)
    get_settings.cache_clear()
    try:
        yield
    finally:
        os.environ.pop(VARIAVEL, None)  # o load_dotenv escreve no os.environ diretamente
        get_settings.cache_clear()


def test_carrega_so_o_env_do_backend_por_caminho_fixo(limpo, monkeypatch):
    chamadas = []
    monkeypatch.setattr(config, "load_dotenv", lambda *a, **k: chamadas.append((a, k)))
    get_settings()
    backend = Path(config.__file__).resolve().parent.parent
    assert config.CAMINHO_ENV == backend / ".env"
    assert len(chamadas) == 1
    args, kwargs = chamadas[0]
    caminho = kwargs.get("dotenv_path", args[0] if args else None)
    assert caminho == backend / ".env"  # sem caminho, o python-dotenv subiria as pastas à procura
    assert not kwargs.get("override", False)


def test_nao_usa_env_de_uma_pasta_acima(limpo, monkeypatch, tmp_path):
    (tmp_path / ".env").write_text(f"{VARIAVEL}=da_pasta_de_cima\n", encoding="utf-8")
    backend = tmp_path / "backend"
    backend.mkdir()
    monkeypatch.setattr(config, "CAMINHO_ENV", backend / ".env")  # o backend sem .env
    monkeypatch.chdir(backend)
    get_settings()  # não falha sem o ficheiro
    assert VARIAVEL not in os.environ


def test_env_do_backend_nao_substitui_o_ambiente(limpo, monkeypatch, tmp_path):
    env = tmp_path / ".env"
    env.write_text(f"{VARIAVEL}=do_ficheiro\nAPP_URL=https://do-ficheiro.teste\n", encoding="utf-8")
    monkeypatch.setattr(config, "CAMINHO_ENV", env)
    monkeypatch.setenv("APP_URL", "https://do-ambiente.teste")
    assert get_settings().app_url == "https://do-ambiente.teste"
    assert os.environ[VARIAVEL] == "do_ficheiro"


def test_origem_cors_e_a_do_frontend_ou_a_app_url():
    from types import SimpleNamespace

    from app.main import origem_permitida

    assert origem_permitida(SimpleNamespace(frontend_origin="https://a.teste", app_url="https://b.teste")) == "https://a.teste"
    assert origem_permitida(SimpleNamespace(frontend_origin=None, app_url="https://b.teste")) == "https://b.teste"


def test_app_url_por_omissao_e_a_porta_do_app_em_local(limpo, monkeypatch):
    """O app corre em local na porta 3010: CORS, `azp` do token e regresso do Stripe."""
    monkeypatch.setattr(config, "load_dotenv", lambda *a, **k: None)
    monkeypatch.delenv("APP_URL", raising=False)
    assert get_settings().app_url == "http://localhost:3010"


def test_env_example_usa_a_porta_do_app_em_local():
    exemplo = (Path(config.__file__).resolve().parent.parent / ".env.example").read_text(encoding="utf-8")
    assert "APP_URL=http://localhost:3010\n" in exemplo
    assert "FRONTEND_ORIGIN=http://localhost:3010\n" in exemplo
