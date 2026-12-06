from uuid import UUID

import pytest

from app.repo import MemoryRepo

ZONA_A = UUID("00000000-0000-0000-0000-00000000000a")
ZONA_B = UUID("00000000-0000-0000-0000-00000000000b")


@pytest.fixture
def repo() -> MemoryRepo:
    return MemoryRepo(
        zonas=[
            {"id": ZONA_A, "nome": "Zona de teste A", "geocod": "1A0110601"},
            {"id": ZONA_B, "nome": "Zona de teste B", "geocod": "1A0110602"},
        ]
    )
