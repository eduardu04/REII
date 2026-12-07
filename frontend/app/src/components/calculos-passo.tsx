"use client";

import Link from "next/link";
import { AvisoInformativo } from "./aviso-informativo";
import { ComparacaoEstrategias } from "./blocos-resultado";
import { CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO } from "./campos";
import { ComAnalise } from "./com-analise";
import { GraficoFluxos, GraficoProjecao, MosaicosIndicadores } from "./projecao";
import { ResumoImovel } from "./resumo-imovel";
import { SeparadoresDetalhes } from "./separadores-detalhes";
import { BlocoFiscal, TabelaFluxos, TabelaPressupostos } from "./tabelas-calculo";
import { formatarData } from "@/lib/formato";

/** Passo ⑤: cálculos financeiros (indicadores, fluxos, impostos e pressupostos) da análise guardada. */
export function CalculosPasso() {
  return (
    <ComAnalise>
      {(analise, imovel, erroImovel) => (
        <div>
          <p className="text-xs font-semibold text-ink-3">Detalhes da análise</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Cálculos financeiros</h1>
          <p className="mb-6 mt-2 text-sm text-ink-2">Como chegámos aos valores: indicadores, fluxos de caixa e pressupostos. Analisado em {formatarData(analise.criado_em)}.</p>
          {erroImovel ?? <ResumoImovel imovel={imovel} />}
          <SeparadoresDetalhes analiseId={analise.id} atual="calculos" />
          <div className="space-y-6">
            <MosaicosIndicadores resultado={analise.resultado} pressupostos={analise.pressupostos} />
            <div className="grid gap-6 lg:grid-cols-2">
              <GraficoProjecao pressupostos={analise.pressupostos} resultado={analise.resultado} />
              <GraficoFluxos resultado={analise.resultado} />
            </div>
            <ComparacaoEstrategias resultado={analise.resultado} />
            <TabelaFluxos resultado={analise.resultado} />
            <BlocoFiscal fiscal={analise.resultado.fiscal} resultado={analise.resultado} />
            <TabelaPressupostos pressupostos={analise.pressupostos} />
            <AvisoInformativo />
            <div className="flex flex-wrap gap-3">
              <Link href={`/analises/${analise.id}`} className={CLASSE_BOTAO_SECUNDARIO}>
                ← Resultados
              </Link>
              <Link href={`/analises/${analise.id}/detalhes`} className={CLASSE_BOTAO_PRIMARIO}>
                Ver detalhes →
              </Link>
            </div>
          </div>
        </div>
      )}
    </ComAnalise>
  );
}
