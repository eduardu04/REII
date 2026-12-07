"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Creditos } from "./tipos";
import { useDados } from "./use-api";

interface ValorSaldo {
  creditos: Creditos | null;
  /** Volta a pedir o saldo a `GET /api/creditos` (depois de debitar ou de um pagamento). */
  recarregarSaldo: () => void;
}

const Contexto = createContext<ValorSaldo>({ creditos: null, recarregarSaldo: () => {} });

/** Guarda o saldo de créditos da barra lateral, que persiste entre rotas; quem debita ou credita chama `recarregarSaldo()`. */
export function SaldoProvider({ children }: { children: ReactNode }) {
  const { dados, recarregar } = useDados<Creditos>("/api/creditos");
  const valor = useMemo(() => ({ creditos: dados, recarregarSaldo: recarregar }), [dados, recarregar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useSaldo = () => useContext(Contexto);
