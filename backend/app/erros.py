"""Erros de validação (422, NF08) com as mensagens em português de Portugal.

A forma é a do FastAPI (`{"detail": [{"type", "loc", "msg"}]}`); só o texto de `msg` muda.
"""

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

VALOR_INVALIDO = "Valor inválido"
DATA_INVALIDA = "Data inválida: use AAAA-MM-DD"
NUMERO = "Tem de ser um número"
NUMERO_INTEIRO = "Tem de ser um número inteiro"
IDENTIFICADOR = "Identificador inválido"
ENDERECO = "Endereço (URL) inválido"
FORMATO = "Formato inválido"

MENSAGENS: dict[str, str] = {
    "missing": "Campo obrigatório",
    "greater_than": "Tem de ser maior do que {gt}",
    "greater_than_equal": "Tem de ser maior ou igual a {ge}",
    "less_than": "Tem de ser menor do que {lt}",
    "less_than_equal": "Tem de ser menor ou igual a {le}",
    "literal_error": "Valor não permitido",
    "enum": "Valor não permitido",
    "uuid_parsing": IDENTIFICADOR,
    "uuid_type": IDENTIFICADOR,
    "date_parsing": DATA_INVALIDA,
    "date_type": DATA_INVALIDA,
    "date_from_datetime_parsing": DATA_INVALIDA,
    "date_from_datetime_inexact": DATA_INVALIDA,
    "float_parsing": NUMERO,
    "float_type": NUMERO,
    "finite_number": NUMERO,
    "int_parsing": NUMERO_INTEIRO,
    "int_type": NUMERO_INTEIRO,
    "int_from_float": NUMERO_INTEIRO,
    "string_type": "Tem de ser texto",
    "bool_parsing": "Tem de ser verdadeiro ou falso",
    "url_parsing": ENDERECO,
    "url_scheme": ENDERECO,
    "url_type": ENDERECO,
    "json_invalid": "JSON inválido",
    "model_attributes_type": FORMATO,
    "model_type": FORMATO,
    "dict_type": FORMATO,
    "list_type": FORMATO,
}


def _numero(valor: object) -> object:
    """10.0 → «10»; 0.5 → «0,5»; o resto fica como está."""
    if isinstance(valor, float) and valor.is_integer():
        valor = int(valor)
    if isinstance(valor, (int, float)) and not isinstance(valor, bool):
        return str(valor).replace(".", ",")
    return valor


def mensagem(erro: dict) -> str:
    """O texto em português de um erro do Pydantic."""
    ctx = erro.get("ctx") or {}
    if erro.get("type") == "value_error" and "error" in ctx:
        return str(ctx["error"])  # as validações dos schemas já escrevem em português
    modelo = MENSAGENS.get(erro.get("type", ""))
    if modelo is None:
        return VALOR_INVALIDO
    try:
        return modelo.format(**{k: _numero(v) for k, v in ctx.items()})
    except (KeyError, IndexError):
        return VALOR_INVALIDO


async def erro_de_validacao(_pedido: Request, exc: RequestValidationError) -> JSONResponse:
    detalhe = [{"type": e["type"], "loc": list(e["loc"]), "msg": mensagem(e)} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": detalhe})
