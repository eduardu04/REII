"use client";

import Link from "next/link";
import { AvisoInformativo } from "./aviso-informativo";
import { BlocoExplicacao } from "./bloco-explicacao";
import { ComparacaoEstrategias, ListaAvisos, RendaEquilibrio, TabelaCenarios } from "./blocos-resultado";
import { CLASSE_BOTAO_SECUNDARIO } from "./campos";
import { ComAnalise } from "./com-analise";
import { TEXTO_DADOS_INSUFICIENTES } from "./estimativa-passo";
import { Fonte } from "./fonte";
import { Perguntas } from "./perguntas";
import { ResumoImovel } from "./resumo-imovel";
import { SeparadoresDetalhes } from "./separadores-detalhes";
import { formatarData, formatarEuros, formatarEurosM2, formatarEurosMes } from "@/lib/formato";
import type { Estimativa, Intervalo } from "@/lib/tipos";

function CartaoEstimativa({ cor, titulo, intervalo, medida, insuficiente, fonte }: {
  cor: "sell" | "rent";
  titulo: string;
  intervalo: Intervalo | null;
  medida: (v: number) => string;
  insuficiente: boolean;
  fonte: Estimativa["fonte_venda"];
}) {
  const estilo = cor === "sell" ? "border-sell/20 bg-sell-soft text-sell" : "border-rent/20 bg-rent-soft text-rent";
  return (
    <div className={`rounded-xl border p-4 ${estilo}`}>
      <h3 className="text-sm font-bold">{titulo}</h3>
      {intervalo ? (
        <>
          <p className="mt-2 text-xl font-extrabold tracking-tight">{medida(intervalo.mediana)}</p>
          <p className="mt-1 text-xs text-ink-2">
            Entre {medida(intervalo.minimo)} e {medida(intervalo.maximo)} · {formatarEurosM2(intervalo.eur_m2)}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-ink-2">Sem estimativa para esta freguesia.</p>
      )}
      {insuficiente ? <p className="mt-2 text-xs text-ink-2">{TEXTO_DADOS_INSUFICIENTES}</p> : null}
      <Fonte fonte={fonte} className="mt-2" />
    </div>
  );
}

/** Passo ⑥: visão detalhada da análise e «Pergunte sobre esta análise». */
export function DetalhesPasso() {
  return (
    <ComAnalise>
      {(analise, imovel) => {
        const est = analise.estimativa;
        return (
          <div>
            <p className="text-xs font-semibold text-ink-3">Detalhes da análise</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Visão detalhada</h1>
            <p className="mb-6 mt-2 text-sm text-ink-2">Análise aprofundada de vender ou arrendar. Analisado em {formatarData(analise.criado_em)}.</p>
            <ResumoImovel imovel={imovel} />
            <SeparadoresDetalhes analiseId={analise.id} atual="detalhes" />
            <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
              <div className="space-y-6">
                <section className="rounded-xl border border-line bg-background p-5">
                  <h2 className="text-base font-bold">Estimativa de mercado</h2>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <CartaoEstimativa cor="sell" titulo="Venda" intervalo={est.venda} medida={formatarEuros} insuficiente={est.dados_insuficientes_venda} fonte={est.fonte_venda} />
                    <CartaoEstimativa cor="rent" titulo="Arrendamento" intervalo={est.renda} medida={formatarEurosMes} insuficiente={est.dados_insuficientes_renda} fonte={est.fonte_renda} />
                  </div>
                </section>
                <ComparacaoEstrategias resultado={analise.resultado} />
                <TabelaCenarios cenarios={analise.resultado.cenarios} />
                <RendaEquilibrio resultado={analise.resultado} />
                <ListaAvisos resultado={analise.resultado} />
                <BlocoExplicacao analise={analise} />
                <AvisoInformativo />
                <div className="flex flex-wrap gap-3">
                  <Link href={`/analises/${analise.id}`} className={CLASSE_BOTAO_SECUNDARIO}>
                    ← Resultados
                  </Link>
                  <Link href={`/analises/${analise.id}/calculos`} className={CLASSE_BOTAO_SECUNDARIO}>
                    Ver cálculos
                  </Link>
                </div>
              </div>
              <aside className="lg:self-start">
                <Perguntas analise={analise} />
              </aside>
            </div>
          </div>
        );
      }}
    </ComAnalise>
  );
}
