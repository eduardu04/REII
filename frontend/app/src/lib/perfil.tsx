"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Perfil } from "./tipos";
import { useDados } from "./use-api";

interface ValorPerfil {
  perfil: Perfil | null;
  /** O perfil já foi lido (ou a leitura falhou: um erro nunca bloqueia o app). */
  pronto: boolean;
  /** Depois de um `PUT /api/perfil` bem sucedido: o perfil deixa de estar vazio sem pedir de novo. */
  aoGuardar: (perfil: Perfil) => void;
  /** «Saltar» o onboarding: deixa de levar o utilizador para lá. */
  dispensar: () => void;
  dispensado: boolean;
}

const Contexto = createContext<ValorPerfil>({ perfil: null, pronto: true, aoGuardar: () => {}, dispensar: () => {}, dispensado: false });

/** Lê `GET /api/perfil` uma vez, para o app saber se é a primeira entrada (perfil vazio). */
export function PerfilProvider({ children }: { children: ReactNode }) {
  const { dados, aCarregar } = useDados<Perfil>("/api/perfil");
  const [guardado, setGuardado] = useState<Perfil | null>(null);
  const [dispensado, setDispensado] = useState(false);
  const aoGuardar = useCallback((p: Perfil) => setGuardado(p), []);
  const dispensar = useCallback(() => setDispensado(true), []);
  const valor = useMemo(
    () => ({ perfil: guardado ?? dados, pronto: guardado !== null || !aCarregar, aoGuardar, dispensar, dispensado }),
    [guardado, dados, aCarregar, aoGuardar, dispensar, dispensado],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const usePerfil = () => useContext(Contexto);

/**
 * Primeira entrada: com situação e prioridade ambas por preencher, leva ao onboarding (uma vez que o perfil está
 * guardado, ou o onboarding saltado, deixa de levar). Devolve `true` enquanto a página não deve aparecer
 * (a ler o perfil, ou a redirecionar), para não piscar a página antes do redirecionamento.
 */
export function useEntradaNoOnboarding(pathname: string): boolean {
  const router = useRouter();
  const { perfil, pronto, dispensado } = usePerfil();
  const vazio = perfil !== null && perfil.situacao === null && perfil.prioridade === null;
  const redirecionar = vazio && !dispensado && pathname !== "/onboarding";
  useEffect(() => {
    if (redirecionar) router.replace("/onboarding");
  }, [redirecionar, router]);
  return pathname !== "/onboarding" && (!pronto || redirecionar);
}
