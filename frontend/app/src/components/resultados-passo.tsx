"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AvisoInformativo } from "./aviso-informativo";
import { BlocoExplicacao } from "./bloco-explicacao";
import { ListaAvisos, RendaEquilibrio, TabelaCenarios } from "./blocos-resultado";
import { CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO } from "./campos";
import { ComAnalise } from "./com-analise";
import { Icone, type NomeIcone } from "./icone";
import { PainelSimulacao } from "./painel-simulacao";
import { Passos } from "./passos";
import { CartoesProjecao, GraficoProjecao, IndicadoresPrincipais } from "./projecao";
import { ResumoImovel } from "./resumo-imovel";
import { formatarEuros, formatarEurosMes } from "@/lib/formato";
import type { Analise, Imovel, Pressupostos, Resultado } from "@/lib/tipos";

/** «Resumo da análise»: valor de hoje, renda e horizonte, e a ligação para os detalhes. */
function ResumoAnalise({ pressupostos: p, analiseId }: { pressupostos: Pressupostos; analiseId: string }) {
  const itens: { rotulo: string; valor: string; icone: NomeIcone }[] = [
    { rotulo: "Valor atual do imóvel", valor: formatarEuros(p.valor_venda), icone: "home" },
    { rotulo: "Renda mensal estimada", valor: formatarEurosMes(p.renda_mensal), icone: "coins" },
    { rotulo: "Horizonte da análise", valor: `${p.horizonte_anos} anos`, icone: "cal" },
  ];
  return (
    <section aria-labelledby="resumo-analise" className="card flex flex-col gap-4">
      <h2 id="resumo-analise" className="t-h4">
        Resumo da análise
      </h2>
      <dl className="m-0 grid gap-4 sm:grid-cols-3">
        {itens.map((i) => (
          <div key={i.rotulo} className="flex items-start gap-4">
            <span className="tile">
              <Icone nome={i.icone} />
            </span>
            <div className="kpi grow">
              <dt className="kpi-label">{i.rotulo}</dt>
              <dd className="n-s m-0">{i.valor}</dd>
            </div>
          </div>
        ))}
      </dl>
      <Link href={`/analises/${analiseId}/detalhes`} className={`${CLASSE_BOTAO_PRIMARIO} self-start`}>
        Ver detalhes da análise
        <Icone nome="right" />
      </Link>
    </section>
  );
}

function Resultados({ analise, imovel, erroImovel }: { analise: Analise; imovel: Imovel | null; erroImovel: ReactNode }) {
  const [simulado, setSimulado] = useState<{ resultado: Resultado; pressupostos: Pressupostos } | null>(null);
  const resultado = simulado?.resultado ?? analise.resultado;
  const pressupostos = simulado?.pressupostos ?? analise.pressupostos;
  const id = analise.id;
  return (
    <div>
      <Passos atual={4} hrefs={[undefined, `/imoveis/${analise.imovel_id}/pressupostos`, `/imoveis/${analise.imovel_id}/estimativa`]} />
      <div className="mb-6 flex flex-col gap-2">
        <span className="badge arrendar self-start">
          <Icone nome="chart" tamanho={16} />
          Resultados da análise
        </span>
        <h1 className="t-h1">Projeção do seu imóvel a {pressupostos.horizonte_anos} anos</h1>
        <p className="txt max-w-3xl">Os dois caminhos, lado a lado, com os pressupostos que definiu. A IA explica cada número; a decisão é sua.</p>
      </div>
      <div className="mb-6">{erroImovel ?? <ResumoImovel imovel={imovel} />}</div>

      {simulado ? (
        <p role="status" className="notice alerta mb-6 font-semibold text-sell">
          Simulação: estes valores não estão guardados. A análise guardada mantém-se igual.
        </p>
      ) : null}

      <div className="layout">
        <div className="l-main">
          <CartoesProjecao pressupostos={pressupostos} resultado={resultado} />
          <GraficoProjecao pressupostos={pressupostos} resultado={resultado} />
          <ResumoAnalise pressupostos={pressupostos} analiseId={id} />
          <TabelaCenarios cenarios={resultado.cenarios} />
          <ListaAvisos resultado={resultado} />
          <BlocoExplicacao analise={analise} emSimulacao={simulado !== null} />
          <AvisoInformativo />
          <div className="actions">
            <Link href={`/analises/${id}/detalhes`} className={CLASSE_BOTAO_SECUNDARIO}>
              Ver detalhes
            </Link>
            <Link href={`/analises/${id}/calculos`} className={CLASSE_BOTAO_PRIMARIO}>
              Ver cálculos
              <Icone nome="right" />
            </Link>
          </div>
        </div>
        <aside className="l-aside">
          {/* RF09: a simulação fica ao lado dos cartões e do gráfico, que se refazem a cada alteração (sem botão «Aplicar»). */}
          <PainelSimulacao analise={analise} aoSimular={(r, p) => setSimulado(r && p ? { resultado: r, pressupostos: p } : null)} />
          <IndicadoresPrincipais pressupostos={pressupostos} resultado={resultado} />
          <RendaEquilibrio resultado={resultado} />
        </aside>
      </div>
    </div>
  );
}

/** Passo ④: resultados. Os números vêm da análise e aparecem logo; a explicação chega depois. */
export function ResultadosPasso() {
  return <ComAnalise>{(analise, imovel, erroImovel) => <Resultados analise={analise} imovel={imovel} erroImovel={erroImovel} />}</ComAnalise>;
}
