"use client";

import { useEffect, useRef, useState } from "react";
import { lerSaldoAntes, limparSaldoAntes } from "./creditos-guardados";
import type { Creditos } from "./tipos";
import { useApi } from "./use-api";

export type EstadoPagamento = "a-confirmar" | "confirmado" | "pendente";

const INTERVALO_MS = 2_000;
const LIMITE_MS = 20_000;

/**
 * Depois de voltar do Stripe com sucesso: o webhook pode demorar uns segundos a creditar. Relê `GET /api/creditos`
 * de 2 em 2 s, até 20 s, até o saldo mudar (face ao saldo de antes do checkout, ou ao da 1.ª leitura se não houver).
 * `saldo` é o da última leitura. Ao terminar («confirmado» ou «pendente») o saldo de referência apaga-se e chama-se
 * `aoTerminar`; o estado fica, mesmo que `ativo` passe a `false` (a página tira o `?estado=sucesso` do URL).
 */
export function useConfirmarPagamento(
  ativo: boolean,
  aoTerminar: (fim: Exclude<EstadoPagamento, "a-confirmar">) => void,
): { estado: EstadoPagamento; saldo: number | null } {
  const chamar = useApi();
  const refs = useRef({ chamar, aoTerminar });
  useEffect(() => {
    refs.current = { chamar, aoTerminar };
  }, [chamar, aoTerminar]);
  const [resultado, setResultado] = useState<{ estado: EstadoPagamento; saldo: number | null }>({ estado: "a-confirmar", saldo: null });

  useEffect(() => {
    if (!ativo) return;
    let cancelado = false;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    let base = lerSaldoAntes();
    const inicio = Date.now();

    async function verificar() {
      let saldo: number | null = null;
      try {
        saldo = (await refs.current.chamar<Creditos>("/api/creditos")).saldo;
      } catch {
        // falha de rede: tenta de novo até ao limite
      }
      if (cancelado) return;
      if (saldo !== null) {
        base ??= saldo;
        if (saldo !== base) {
          limparSaldoAntes();
          setResultado({ estado: "confirmado", saldo });
          refs.current.aoTerminar("confirmado");
          return;
        }
        setResultado({ estado: "a-confirmar", saldo });
      }
      if (Date.now() - inicio >= LIMITE_MS) {
        limparSaldoAntes(); // m27: numa visita seguinte o saldo de antes já não serve de referência
        setResultado((r) => ({ ...r, estado: "pendente" }));
        refs.current.aoTerminar("pendente");
        return;
      }
      temporizador = setTimeout(verificar, INTERVALO_MS);
    }
    void verificar();
    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [ativo]);

  return resultado;
}
