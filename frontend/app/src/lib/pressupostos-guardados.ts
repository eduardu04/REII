// O passo ② guarda os pressupostos editados aqui, para o passo ③ os usar no «Calcular» (D6).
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
