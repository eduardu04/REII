"use client";

import { useExplicacao } from "@/lib/use-explicacao";
import type { Analise } from "@/lib/tipos";
import { Explicacao } from "./explicacao";

/** A explicação da IA para a análise guardada: os números já estão no ecrã; ela chega depois (RF10, NF01). */
export function BlocoExplicacao({ analise, emSimulacao = false }: { analise: Analise; emSimulacao?: boolean }) {
  const { texto, erro, aCarregar, tentarDeNovo } = useExplicacao(analise);
  return (
    <section aria-label="Explicação" className="rounded-xl border border-line bg-background p-5 md:p-6">
      <h2 className="text-base font-bold">Explicação da análise</h2>
      {emSimulacao ? <p className="mt-1 text-xs font-semibold text-sell">Refere-se à análise guardada, não à simulação.</p> : null}
      <div className="mt-3">
        {erro ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-sell">
            <p>{erro}</p>
            <button type="button" onClick={tentarDeNovo} className="rounded-lg border border-line px-3 py-1.5 font-semibold text-ink hover:bg-surface">
              Tentar de novo
            </button>
          </div>
        ) : (
          <Explicacao texto={texto} aCarregar={aCarregar} aoTentarDeNovo={tentarDeNovo} />
        )}
      </div>
      <p className="mt-4 text-xs text-ink-3">Gerada por IA a partir dos números desta análise. Pode conter imprecisões.</p>
    </section>
  );
}
