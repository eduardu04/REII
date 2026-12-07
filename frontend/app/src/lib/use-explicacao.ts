"use client";

import { useEffect, useRef, useState } from "react";
import { ErroApi } from "./api";
import type { Analise, RespostaExplicacao } from "./tipos";
import { useApi } from "./use-api";

type Chamar = ReturnType<typeof useApi>;

// Um só pedido de explicação por análise de cada vez: o backend chamava a IA duas vezes em pedidos
// concorrentes (StrictMode, ④ e ⑥ a abrir juntos). Quem pede a seguir reaproveita o mesmo pedido.
const emCurso = new Map<string, Promise<RespostaExplicacao>>();

function pedirExplicacao(chamar: Chamar, id: string): Promise<RespostaExplicacao> {
  let pedido = emCurso.get(id);
  if (!pedido) {
    pedido = chamar<RespostaExplicacao>(`/api/analises/${id}/explicacao`, { metodo: "POST", repetir: true }).finally(() => emCurso.delete(id));
    emCurso.set(id, pedido);
  }
  return pedido;
}

interface Resposta {
  id: string;
  tentativa: number;
  texto: string | null;
  /** Mensagem da API (ex.: o 429), quando a falha não é «a IA não respondeu». */
  erro: string | null;
}

/**
 * A explicação da análise. Se já está guardada, usa-a; se não, pede-a uma vez (`POST /explicacao`) depois de a análise
 * estar no ecrã. `texto = null` com `aCarregar = false` é «Explicação indisponível.» (IA em baixo); `erro` é o 429.
 */
export function useExplicacao(analise: Analise | null) {
  const chamar = useApi();
  // `chamar` pode mudar de identidade (o `getToken` do Clerk): fora das dependências, para não repetir o POST (m15)
  const chamarRef = useRef(chamar);
  useEffect(() => {
    chamarRef.current = chamar;
  }, [chamar]);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const id = analise?.id ?? null;
  const guardada = analise?.explicacao ?? null;

  useEffect(() => {
    if (id === null || guardada !== null) return;
    let cancelado = false;
    pedirExplicacao(chamarRef.current, id)
      .then((r) => {
        if (!cancelado) setResposta({ id, tentativa, texto: r.explicacao, erro: null });
      })
      .catch((e: unknown) => {
        if (cancelado) return;
        const mensagem = e instanceof ErroApi ? e.message : "Não foi possível obter a explicação.";
        setResposta({ id, tentativa, texto: null, erro: mensagem });
      });
    return () => {
      cancelado = true;
    };
  }, [id, guardada, tentativa]);

  const atual = resposta && resposta.id === id && resposta.tentativa === tentativa ? resposta : null;
  const texto = guardada ?? atual?.texto ?? null;
  return {
    texto,
    erro: texto ? null : (atual?.erro ?? null),
    aCarregar: id !== null && guardada === null && atual === null,
    tentarDeNovo: () => setTentativa((t) => t + 1),
  };
}
