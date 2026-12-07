"""INE: valor mediano das vendas (0012234, trimestral) e das rendas (0012600, anual) por freguesia."""

import re
from dataclasses import dataclass
from datetime import date

URL_INE = "https://www.ine.pt/ine/json_indicador/pindica.jsp"
URL_INE_XURL = "https://www.ine.pt/xurl/indx/{codigo}/PT"

INDICADOR_VENDA = "venda_mediana_eur_m2"
INDICADOR_RENDA = "renda_mediana_eur_m2"
CODIGO_INE = {INDICADOR_VENDA: "0012234", INDICADOR_RENDA: "0012600"}

PREFIXO_LISBOA = "1A01106"  # freguesias de Lisboa: geocod de 9 caracteres com este prefixo
PRIMEIRO_ANO_VENDA = 2019  # a série começa no 4.º T 2019; antes o INE responde `Sucesso.Falso`
ANOS_RENDA = range(2020, 2025)  # a renda (0012600) só tem dados até 2024


@dataclass(frozen=True)
class LinhaINE:
    geocod: str
    freguesia: str
    periodo: str  # ordenável: "2026T2" ou "2024"
    valor: float


def url_xurl(codigo: str) -> str:
    return URL_INE_XURL.format(codigo=codigo)


def url_pedido(codigo: str, dim1: str) -> str:
    return f"{URL_INE}?op=2&varcd={codigo}&Dim1={dim1}&lang=PT"


def dim1_venda(ano: int, trimestre: int) -> str:
    return f"S5A{ano}{trimestre}"  # confirmado com pedidos reais


def dim1_renda(ano: int) -> str:
    return f"S7A{ano}"  # confirmado com pedidos reais


def periodos_venda(hoje: date) -> list[str]:
    """`Dim1` de todos os trimestres desde `PRIMEIRO_ANO_VENDA` até ao trimestre de `hoje`
    (a valorização a 5 anos precisa do ponto de há 5 anos). O INE responde com erro aos
    que não existem (antes de 2019T4 ou ainda por publicar); `ler_ine` devolve [] nesses casos."""
    fim = hoje.year * 4 + (hoje.month - 1) // 3
    return [dim1_venda(n // 4, n % 4 + 1) for n in range(PRIMEIRO_ANO_VENDA * 4, fim + 1)]


def periodos_renda() -> list[str]:
    return [dim1_renda(ano) for ano in ANOS_RENDA]


_TRIMESTRE = re.compile(r"^(\d)\s*\.?\s*[ºo°]\.?\s*Trimestre de (\d{4})$", re.IGNORECASE)


def periodo_ordenavel(texto: str) -> str:
    """«2.º Trimestre de 2026» → «2026T2»; «2024» → «2024»."""
    texto = texto.strip()
    if re.fullmatch(r"\d{4}", texto):
        return texto
    m = _TRIMESTRE.match(texto)
    if not m:
        raise ValueError(f"Período do INE desconhecido: {texto!r}")
    return f"{m.group(2)}T{m.group(1)}"


def _valor(linha: dict) -> float | None:
    try:
        return float(str(linha["valor"]).replace(",", "."))
    except (KeyError, ValueError):
        return None  # sigilo («x»), dado nulo ou vazio


def ler_ine(resposta: list[dict], indicador: str) -> list[LinhaINE]:
    """Linhas numéricas das freguesias de Lisboa. Na venda só a categoria «Total»."""
    linhas: list[LinhaINE] = []
    for bloco in resposta:
        for periodo, registos in bloco.get("Dados", {}).items():
            for r in registos:
                geocod = r.get("geocod", "")
                if len(geocod) != 9 or not geocod.startswith(PREFIXO_LISBOA):
                    continue
                if indicador == INDICADOR_VENDA and r.get("dim_3_t") != "Total":
                    continue
                valor = _valor(r)
                if valor is None:
                    continue
                linhas.append(LinhaINE(geocod, r.get("geodsg", ""), periodo_ordenavel(periodo), valor))
    return linhas
