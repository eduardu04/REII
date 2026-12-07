"""BPstat: taxa de juro média de novas operações de crédito à habitação própria permanente, taxa mista."""

import httpx

from app.repo import Repo
from app.schemas import Ponto

SERIE_BPSTAT = "12904069"
URL_BPSTAT = (
    "https://bpstat.bportugal.pt/data/v1/domains/186/datasets/"
    "a4ba0b28e9b7c20d9a971bb61bd96c49/?lang=PT&series_ids=12904069"
)
TIMEOUT_S = 3  # cabe no NF01


def ler_bpstat(resposta: dict) -> Ponto | None:
    """Última observação não nula, com `periodo = "AAAA-MM"` e o valor em % (3,2 → 3.2)."""
    try:
        valores = resposta["value"]
        datas = resposta["dimension"]["reference_date"]["category"]["index"]
        for data, valor in zip(reversed(datas), reversed(valores)):
            if valor is not None:
                return Ponto(periodo=str(data)[:7], valor=float(valor))
    except (KeyError, TypeError, ValueError):
        pass
    return None


def taxa_atual(repo: Repo, obter=httpx.get) -> tuple[Ponto | None, bool]:
    """A taxa atual e se veio da cópia guardada (RF09, NF09)."""
    try:
        r = obter(URL_BPSTAT, timeout=TIMEOUT_S)
        r.raise_for_status()
        ponto = ler_bpstat(r.json())
    except (httpx.HTTPError, ValueError):
        ponto = None
    if ponto is not None:
        repo.guardar_taxa(ponto)
        return ponto, False
    guardada = repo.ultima_taxa()
    return (guardada, True) if guardada is not None else (None, False)
