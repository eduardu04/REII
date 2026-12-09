"use client";

import Link from "next/link";
import { AvisoInformativo } from "./aviso-informativo";
import { BlocoExplicacao } from "./bloco-explicacao";
import { ListaAvisos, RendaEquilibrio, TabelaCenarios } from "./blocos-resultado";
import { CLASSE_BOTAO_SECUNDARIO } from "./campos";
import { ComAnalise } from "./com-analise";
import { Icone } from "./icone";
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
            <div className="mb-6 flex flex-wrap items-end justify-between gap-6">
              <div className="flex flex-col gap-2">
                <span className="badge arrendar self-start">Detalhes da análise</span>
                <h1 className="t-h1">Visão detalhada</h1>
                <p className="txt max-w-xl">Análise aprofundada do potencial de venda e arrendamento. Analisado em {formatarData(analise.criado_em)}.</p>
              </div>
            </div>
            <div className="mb-6">{erroImovel ?? <ResumoImovel imovel={imovel} />}</div>
            <SeparadoresDetalhes analiseId={analise.id} atual="detalhes" />
            <div className="layout">
              <div className="l-main">
                <section aria-labelledby="oportunidade" className="card flex flex-col gap-4">
                  <h2 id="oportunidade" className="card-title">Oportunidade de investimento</h2>
                  <CartoesProjecao compacto pressupostos={analise.pressupostos} resultado={analise.resultado} />
                </section>
                <GraficoProjecao pressupostos={analise.pressupostos} resultado={analise.resultado} />
                <section className="card flex flex-col gap-4">
                  <h2 className="card-title">
                    <Termo termo="estimativa" rotulo="Estimativa de mercado">Estimativa de mercado</Termo>
                  </h2>
                  <div className="grid gap-4 md:grid-cols-2">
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
                <div className="actions">
                  <Link href={`/analises/${analise.id}`} className={CLASSE_BOTAO_SECUNDARIO}>
                    <Icone nome="left" />
                    Resultados
                  </Link>
                  <Link href={`/analises/${analise.id}/calculos`} className={CLASSE_BOTAO_SECUNDARIO}>
                    Ver cálculos
                    <Icone nome="right" />
                  </Link>
                </div>
              </div>
              {/* O chat acompanha o scroll ao lado dos números (no computador); nunca passa a altura do ecrã, para o campo e o botão ficarem sempre ao alcance. */}
              <aside className="l-aside lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:max-w-[22rem] lg:overflow-y-auto">
                <Perguntas analise={analise} />
              </aside>
            </div>
          </div>
        );
      }}
    </ComAnalise>
  );
}
