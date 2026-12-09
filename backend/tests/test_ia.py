"""Agente Explicação (Tarefa 9): sempre com um cliente falso, nunca a rede."""

import json
from types import SimpleNamespace
from uuid import uuid4

import anthropic
import httpx
import pytest
from conftest import UTILIZADOR
from test_api import criar_imovel, dar_creditos, pedir_analise, pressupostos

from app import ia
from app.auth import utilizador_atual
from app.deps import cliente_ia
from app.main import app
from app.schemas import CUSTO_ANALISE, Analise


class ClienteFalso:
    """Imita `anthropic.Anthropic`: regista o pedido e devolve texto ou lança o erro dado."""

    def __init__(
        self,
        texto: str | None = "Explicação de teste.",
        erro: Exception | None = None,
        stop_reason: str = "end_turn",
    ):
        self.texto, self.erro, self.stop_reason, self.pedidos = texto, erro, stop_reason, []
        self.messages = SimpleNamespace(create=self._create)

    def _create(self, **kwargs):
        self.pedidos.append(kwargs)
        if self.erro:
            raise self.erro
        bloco = [] if self.texto is None else [SimpleNamespace(type="text", text=self.texto)]
        return SimpleNamespace(content=bloco, stop_reason=self.stop_reason, stop_details=None)


def _pedido() -> httpx.Request:
    return httpx.Request("POST", "https://api.anthropic.com/v1/messages")


def _analise_gravada(cliente, repo, ia_falsa) -> dict:
    app.dependency_overrides[cliente_ia] = lambda: ia_falsa
    dar_creditos(repo, CUSTO_ANALISE)
    imovel = criar_imovel(cliente)
    r = pedir_analise(cliente, imovel["id"], pressupostos(cliente, imovel["id"]))
    assert r.status_code == 201, r.text
    return r.json()


def _analise_modelo(cliente, repo) -> Analise:
    return repo.listar_analises(UTILIZADOR)[0]


def test_explicar_timeout_devolve_none(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    a = _analise_modelo(cliente, repo)
    falso = ClienteFalso(erro=anthropic.APITimeoutError(request=_pedido()))
    assert ia.explicar(a.resultado, a.pressupostos, a.estimativa, falso) is None
    assert len(falso.pedidos) == 1 and analise["explicacao"] is None


def test_explicar_erro_api_devolve_none(cliente, repo):
    _analise_gravada(cliente, repo, None)
    a = _analise_modelo(cliente, repo)
    resp = httpx.Response(500, request=_pedido())
    for erro in (
        anthropic.InternalServerError("falhou", response=resp, body=None),
        anthropic.APIConnectionError(request=_pedido()),
        RuntimeError("qualquer coisa"),
    ):
        assert ia.explicar(a.resultado, a.pressupostos, a.estimativa, ClienteFalso(erro=erro)) is None
    # resposta sem texto
    assert ia.explicar(a.resultado, a.pressupostos, a.estimativa, ClienteFalso(texto=None)) is None


def test_explicar_sem_cliente_devolve_none(cliente, repo):
    _analise_gravada(cliente, repo, None)
    a = _analise_modelo(cliente, repo)
    assert ia.explicar(a.resultado, a.pressupostos, a.estimativa, None) is None
    assert ia.responder("E o IMI?", a, None) is None


def test_explicar_envia_so_o_resultado_do_motor(cliente, repo):
    analise = _analise_gravada(cliente, repo, ClienteFalso())
    a = _analise_modelo(cliente, repo)
    falso = ClienteFalso("Texto da explicação.")
    assert ia.explicar(a.resultado, a.pressupostos, a.estimativa, falso) == "Texto da explicação."
    (pedido,) = falso.pedidos
    assert pedido["model"] == "claude-sonnet-5-5"
    # Em produção (09/12) a explicação real pedia ~1160 tokens e era cortada a 700 («explicação indisponível»).
    assert pedido["max_tokens"] == 1000
    assert pedido["thinking"] == {"type": "between_tools"}
    assert pedido["output_config"] == {"effort": "low"}
    assert pedido["system"] == ia.PROMPT_SISTEMA
    (mensagem,) = pedido["messages"]
    assert mensagem["role"] == "user"
    corpo = mensagem["content"]
    dados = json.loads(corpo)
    assert dados["resultado"] == a.resultado.model_dump(mode="json")
    assert dados["pressupostos"] == a.pressupostos.model_dump(mode="json")
    assert "zona_id" not in dados["estimativa"]
    assert str(a.resultado.vender.valor_liquido) in corpo
    for proibido in (UTILIZADOR, analise["id"], analise["imovel_id"], str(a.estimativa.zona_id)):
        assert proibido not in corpo


def test_responder_envia_pergunta_e_analise_sem_ids(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    app.dependency_overrides[cliente_ia] = lambda: ClienteFalso("Texto da explicação.")
    assert _pedir_explicacao(cliente, analise["id"]).json() == {"explicacao": "Texto da explicação."}
    a = _analise_modelo(cliente, repo)
    falso = ClienteFalso("Porque a renda é baixa.")
    assert ia.responder("Porque é que o VAL é negativo?", a, falso) == "Porque a renda é baixa."
    (pedido,) = falso.pedidos
    corpo = pedido["messages"][0]["content"]
    assert "Porque é que o VAL é negativo?" in corpo
    assert "Texto da explicação." in corpo  # a explicação já dada vai como contexto
    # No chat, a resposta é curta (pedido do Edu a 09/12: as respostas de ~250 palavras eram longas de mais).
    assert "no máximo 60 palavras" in corpo
    assert str(a.resultado.vender.valor_liquido) in corpo
    for proibido in (UTILIZADOR, analise["id"], analise["imovel_id"], str(a.estimativa.zona_id)):
        assert proibido not in corpo


def test_criar_analise_nao_chama_a_ia(cliente, repo):
    """NF01: o «Calcular» já não espera pela IA; a explicação pede-se à parte."""
    falso = ClienteFalso("Não devia ser chamada.")
    analise = _analise_gravada(cliente, repo, falso)
    assert falso.pedidos == []
    assert analise["explicacao"] is None
    assert analise["resultado"]["vender"]["valor_liquido"] > 0
    assert repo.saldo(UTILIZADOR) == 0
    assert len(repo.listar_analises(UTILIZADOR)) == 1


def test_analise_sem_chave_nao_chama_a_ia(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)  # cliente_ia() devolve None sem ANTHROPIC_API_KEY
    assert analise["explicacao"] is None


def _pedir_explicacao(cliente, analise_id: str):
    return cliente.post(f"/api/analises/{analise_id}/explicacao")


def test_explicacao_gera_guarda_e_nao_repete(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    falso = ClienteFalso("Vender rende X.")
    app.dependency_overrides[cliente_ia] = lambda: falso
    r = _pedir_explicacao(cliente, analise["id"])
    assert r.status_code == 200
    assert r.json() == {"explicacao": "Vender rende X."}
    assert cliente.get(f"/api/analises/{analise['id']}").json()["explicacao"] == "Vender rende X."
    r2 = _pedir_explicacao(cliente, analise["id"])
    assert r2.json() == {"explicacao": "Vender rende X."}
    assert len(falso.pedidos) == 1  # a 2.ª chamada não chama a IA


def test_explicacao_com_ia_em_baixo_devolve_none_e_deixa_tentar_de_novo(cliente, repo):
    """NF10: com a IA em baixo não se grava nada e o pedido pode repetir-se."""
    analise = _analise_gravada(cliente, repo, None)
    em_baixo = ClienteFalso(erro=anthropic.APITimeoutError(request=_pedido()))
    app.dependency_overrides[cliente_ia] = lambda: em_baixo
    r = _pedir_explicacao(cliente, analise["id"])
    assert r.status_code == 200
    assert r.json() == {"explicacao": None}
    assert cliente.get(f"/api/analises/{analise['id']}").json()["explicacao"] is None
    ok = ClienteFalso("Agora já deu.")
    app.dependency_overrides[cliente_ia] = lambda: ok
    assert _pedir_explicacao(cliente, analise["id"]).json() == {"explicacao": "Agora já deu."}
    assert len(ok.pedidos) == 1


def test_explicacao_nao_debita_creditos(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    dar_creditos(repo, 5)
    app.dependency_overrides[cliente_ia] = lambda: ClienteFalso("Texto.")
    _pedir_explicacao(cliente, analise["id"])
    assert repo.saldo(UTILIZADOR) == 5


def test_explicacao_de_analise_alheia_404(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    falso = ClienteFalso("Não devia chamar.")
    app.dependency_overrides[cliente_ia] = lambda: falso
    app.dependency_overrides[utilizador_atual] = lambda: "outro_utilizador"
    r = _pedir_explicacao(cliente, analise["id"])
    assert r.status_code == 404
    assert r.json() == {"detail": "Análise não encontrada"}
    assert falso.pedidos == []
    assert _pedir_explicacao(cliente, str(uuid4())).status_code == 404


def test_explicacao_conta_para_o_teto_diario_e_a_ja_guardada_nao(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    falso = ClienteFalso(None)  # sem texto: nunca guarda, cada pedido chama a IA
    app.dependency_overrides[cliente_ia] = lambda: falso
    url = f"/api/analises/{analise['id']}/explicacao"
    for _ in range(20):
        assert cliente.post(url).status_code == 200
    r = cliente.post(url)
    assert r.status_code == 429
    assert r.json() == {"detail": "Limite de pedidos à IA de hoje atingido. Tente amanhã."}
    assert len(falso.pedidos) == 20


def test_pergunta_responde_e_nao_debita(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    app.dependency_overrides[cliente_ia] = lambda: ClienteFalso("Resposta.")
    r = cliente.post(f"/api/analises/{analise['id']}/perguntas", json={"pergunta": "  E o IMI? "})
    assert r.status_code == 200
    assert r.json() == {"resposta": "Resposta."}
    assert repo.saldo(UTILIZADOR) == 0


def test_pergunta_com_ia_em_baixo_devolve_resposta_none(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    app.dependency_overrides[cliente_ia] = lambda: ClienteFalso(erro=RuntimeError("em baixo"))
    r = cliente.post(f"/api/analises/{analise['id']}/perguntas", json={"pergunta": "E o IMI?"})
    assert r.status_code == 200
    assert r.json() == {"resposta": None}


@pytest.mark.parametrize("pergunta", ["", "   ", "x" * 501])
def test_pergunta_invalida_422(cliente, repo, pergunta):
    analise = _analise_gravada(cliente, repo, None)
    r = cliente.post(f"/api/analises/{analise['id']}/perguntas", json={"pergunta": pergunta})
    assert r.status_code == 422


def test_pergunta_vazia_422(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    assert cliente.post(f"/api/analises/{analise['id']}/perguntas", json={"pergunta": ""}).status_code == 422


def test_pergunta_mais_de_500_422(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    r = cliente.post(f"/api/analises/{analise['id']}/perguntas", json={"pergunta": "x" * 501})
    assert r.status_code == 422
    ok = cliente.post(f"/api/analises/{analise['id']}/perguntas", json={"pergunta": "x" * 500})
    assert ok.status_code == 200


def test_pergunta_de_outro_utilizador_404(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    falso = ClienteFalso("Não devia chamar.")
    app.dependency_overrides[cliente_ia] = lambda: falso
    app.dependency_overrides[utilizador_atual] = lambda: "outro_utilizador"
    r = cliente.post(f"/api/analises/{analise['id']}/perguntas", json={"pergunta": "E o IMI?"})
    assert r.status_code == 404
    assert r.json() == {"detail": "Análise não encontrada"}
    assert falso.pedidos == []


def test_cliente_ia_sem_chave_e_none_e_com_chave_tem_timeout_15(monkeypatch):
    from app import deps

    monkeypatch.setattr(deps, "get_settings", lambda: SimpleNamespace(anthropic_api_key=None))
    assert deps.cliente_ia() is None
    chave_falsa = "chave-falsa-" + "x" * 8
    monkeypatch.setattr(deps, "get_settings", lambda: SimpleNamespace(anthropic_api_key=chave_falsa))
    c = deps.cliente_ia()
    assert c.timeout == 15.0 and c.max_retries == 0


@pytest.mark.parametrize("motivo", ["refusal", "max_tokens"])
def test_recusa_ou_corte_com_texto_devolve_none(cliente, repo, motivo):
    _analise_gravada(cliente, repo, None)
    a = _analise_modelo(cliente, repo)
    falso = ClienteFalso("Texto parcial.", stop_reason=motivo)
    assert ia.explicar(a.resultado, a.pressupostos, a.estimativa, falso) is None
    assert ia.responder("E o IMI?", a, falso) is None
    assert len(falso.pedidos) == 2


def test_erro_de_estado_regista_codigo_e_mensagem_sem_dados_do_utilizador(cliente, repo, caplog):
    _analise_gravada(cliente, repo, None)
    a = _analise_modelo(cliente, repo)
    resp = httpx.Response(529, request=_pedido())
    erro = anthropic.APIStatusError("sobrecarregado", response=resp, body=None)
    with caplog.at_level("WARNING", logger="app.ia"):
        assert ia.explicar(a.resultado, a.pressupostos, a.estimativa, ClienteFalso(erro=erro)) is None
    [registo] = [r for r in caplog.records if r.levelname == "WARNING"]
    texto = registo.getMessage()
    assert "529" in texto and "sobrecarregado" in texto
    assert UTILIZADOR not in texto


def test_outros_erros_regista_so_o_tipo(cliente, repo, caplog):
    _analise_gravada(cliente, repo, None)
    a = _analise_modelo(cliente, repo)
    with caplog.at_level("WARNING", logger="app.ia"):
        ia.explicar(a.resultado, a.pressupostos, a.estimativa, ClienteFalso(erro=RuntimeError("segredo")))
    [registo] = [r for r in caplog.records if r.levelname == "WARNING"]
    assert "RuntimeError" in registo.getMessage() and "segredo" not in registo.getMessage()


def test_cada_resposta_regista_stop_reason_e_tokens(cliente, repo, caplog):
    _analise_gravada(cliente, repo, None)
    a = _analise_modelo(cliente, repo)
    falso = ClienteFalso()
    with caplog.at_level("INFO", logger="app.ia"):
        ia.explicar(a.resultado, a.pressupostos, a.estimativa, falso)  # sem `usage`: não rebenta
        original = falso._create

        def com_uso(**kw):
            r = original(**kw)
            r.usage = SimpleNamespace(output_tokens=123)
            return r

        falso.messages = SimpleNamespace(create=com_uso)
        ia.explicar(a.resultado, a.pressupostos, a.estimativa, falso)
    infos = [r.getMessage() for r in caplog.records if r.levelname == "INFO"]
    assert len(infos) == 2
    assert all("end_turn" in m for m in infos)
    assert "123" in infos[1]


def test_pergunta_21_do_dia_da_429_sem_chamar_a_ia(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    falso = ClienteFalso("Resposta.")
    app.dependency_overrides[cliente_ia] = lambda: falso
    url = f"/api/analises/{analise['id']}/perguntas"
    for _ in range(20):
        assert cliente.post(url, json={"pergunta": "E o IMI?"}).status_code == 200
    r = cliente.post(url, json={"pergunta": "E o IMI?"})
    assert r.status_code == 429
    assert r.json() == {"detail": "Limite de perguntas de hoje atingido. Tente amanhã."}
    assert len(falso.pedidos) == 20


def test_limite_de_perguntas_e_por_utilizador(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    repo.criar_analise("outro_utilizador", _analise_modelo(cliente, repo))
    app.dependency_overrides[cliente_ia] = lambda: ClienteFalso("Resposta.")
    url = f"/api/analises/{analise['id']}/perguntas"
    for _ in range(21):
        cliente.post(url, json={"pergunta": "E o IMI?"})
    app.dependency_overrides[utilizador_atual] = lambda: "outro_utilizador"
    assert cliente.post(url, json={"pergunta": "E o IMI?"}).status_code == 200


def test_limite_so_conta_depois_do_404(cliente, repo):
    for _ in range(25):
        assert cliente.post(f"/api/analises/{uuid4()}/perguntas", json={"pergunta": "x"}).status_code == 404


def test_explicacao_ja_guardada_responde_com_o_teto_cheio_sem_chamar_a_ia(cliente, repo):
    analise = _analise_gravada(cliente, repo, None)
    url = f"/api/analises/{analise['id']}/explicacao"
    app.dependency_overrides[cliente_ia] = lambda: ClienteFalso("Texto guardado.")
    assert cliente.post(url).json() == {"explicacao": "Texto guardado."}
    # enche o teto do dia (20): a geração acima já contou 1
    app.dependency_overrides[cliente_ia] = lambda: ClienteFalso("Resposta.")
    for _ in range(19):
        assert cliente.post(f"/api/analises/{analise['id']}/perguntas", json={"pergunta": "E o IMI?"}).status_code == 200
    assert cliente.post(f"/api/analises/{analise['id']}/perguntas", json={"pergunta": "E o IMI?"}).status_code == 429
    falso = ClienteFalso("Não devia chamar.")
    app.dependency_overrides[cliente_ia] = lambda: falso
    r = cliente.post(url)
    assert r.status_code == 200
    assert r.json() == {"explicacao": "Texto guardado."}
    assert falso.pedidos == []


def test_prompt_pede_texto_simples_sem_markdown():
    assert "Responde em texto simples, sem Markdown." in ia.PROMPT_SISTEMA


def test_prompt_limita_a_explicacao_a_150_palavras():
    """Sem limite, a explicação de uma análise real tinha ~510 palavras: longa para ler e acima do max_tokens."""
    assert "No máximo 150 palavras" in ia.PROMPT_SISTEMA
