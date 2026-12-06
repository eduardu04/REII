"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, type OpcoesApi } from "./api";
import { useAcordar } from "./acordar";
import { useObterToken } from "./token";

type OpcoesChamada = Omit<OpcoesApi, "token" | "aoAcordar">;

/** Dá a função `chamar<T>(caminho, opcoes?)`: junta o token e liga o pedido ao aviso global «a acordar». */
export function useApi() {
  const obterToken = useObterToken();
  const { marcar } = useAcordar();
  return useCallback(
    async <T,>(caminho: string, opcoes: OpcoesChamada = {}): Promise<T> => {
      const token = await obterToken();
      let ativo = false;
      const aoAcordar = (a: boolean) => {
        if (a === ativo) return;
        ativo = a;
        marcar(a);
      };
      return api<T>(caminho, { ...opcoes, token, aoAcordar });
    },
    [obterToken, marcar],
  );
}

interface Resultado<T> {
  caminho: string | null;
  chave: string | null;
  dados: T | null;
  erro: Error | null;
}

/** Pede um GET ao montar (e quando o caminho muda). `null` não pede nada. Devolve `{ dados, erro, aCarregar, recarregar }`. */
export function useDados<T>(caminho: string | null) {
  const chamar = useApi();
  const chamarRef = useRef(chamar);
  useEffect(() => {
    chamarRef.current = chamar;
  }, [chamar]);

  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState<Resultado<T>>({ caminho: null, chave: null, dados: null, erro: null });
  const chave = caminho === null ? null : `${caminho}#${versao}`;

  useEffect(() => {
    if (caminho === null || chave === null) return;
    let cancelado = false;
    chamarRef
      .current<T>(caminho)
      .then((dados) => {
        if (!cancelado) setResultado({ caminho, chave, dados, erro: null });
      })
      .catch((e: unknown) => {
        if (!cancelado) setResultado({ caminho, chave, dados: null, erro: e instanceof Error ? e : new Error(String(e)) });
      });
    return () => {
      cancelado = true;
    };
  }, [caminho, chave]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  const doMesmoCaminho = caminho !== null && resultado.caminho === caminho;
  return {
    dados: doMesmoCaminho ? resultado.dados : null,
    erro: doMesmoCaminho && resultado.chave === chave ? resultado.erro : null,
    aCarregar: chave !== null && resultado.chave !== chave,
    recarregar,
  };
}
