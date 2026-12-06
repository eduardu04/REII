"use client";

import { useAuth } from "@clerk/nextjs";
import { CLERK_ATIVO } from "./sessao";

type ObterToken = () => Promise<string | null>;

const semToken: ObterToken = async () => null;

function useTokenSemClerk(): ObterToken {
  return semToken;
}

function useTokenClerk(): ObterToken {
  const { getToken } = useAuth();
  return getToken;
}

/** Devolve a função que dá o token do Clerk (ou `null` sem sessão ou sem Clerk). Escolhida ao nível do módulo, com o build. */
export const useObterToken: () => ObterToken = CLERK_ATIVO ? useTokenClerk : useTokenSemClerk;
