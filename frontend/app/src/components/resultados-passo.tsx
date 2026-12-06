"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AvisoInformativo } from "./aviso-informativo";
import { BlocoExplicacao } from "./bloco-explicacao";
import { ComparacaoEstrategias, ListaAvisos, RendaEquilibrio, TabelaCenarios } from "./blocos-resultado";
import { CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO } from "./campos";
import { ComAnalise } from "./com-analise";
import { PainelSimulacao } from "./painel-simulacao";
import { Passos } from "./passos";
import { ResumoImovel } from "./resumo-imovel";
import type { Analise, Imovel, Resultado } from "@/lib/tipos";

function Resultados({ analise, imovel, erroImovel }: { analise: Analise; imovel: Imovel | null; erroImovel: ReactNode }) {
  const [simulado, setSimulado] = useState<Resultado | null>(null);
  const resultado = simulado ?? analise.resultado;
  const id = analise.id;
  return (
    <div>
      <Passos atual={4} hrefs={[undefined, `/imoveis/${analise.imovel_id}/pressupostos`, `/imoveis/${analise.imovel_id}/estimativa`]} />
      <p className="text-xs font-semibold text-ink-3">Passo 4 de 4</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Resultados</h1>
      <p className="mb-6 mt-2 text-sm text-ink-2">Vender ou arrendar, lado a lado, com os pressupostos que definiu. A decisão é sua.</p>
      {erroImovel ?? <ResumoImovel imovel={imovel} />}

      {simulado ? (
        <p role="status" className="mb-4 rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm font-semibold text-sell">
          Simulação: estes valores não estão guardados. A análise guardada mantém-se igual.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <ComparacaoEstrategias resultado={resultado} />
          <TabelaCenarios cenarios={resultado.cenarios} />
          <RendaEquilibrio resultado={resultado} />
          <ListaAvisos resultado={resultado} />
          <BlocoExplicacao analise={analise} emSimulacao={simulado !== null} />
          <AvisoInformativo />
          <div className="flex flex-wrap gap-3">
            <Link href={`/analises/${id}/calculos`} className={CLASSE_BOTAO_PRIMARIO}>
              Ver cálculos →
            </Link>
            <Link href={`/analises/${id}/detalhes`} className={CLASSE_BOTAO_SECUNDARIO}>
              Ver detalhes
            </Link>
          </div>
        </div>
        <aside className="lg:self-start">
          <PainelSimulacao analise={analise} aoSimular={setSimulado} />
        </aside>
      </div>
    </div>
  );
}

/** Passo ④: resultados. Os números vêm da análise e aparecem logo; a explicação chega depois. */
export function ResultadosPasso() {
  return <ComAnalise>{(analise, imovel, erroImovel) => <Resultados analise={analise} imovel={imovel} erroImovel={erroImovel} />}</ComAnalise>;
}
