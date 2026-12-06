// O passo ② guarda os pressupostos editados aqui, para o passo ③ os usar no «Calcular» (D6).
import { useMemo, useSyncExternalStore } from "react";
import type { Pressupostos } from "./tipos";

const chave = (imovelId: string) => `reii:pressupostos:${imovelId}`;

export function lerPressupostosGuardados(imovelId: string): Pressupostos | null {
  try {
    const texto = sessionStorage.getItem(chave(imovelId));
    return texto ? (JSON.parse(texto) as Pressupostos) : null;
  } catch {
    return null;
  }
}

export function guardarPressupostos(imovelId: string, pressupostos: Pressupostos): void {
  try {
    sessionStorage.setItem(chave(imovelId), JSON.stringify(pressupostos));
  } catch {
    // sem sessionStorage: o ③ pede os pressupostos por omissão à API
  }
}

const semSubscricao = () => () => {};

/**
 * Os pressupostos guardados, lidos só no cliente depois de montar: `undefined` até a leitura acontecer
 * (no servidor e na primeira renderização, que assim coincidem), depois o valor ou `null` se não houver.
 */
export function usePressupostosGuardados(imovelId: string): Pressupostos | null | undefined {
  const texto = useSyncExternalStore(
    semSubscricao,
    () => {
      try {
        return sessionStorage.getItem(chave(imovelId));
      } catch {
        return null;
      }
    },
    () => undefined,
  );
  return useMemo(() => {
    if (texto === undefined) return undefined;
    try {
      return texto ? (JSON.parse(texto) as Pressupostos) : null;
    } catch {
      return null;
    }
  }, [texto]);
}
