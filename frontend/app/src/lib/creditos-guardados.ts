// O que se guarda antes de ir ao Stripe e se lê quando o utilizador volta a `/creditos`.
import { useSyncExternalStore } from "react";

const CHAVE_VOLTAR = "reii:creditos:voltar";
const CHAVE_SALDO = "reii:creditos:saldo-antes";

function ler(chave: string): string | null {
  try {
    return sessionStorage.getItem(chave);
  } catch {
    return null;
  }
}

function escrever(chave: string, valor: string | null): void {
  try {
    if (valor === null) sessionStorage.removeItem(chave);
    else sessionStorage.setItem(chave, valor);
  } catch {
    // sem sessionStorage: o regresso à análise e a deteção do saldo usam só o que a página tem
  }
}

/** Antes do checkout: a rota a que «Voltar à análise» leva e o saldo de partida. */
export function guardarAntesDoCheckout(voltar: string | null, saldo: number): void {
  escrever(CHAVE_VOLTAR, voltar);
  escrever(CHAVE_SALDO, String(saldo));
}

export function limparVoltar(): void {
  escrever(CHAVE_VOLTAR, null);
}

/** Depois de confirmar o pagamento: o saldo de referência deixa de valer (uma nova visita parte da 1.ª leitura). */
export function limparSaldoAntes(): void {
  escrever(CHAVE_SALDO, null);
}

export function lerSaldoAntes(): number | null {
  const n = Number(ler(CHAVE_SALDO));
  return ler(CHAVE_SALDO) === null || Number.isNaN(n) ? null : n;
}

const semSubscricao = () => () => {};

/** A rota guardada antes do checkout; `undefined` no servidor e na 1.ª renderização (como `usePressupostosGuardados`). */
export function useVoltarGuardado(): string | null | undefined {
  return useSyncExternalStore(semSubscricao, () => ler(CHAVE_VOLTAR), () => undefined);
}
