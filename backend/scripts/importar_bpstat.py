"""Importa a última taxa de juro da BPstat (série 12904069).

Uso, a partir de `backend/`, com as variáveis do Supabase no ambiente:
    python -m scripts.importar_bpstat
"""

import httpx

from app.fontes.bpstat import taxa_atual
from app.repo import Repo


def importar(repo: Repo, obter=httpx.get) -> dict:
    taxa, da_copia = taxa_atual(repo, obter)
    if taxa is None or da_copia:
        raise RuntimeError("A BPstat não respondeu com uma taxa válida; nada foi gravado.")
    return {"taxa": taxa}


def main() -> None:
    from app.deps import get_repo

    resumo = importar(get_repo())
    taxa = resumo["taxa"]
    print(f"BPstat: taxa de {taxa.valor} % ({taxa.periodo}) gravada.")


if __name__ == "__main__":
    main()
