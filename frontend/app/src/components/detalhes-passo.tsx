"use client";

import Link from "next/link";
import { AvisoInformativo } from "./aviso-informativo";
import { BlocoExplicacao } from "./bloco-explicacao";
import { ListaAvisos, RendaEquilibrio, TabelaCenarios } from "./blocos-resultado";
import { CLASSE_BOTAO_SECUNDARIO } from "./campos";
import { ComAnalise } from "./com-analise";
import { CartaoEstimativa } from "./cartao-estimativa";
import { Perguntas } from "./perguntas";
import { CartoesProjecao, GraficoProjecao, IndicadoresPrincipais } from "./projecao";
import { ResumoImovel } from "./resumo-imovel";
import { SeparadoresDetalhes } from "./separadores-detalhes";
import { Termo } from "./termo";
import { formatarData, formatarEuros, formatarEurosM2, formatarEurosMes, formatarRendaM2 } from "@/lib/formato";

/** Passo ⑥: visão detalhada da análise e «Pergunte sobre esta análise». */
export function DetalhesPasso() {
  return (
    <ComAnalise>
      {(analise, imovel, erroImovel) => {
        const est = analise.estimativa;
        return (
          <div>
            <p className="text-xs font-semibold text-ink-3">Detalhes da análise</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Visão detalhada</h1>
            <p className="mb-6 mt-2 text-sm text-ink-2">Análise aprofundada de vender ou arrendar. Analisado em {formatarData(analise.criado_em)}.</p>
            {erroImovel ?? <ResumoImovel imovel={imovel} />}
            <SeparadoresDetalhes analiseId={analise.id} atual="detalhes" />
            <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
              <div className="space-y-6">
                <section aria-labelledby="oportunidade" className="space-y-3">
                  <h2 id="oportunidade" className="text-base font-bold">Oportunidade de investimento</h2>
                  <CartoesProjecao compacto pressupostos={analise.pressupostos} resultado={analise.resultado} />
                </section>
                <GraficoProjecao pressupostos={analise.pressupostos} resultado={analise.resultado} />
                <section className="rounded-xl border border-line bg-background p-5">
                  <h2 className="text-base font-bold">
                    <Termo termo="estimativa" rotulo="Estimativa de mercado">Estimativa de mercado</Termo>
                  </h2>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <CartaoEstimativa compacto cor="sell" titulo="Venda" intervalo={est.venda} medida={formatarEuros} porM2={formatarEurosM2} insuficiente={est.dados_insuficientes_venda} vazio="Sem estimativa para esta freguesia." fonte={est.fonte_venda} />
                    <CartaoEstimativa compacto cor="rent" titulo="Arrendamento" intervalo={est.renda} medida={formatarEurosMes} porM2={formatarRendaM2} insuficiente={est.dados_insuficientes_renda} vazio="Sem estimativa para esta freguesia." fonte={est.fonte_renda} />
                  </div>
                </section>
                <IndicadoresPrincipais pressupostos={analise.pressupostos} resultado={analise.resultado} />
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
