"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { AAcordar } from "@/components/a-acordar";

interface ContextoAcordar {
  aAcordar: boolean;
  /** Regista (true) ou termina (false) um pedido à espera de um servidor a dormir. */
  marcar: (ativo: boolean) => void;
}

const Contexto = createContext<ContextoAcordar>({ aAcordar: false, marcar: () => {} });

/** Estado global «a acordar o servidor»: conta os pedidos à espera. */
export function AcordarProvider({ children }: { children: ReactNode }) {
  const [pedidos, setPedidos] = useState(0);
  const marcar = useCallback((ativo: boolean) => setPedidos((n) => Math.max(0, n + (ativo ? 1 : -1))), []);
  const valor = useMemo(() => ({ aAcordar: pedidos > 0, marcar }), [pedidos, marcar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** Lê o estado global «a acordar» e a função que o atualiza. */
export const useAcordar = () => useContext(Contexto);

/** Mostra «A acordar o servidor…» enquanto houver pedidos à espera. */
export function AAcordarGlobal() {
  const { aAcordar } = useAcordar();
  return aAcordar ? <AAcordar /> : null;
}
