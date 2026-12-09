"""Agente Explicação (RF10, NF02, NF10): explica em linguagem simples os números do motor.

Nunca calcula nem recomenda. Qualquer falha (erro, timeout, resposta sem texto, sem chave)
devolve `None` (também uma recusa ou um corte por `max_tokens`): a análise segue com os números e `explicacao = None`. Ao fornecedor vai só o
que o motor produziu: nunca o utilizador, nem ids de imóvel, de análise ou de zona (R25).
"""

import json
import logging

import anthropic

from app.schemas import Analise, Estimativa, Pressupostos, Resultado

log = logging.getLogger(__name__)

MODELO = "claude-sonnet-5-5"
MAX_TOKENS = 1000  # ~2,5× os ~400 tokens de uma explicação de 150 palavras; cabe nos 15 s (a 700 era cortada, 09/12)
# No chat a resposta é curta: vai direta ao que se perguntou, sem repetir a explicação (pedido do Edu, 09/12).
INSTRUCAO_RESPOSTA = (
    "Responde só ao que foi perguntado, em no máximo 60 palavras (2 a 4 frases curtas), sem repetir a explicação "
    "já dada; depois, numa linha à parte, o aviso final."
)

PROMPT_SISTEMA = (
    "És o agente Explicação do REII. Explicas, em português de Portugal e em linguagem simples, "
    "os resultados que o motor de cálculo te dá. Não calculas números novos, não arredondas de "
    "outra forma e não recomendas vender nem arrendar: a decisão é do proprietário. Citas os "
    "pressupostos e as fontes que vêm nos dados. Se faltar um dado (IMI, mais-valias, IRS), dizes "
    "que não foi incluído e porquê. Responde em texto simples, sem Markdown. No máximo 150 palavras, "
    "em parágrafos curtos: o essencial primeiro. Terminas com: "
    '"Informativo; não é aconselhamento financeiro, jurídico ou fiscal."'
)


def _dados(
    resultado: Resultado, pressupostos: Pressupostos, estimativa: Estimativa, explicacao: str | None = None
) -> dict:
    est = estimativa.model_dump(mode="json")
    est.pop("zona_id", None)
    dados = {
        "resultado": resultado.model_dump(mode="json"),
        "pressupostos": pressupostos.model_dump(mode="json"),
        "estimativa": est,
    }
    if explicacao:
        dados["explicacao_ja_dada"] = explicacao
    return dados


def _texto(resposta) -> str | None:
    motivo = getattr(resposta, "stop_reason", None)
    if motivo == "refusal":
        categoria = getattr(getattr(resposta, "stop_details", None), "category", None)
        log.warning("Explicação recusada (categoria: %s)", categoria)
        return None
    if motivo == "max_tokens":
        log.warning("Explicação cortada (max_tokens)")
        return None
    partes = [b.text for b in resposta.content if getattr(b, "type", None) == "text" and b.text]
    texto = "".join(partes).strip()
    return texto or None


def _pedir(cliente, conteudo: str) -> str | None:
    resposta = cliente.messages.create(
        model=MODELO,
        max_tokens=MAX_TOKENS,
        thinking={"type": "between_tools"},
        output_config={"effort": "low"},
        system=PROMPT_SISTEMA,
        messages=[{"role": "user", "content": conteudo}],
    )
    tokens = getattr(getattr(resposta, "usage", None), "output_tokens", None)
    log.info("Resposta da IA: stop_reason=%s, output_tokens=%s", getattr(resposta, "stop_reason", None), tokens)
    return _texto(resposta)


def _regista_erro(texto: str, erro: Exception) -> None:
    """Só o tipo; num erro de estado do fornecedor, também o código e a mensagem (nunca dados do utilizador)."""
    if isinstance(erro, anthropic.APIStatusError):
        log.warning("%s: %s (%s %s)", texto, type(erro).__name__, erro.status_code, erro.message)
    else:
        log.warning("%s: %s", texto, type(erro).__name__)


def explicar(
    resultado: Resultado, pressupostos: Pressupostos, estimativa: Estimativa, cliente=None
) -> str | None:
    """A explicação dos números do motor, ou `None` se não houver cliente ou a IA falhar."""
    if cliente is None:
        return None
    try:
        return _pedir(cliente, json.dumps(_dados(resultado, pressupostos, estimativa), ensure_ascii=False))
    except Exception as erro:  # noqa: BLE001  # nunca pode falhar a análise: regista só o tipo, não o conteúdo
        _regista_erro("Explicação indisponível", erro)
        return None


def responder(pergunta: str, analise: Analise, cliente=None) -> str | None:
    """A resposta a uma pergunta do proprietário sobre a análise, ou `None`."""
    if cliente is None:
        return None
    try:
        dados = _dados(analise.resultado, analise.pressupostos, analise.estimativa, analise.explicacao)
        conteudo = (
            "Dados da análise (JSON):\n"
            + json.dumps(dados, ensure_ascii=False)
            + "\n\nPergunta do proprietário:\n"
            + pergunta
            + "\n\n"
            + INSTRUCAO_RESPOSTA
        )
        return _pedir(cliente, conteudo)
    except Exception as erro:  # noqa: BLE001  (NF10: a IA nunca deita abaixo o pedido)
        _regista_erro("Resposta indisponível", erro)
        return None
