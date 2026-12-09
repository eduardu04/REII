"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

interface ValorTopo {
  /** O título do imóvel em análise («T2 · Alvalade»), que a barra superior mostra nas migalhas. */
  imovel: string | null;
  definirImovel: (titulo: string | null) => void;
}

const Contexto = createContext<ValorTopo>({ imovel: null, definirImovel: () => {} });

/** Guarda o título do imóvel que a página aberta está a mostrar, para a barra superior da concha. */
export function TopoProvider({ children }: { children: ReactNode }) {
  const [imovel, definirImovel] = useState<string | null>(null);
  const valor = useMemo(() => ({ imovel, definirImovel }), [imovel]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useTopo = () => useContext(Contexto);

/** As páginas de um imóvel chamam-no com o título; ao sair, a barra superior volta ao genérico. */
export function useTituloDoImovel(titulo: string | null) {
  const { definirImovel } = useTopo();
  useEffect(() => {
    definirImovel(titulo);
    return () => definirImovel(null);
  }, [titulo, definirImovel]);
}
