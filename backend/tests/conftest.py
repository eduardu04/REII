from uuid import UUID

import httpx
import pytest

from app.fontes.ine import INDICADOR_RENDA, INDICADOR_VENDA
from app.repo import MemoryRepo
from app.schemas import Ponto

ZONA_A = UUID("00000000-0000-0000-0000-00000000000a")
ZONA_B = UUID("00000000-0000-0000-0000-00000000000b")
ZONA_C = UUID("00000000-0000-0000-0000-00000000000c")  # sem dados do INE (para o 409)

UTILIZADOR = "user_teste"


def pytest_configure(config: pytest.Config) -> None:
    # O TestClient da starlette 0.46 (fixada pelo FastAPI 0.115) usa um nome que o anyio 4.x deu
    # como obsoleto: o aviso não é do nosso código e não muda nada nos testes.
    config.addinivalue_line(
        "filterwarnings",
        "ignore:The anyio.abc.BlockingPortal alias is deprecated:DeprecationWarning",
    )


def _serie_trimestral(inicio: float, crescimento: float) -> list[Ponto]:
    """21 trimestres, de 2021T2 a 2026T2: a valorização a 5 anos precisa do trimestre de há 5 anos."""
    pontos = []
    for i in range(21):
        n = 2021 * 4 + 1 + i  # 2021T2
        pontos.append(Ponto(periodo=f"{n // 4}T{n % 4 + 1}", valor=round(inicio * (1 + crescimento) ** i, 2)))
    return pontos


def _serie_anual(valores: tuple[float, ...]) -> list[Ponto]:
    return [Ponto(periodo=str(2020 + i), valor=v) for i, v in enumerate(valores)]


# Valores da ordem dos do INE para Lisboa (venda em €/m², trimestral; renda em €/m² por mês, anual)
VENDA_A = _serie_trimestral(3270.0, 0.015)
RENDA_A = _serie_anual((11.8, 12.4, 13.1, 14.0, 14.89))
VENDA_B = _serie_trimestral(4000.0, 0.012)
RENDA_B = _serie_anual((13.5, 14.2, 15.0, 16.1, 17.2))


def _zona(id: UUID, letra: str, codigo_ine: str) -> dict:
    """Com as colunas da tabela `zonas` (R10)."""
    return {
        "id": id,
        "nome": f"Zona de teste {letra}",
        "concelho": "Lisboa",
        "codigo_ine": codigo_ine,
        "piloto": True,
    }


@pytest.fixture(autouse=True)
def _sem_limites_de_perguntas():
    """O teto diário de perguntas é estado do processo: cada teste começa a zeros."""
    from app.routers.analises import reiniciar_limites

    reiniciar_limites()
    yield
    reiniciar_limites()


@pytest.fixture
def repo() -> MemoryRepo:
    return MemoryRepo(
        zonas=[
            _zona(ZONA_A, "A", "1A0110601"),
            _zona(ZONA_B, "B", "1A0110602"),
            _zona(ZONA_C, "C", "1A0110603"),
        ],
        indicadores={
            ZONA_A: {INDICADOR_VENDA: VENDA_A, INDICADOR_RENDA: RENDA_A},
            ZONA_B: {INDICADOR_VENDA: VENDA_B, INDICADOR_RENDA: RENDA_B},
        },
    )


def bpstat_em_baixo(url: str, **_kwargs) -> httpx.Response:
    raise httpx.ConnectError("BPstat indisponível (os testes não usam a rede)")


class IaQueFalha:
    """Cliente da IA que lança sempre: nenhum teste chega à rede, mesmo com um `.env` com chave."""

    def __init__(self):
        self.messages = self

    def create(self, **_kwargs):
        raise RuntimeError("os testes não usam a rede da IA")


@pytest.fixture
def cliente(repo: MemoryRepo):
    """A API com sessão de `UTILIZADOR`, o `repo` da fixture e a BPstat em baixo (sem rede)."""
    from fastapi.testclient import TestClient

    from app.auth import utilizador_atual
    from app.deps import cliente_ia, get_repo, obter_bpstat
    from app.main import app

    app.dependency_overrides[utilizador_atual] = lambda: UTILIZADOR
    app.dependency_overrides[get_repo] = lambda: repo
    app.dependency_overrides[obter_bpstat] = lambda: bpstat_em_baixo
    app.dependency_overrides[cliente_ia] = lambda: IaQueFalha()
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()
