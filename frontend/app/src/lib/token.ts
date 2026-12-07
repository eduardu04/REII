"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback } from "react";
import { ErroApi } from "./api";
import { CLERK_ATIVO } from "./sessao";

type ObterToken = () => Promise<string | null>;

/** Se o Clerk não arrancar (rede bloqueada, chave errada), o `getToken` fica à espera para sempre: desiste-se ao fim disto. */
export const LIMITE_TOKEN_MS = 10_000;
export const MSG_SESSAO_INDISPONIVEL = "Não foi possível confirmar a sua sessão. Recarregue a página.";

const semToken: ObterToken = async () => null;

function useTokenSemClerk(): ObterToken {
  return semToken;
}

function useTokenClerk(): ObterToken {
  const { getToken } = useAuth();
  return useCallback(
    () =>
      new Promise<string | null>((resolver, rejeitar) => {
        const desistir = () => rejeitar(new ErroApi(0, MSG_SESSAO_INDISPONIVEL));
        const temporizador = setTimeout(desistir, LIMITE_TOKEN_MS);
        getToken().then(
          (token) => {
            clearTimeout(temporizador);
            resolver(token);
          },
          () => {
            clearTimeout(temporizador);
            desistir();
          },
        );
      }),
    [getToken],
  );
}

/** Devolve a função que dá o token do Clerk (ou `null` sem sessão ou sem Clerk). Escolhida ao nível do módulo, com o build. */
export const useObterToken: () => ObterToken = CLERK_ATIVO ? useTokenClerk : useTokenSemClerk;
