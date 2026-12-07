"""Importa os valores do INE (venda 0012234 e renda 0012600) das 24 freguesias de Lisboa.

Uso, a partir de `backend/`, com as variáveis do Supabase no ambiente:
    python -m scripts.importar_ine
"""

import time
from datetime import date

import httpx

from app.fontes.ine import (
    CODIGO_INE,
    INDICADOR_RENDA,
    INDICADOR_VENDA,
    LinhaINE,
    ler_ine,
    periodos_renda,
    periodos_venda,
    url_pedido,
    url_xurl,
)
from app.repo import Repo
from app.schemas import Ponto

CONCELHO = "Lisboa"
TENTATIVAS_429 = 4
ESPERA_429_S = 15.0


def _descarregar(url: str, obter, esperar) -> list[dict]:
    for tentativa in range(TENTATIVAS_429):
        r = obter(url, timeout=60)
        if r.status_code == 429:  # o INE limita os pedidos: esperar e repetir
            esperar(ESPERA_429_S * (tentativa + 1))
            continue
        r.raise_for_status()
        return r.json()
    raise RuntimeError("O INE continua a responder «demasiados pedidos» (429). Tenta daqui a uns minutos.")


def importar(
    repo: Repo,
    obter=httpx.get,
    *,
    pausa: float = 1.5,
    esperar=time.sleep,
    hoje: date | None = None,
) -> dict:
    """Grava as zonas e os indicadores no `repo`. Devolve um resumo."""
    pedidos = [(INDICADOR_VENDA, d) for d in periodos_venda(hoje or date.today())] + [
        (INDICADOR_RENDA, d) for d in periodos_renda()
    ]
    linhas: dict[str, list[LinhaINE]] = {INDICADOR_VENDA: [], INDICADOR_RENDA: []}
    for i, (indicador, dim1) in enumerate(pedidos):
        if i and pausa:
            esperar(pausa)
        resposta = _descarregar(url_pedido(CODIGO_INE[indicador], dim1), obter, esperar)
        linhas[indicador].extend(ler_ine(resposta, indicador))

    nomes = {l.geocod: l.freguesia for ls in linhas.values() for l in ls}
    zonas = {
        geocod: repo.guardar_zona(geocod, nome, CONCELHO, True) for geocod, nome in sorted(nomes.items())
    }
    pontos_gravados = 0
    for indicador, ls in linhas.items():
        por_zona: dict[str, dict[str, Ponto]] = {}
        for l in ls:  # um valor por período (o upsert em bloco rejeita repetidos)
            por_zona.setdefault(l.geocod, {})[l.periodo] = Ponto(periodo=l.periodo, valor=l.valor)
        for geocod, por_periodo in por_zona.items():
            pontos = sorted(por_periodo.values(), key=lambda p: p.periodo)
            repo.guardar_indicadores(zonas[geocod], indicador, pontos, url_xurl(CODIGO_INE[indicador]))
            pontos_gravados += len(pontos)
    return {"zonas": len(zonas), "pontos": pontos_gravados, "pedidos": len(pedidos)}


FREGUESIAS_LISBOA = 24  # desde a reorganização administrativa de 2013


def aviso_freguesias(n: int) -> str | None:
    """Um aviso (não um erro) se o INE não devolveu as 24 freguesias de Lisboa."""
    if n == FREGUESIAS_LISBOA:
        return None
    return (
        f"AVISO: foram importadas {n} freguesias e Lisboa tem {FREGUESIAS_LISBOA}. "
        "Verifica a resposta do INE antes de confiar nas estimativas."
    )


def main() -> None:
    from app.deps import get_repo

    resumo = importar(get_repo())
    print(f"INE: {resumo['zonas']} freguesias, {resumo['pontos']} valores ({resumo['pedidos']} pedidos).")
    if aviso := aviso_freguesias(resumo["zonas"]):
        print(aviso)


if __name__ == "__main__":
    main()
