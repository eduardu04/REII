"""Grava os parâmetros fiscais de 2026 (REII-34) na tabela parametros_fiscais.

Uso, a partir de `backend/`, com as variáveis do Supabase no ambiente:
    python -m scripts.parametros_2026
"""

from app.fiscal import PARAMETROS_2026
from app.repo import Repo

ANO = 2026


def importar(repo: Repo) -> dict[str, float]:
    for nome, p in PARAMETROS_2026.items():
        repo.guardar_parametro(ANO, nome, p.valor, p.unidade, p.fonte_url)
    return {nome: p.valor for nome, p in PARAMETROS_2026.items()}


def main() -> None:
    from app.deps import get_repo

    gravados = importar(get_repo())
    print(f"Parâmetros fiscais de {ANO} gravados: {', '.join(gravados)}.")


if __name__ == "__main__":
    main()
