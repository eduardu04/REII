"""Sessão do Clerk: JWT RS256 verificado com o JWKS da instância, `iss` e `azp` (R21).

A chave RSA é gerada aqui e o cliente JWKS é o do PyJWT com as chaves dadas: nenhum teste usa a rede.
"""

import json
import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import HTTPException
from fastapi.testclient import TestClient
from jwt.algorithms import RSAAlgorithm

from app import auth
from app.auth import utilizador_atual
from app.config import get_settings
from app.deps import get_repo
from app.main import app
from app.repo import MemoryRepo

JWKS_URL = "https://clerk.reii.teste/.well-known/jwks.json"
ISSUER = "https://clerk.reii.teste"
APP_URL = "https://app.reii.teste"
KID = "chave-de-teste"
SESSAO_INVALIDA = {"detail": "Sessão inválida ou expirada"}


def _nova_chave() -> rsa.RSAPrivateKey:
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


@pytest.fixture(scope="module")
def chave() -> rsa.RSAPrivateKey:
    return _nova_chave()


class JWKSFalso(jwt.PyJWKClient):
    """O cliente JWKS do PyJWT, mas com o conjunto de chaves dado em vez do pedido à rede."""

    def __init__(self, jwks: dict) -> None:
        super().__init__(JWKS_URL)
        self._jwks = jwks

    def fetch_data(self) -> dict:
        return self._jwks


@pytest.fixture
def clerk(monkeypatch, chave):
    """Variáveis do Clerk definidas aqui (o `.env` não entra) e o JWKS com a chave pública do teste."""
    monkeypatch.setattr("app.config.load_dotenv", lambda *a, **k: None)
    monkeypatch.setenv("CLERK_JWKS_URL", JWKS_URL)
    monkeypatch.setenv("CLERK_ISSUER", ISSUER)
    monkeypatch.setenv("APP_URL", APP_URL)
    get_settings.cache_clear()
    jwk = RSAAlgorithm.to_jwk(chave.public_key(), as_dict=True) | {"kid": KID, "alg": "RS256", "use": "sig"}
    falso = JWKSFalso({"keys": [jwk]})
    urls: list[str] = []

    def cliente_jwks(url: str) -> jwt.PyJWKClient:
        urls.append(url)
        return falso

    monkeypatch.setattr(auth, "cliente_jwks", cliente_jwks)
    try:
        yield urls
    finally:
        get_settings.cache_clear()


@pytest.fixture
def http():
    """A API sem substituir a autenticação (o repositório é em memória)."""
    app.dependency_overrides[get_repo] = lambda: MemoryRepo()
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def token(chave: rsa.RSAPrivateKey, **campos) -> str:
    """Um token de sessão como o do Clerk; um campo a `None` sai do token."""
    agora = int(time.time())
    claims = {
        "sub": "user_abc",
        "iss": ISSUER,
        "azp": APP_URL,
        "sid": "sess_teste",
        "iat": agora,
        "nbf": agora,
        "exp": agora + 60,
    } | campos
    claims = {k: v for k, v in claims.items() if v is not None}
    return jwt.encode(claims, chave, algorithm="RS256", headers={"kid": KID})


def bearer(t: str) -> str:
    return f"Bearer {t}"


def recusado(authorization: str | None) -> HTTPException:
    with pytest.raises(HTTPException) as erro:
        utilizador_atual(authorization)
    return erro.value


def test_token_valido_devolve_sub(clerk, chave, http):
    t = token(chave)
    assert utilizador_atual(bearer(t)) == "user_abc"
    assert clerk == [JWKS_URL]
    r = http.get("/api/imoveis", headers={"Authorization": bearer(t)})
    assert r.status_code == 200
    assert r.json() == []


def test_token_expirado_401(clerk, chave, http):
    """Review Focus 2: a sessão expirada a meio do percurso dá 401 (o app leva ao login), nunca 500."""
    agora = int(time.time())
    t = token(chave, iat=agora - 3600, nbf=agora - 3600, exp=agora - 30)  # mais do que os 10 s de folga
    r = http.get("/api/imoveis", headers={"Authorization": bearer(t)})
    assert r.status_code == 401
    assert r.json() == SESSAO_INVALIDA
    assert r.headers["www-authenticate"] == "Bearer"


def test_token_expirado_ha_menos_de_10_s_ainda_passa(clerk, chave):
    t = token(chave, exp=int(time.time()) - 5)  # relógios desacertados
    assert utilizador_atual(bearer(t)) == "user_abc"


def test_issuer_errado_401(clerk, chave):
    erro = recusado(bearer(token(chave, iss="https://outra-instancia.clerk.teste")))
    assert (erro.status_code, erro.detail) == (401, SESSAO_INVALIDA["detail"])


def test_sem_token_401(clerk, http):
    r = http.get("/api/imoveis")
    assert r.status_code == 401
    assert r.json() == SESSAO_INVALIDA
    for authorization in (None, "", "Bearer", "Bearer ", "Basic dXNlcjpwYXNz", "Bearer isto-nao-e-um-jwt"):
        assert recusado(authorization).status_code == 401


def test_azp_diferente_ou_em_falta_401(clerk, chave):
    assert recusado(bearer(token(chave, azp="https://site-alheio.teste"))).status_code == 401
    assert recusado(bearer(token(chave, azp=None))).status_code == 401


def test_azp_compara_sem_barra_final(clerk, chave, monkeypatch):
    assert utilizador_atual(bearer(token(chave, azp=APP_URL + "/"))) == "user_abc"
    monkeypatch.setenv("APP_URL", APP_URL + "/")
    get_settings.cache_clear()
    assert utilizador_atual(bearer(token(chave))) == "user_abc"


def test_sem_sub_401(clerk, chave):
    assert recusado(bearer(token(chave, sub=None))).status_code == 401


def test_assinatura_invalida_401(clerk, chave):
    assert recusado(bearer(token(_nova_chave()))).status_code == 401  # outra chave, mesmo kid
    sem_assinatura = jwt.encode(
        {"sub": "user_abc", "iss": ISSUER, "azp": APP_URL, "exp": int(time.time()) + 60},
        None,
        algorithm="none",
        headers={"kid": KID},
    )
    assert recusado(bearer(sem_assinatura)).status_code == 401
    desconhecida = jwt.encode(
        {"sub": "user_abc", "iss": ISSUER, "azp": APP_URL, "exp": int(time.time()) + 60},
        chave,
        algorithm="RS256",
        headers={"kid": "outra-kid"},
    )
    assert recusado(bearer(desconhecida)).status_code == 401


@pytest.fixture
def sem_clerk(monkeypatch):
    monkeypatch.setattr("app.config.load_dotenv", lambda *a, **k: None)
    monkeypatch.setenv("CLERK_JWKS_URL", "")
    monkeypatch.setenv("CLERK_ISSUER", "")
    get_settings.cache_clear()
    try:
        yield
    finally:
        get_settings.cache_clear()


def test_sem_configuracao_503(sem_clerk, chave, http):
    """Sem CLERK_* o servidor está mal configurado: 503, para o app não o tratar como sessão expirada."""
    r = http.get("/api/imoveis", headers={"Authorization": bearer(token(chave))})
    assert r.status_code == 503
    assert r.json() == {"detail": "Autenticação não configurada"}


class JWKSEmBaixo(jwt.PyJWKClient):
    """O cliente JWKS do PyJWT quando o URL do Clerk não responde (o que o `fetch_data` real lança)."""

    def __init__(self) -> None:
        super().__init__(JWKS_URL)

    def fetch_data(self) -> dict:
        raise jwt.PyJWKClientConnectionError('Fail to fetch data from the url, err: "timed out"')


def test_jwks_indisponivel_503(clerk, chave, http, monkeypatch):
    """R35: sem chegar ao JWKS do Clerk o servidor não sabe validar; um 401 levaria o app a um ciclo de login."""
    monkeypatch.setattr(auth, "cliente_jwks", lambda url: JWKSEmBaixo())
    r = http.get("/api/imoveis", headers={"Authorization": bearer(token(chave))})
    assert r.status_code == 503
    assert r.json() == {"detail": "Autenticação indisponível"}
    # um token mal formado continua a ser 401: nem chega a pedir as chaves
    assert recusado(bearer("isto-nao-e-um-jwt")).status_code == 401


class JWKSQueFalha(jwt.PyJWKClient):
    def __init__(self, erro: Exception) -> None:
        super().__init__(JWKS_URL)
        self._erro = erro

    def fetch_data(self) -> dict:
        raise self._erro


@pytest.mark.parametrize(
    "erro",
    [
        json.JSONDecodeError("Expecting value", "<html>", 0),  # corpo que não é JSON
        jwt.PyJWKClientError("The JWKS endpoint did not return a JSON object"),
        jwt.PyJWKSetError("The JWK Set did not contain any keys"),
    ],
)
def test_jwks_invalido_503(clerk, chave, http, monkeypatch, erro):
    monkeypatch.setattr(auth, "cliente_jwks", lambda url: JWKSQueFalha(erro))
    r = http.get("/api/imoveis", headers={"Authorization": bearer(token(chave))})
    assert r.status_code == 503
    assert r.json() == {"detail": "Autenticação indisponível"}
    assert recusado(bearer("isto-nao-e-um-jwt")).status_code == 401


def test_cliente_jwks_envia_user_agent():
    auth.cliente_jwks.cache_clear()
    try:
        assert auth.cliente_jwks(JWKS_URL).headers == {"User-Agent": "reii-api"}
    finally:
        auth.cliente_jwks.cache_clear()


def test_azp_diferente_regista_os_dois_valores(clerk, chave, caplog):
    with caplog.at_level("WARNING", logger="app.auth"):
        recusado(bearer(token(chave, azp="https://site-alheio.teste")))
    texto = " ".join(r.getMessage() for r in caplog.records)
    assert "https://site-alheio.teste" in texto and APP_URL in texto
    assert "user_abc" not in texto
