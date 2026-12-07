"use client";

import Link from "next/link";
import { AvisoInformativo } from "./aviso-informativo";
import { ComparacaoEstrategias, ListaAvisos, RendaEquilibrio, TabelaCenarios } from "./blocos-resultado";
import { CartaoEstimativa } from "./cartao-estimativa";
import { CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO } from "./campos";
import { ComAnalise } from "./com-analise";
import { Explicacao } from "./explicacao";
import { Fonte } from "./fonte";
import { CartoesProjecao, GraficoProjecao, IndicadoresPrincipais, rotuloRendas } from "./projecao";
import { ResumoImovel } from "./resumo-imovel";
import { BlocoFiscal, TabelaFluxos, TabelaPressupostos } from "./tabelas-calculo";
import { formatarData, formatarEuros, formatarEurosM2, formatarEurosMes, formatarPercentagemSinal, formatarRendaM2 } from "@/lib/formato";
import { ganhoNoHorizonte, rendasNoHorizonte } from "@/lib/projecao";
import type { Analise, Fonte as FonteDados, Imovel } from "@/lib/tipos";

/** As fontes distintas da análise, na ordem em que aparecem. */
function fontesDaAnalise(analise: Analise): FonteDados[] {
  const vistas = new Set<string>();
  return [analise.estimativa.fonte_venda, analise.estimativa.fonte_renda].filter((f) => {
    const chave = `${f.nome}|${f.periodo}|${f.url}`;
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 break-inside-avoid-page">
      <h2 className="text-lg font-extrabold tracking-tight">{titulo}</h2>
      {children}
    </section>
  );
}

/** «O que os números mostram» (PDF p. 11): a síntese da análise em três frases, só com números dela. */
function Sintese({ analise }: { analise: Analise }) {
  const p = analise.pressupostos;
  const { fim, fracao } = ganhoNoHorizonte(p);
  const val = analise.resultado.arrendar.val;
  return (
    <section className="mb-8 rounded-xl border border-rent/20 bg-rent-soft p-5">
      <h2 className="text-base font-bold text-rent">O que os números mostram</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
        <li>
          {fracao != null && fracao < 0 ? "Desvalorização" : "Potencial de valorização"} de {fracao == null ? "—" : formatarPercentagemSinal(fracao)} em {p.horizonte_anos} anos: o imóvel passa de {formatarEuros(p.valor_venda)} para {formatarEuros(fim)} (antes de custos de venda e impostos).
        </li>
        <li>
          Arrendar a {formatarEurosMes(p.renda_mensal)} dá {formatarEuros(rendasNoHorizonte(p))} de {rotuloRendas(p).charAt(0).toLowerCase() + rotuloRendas(p).slice(1)}.
        </li>
        {val != null ? (
          <li>
            {val >= 0 ? "Arrendar e vender no fim vale mais do que vender hoje" : "Vender hoje vale mais do que arrendar e vender no fim"}, a valores de hoje (VAL de {formatarEuros(val)}).
          </li>
        ) : null}
      </ul>
    </section>
  );
}

function Relatorio({ analise, imovel, erroImovel }: { analise: Analise; imovel: Imovel | null; erroImovel: React.ReactNode }) {
  const est = analise.estimativa;
  const fontes = fontesDaAnalise(analise);
  return (
    <article>
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <p className="text-xs font-semibold text-ink-3">Relatório</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Relatório da análise</h1>
        </div>
        <button type="button" onClick={() => window.print()} className={CLASSE_BOTAO_PRIMARIO}>
          Imprimir
        </button>
      </div>
      <h1 className="hidden text-2xl font-extrabold tracking-tight print:block">REII · Relatório da análise</h1>
      <p className="mb-6 mt-2 text-sm text-ink-2">Vender ou arrendar, tudo junto: estimativa, pressupostos, resultados e fontes. Analisado em {formatarData(analise.criado_em)}.</p>
      {erroImovel ?? <ResumoImovel imovel={imovel} />}
      <Sintese analise={analise} />

      <div className="space-y-8">
        <Secao titulo={`Projeção a ${analise.pressupostos.horizonte_anos} anos`}>
          <CartoesProjecao pressupostos={analise.pressupostos} resultado={analise.resultado} />
          <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
            <GraficoProjecao pressupostos={analise.pressupostos} resultado={analise.resultado} />
            <IndicadoresPrincipais pressupostos={analise.pressupostos} resultado={analise.resultado} />
          </div>
        </Secao>

        <Secao titulo="Estimativa de mercado">
          <div className="grid gap-4 sm:grid-cols-2">
            <CartaoEstimativa compacto cor="sell" titulo="Venda" intervalo={est.venda} medida={formatarEuros} porM2={formatarEurosM2} insuficiente={est.dados_insuficientes_venda} vazio="Sem estimativa de venda para esta freguesia." fonte={est.fonte_venda} />
            <CartaoEstimativa compacto cor="rent" titulo="Arrendamento" intervalo={est.renda} medida={formatarEurosMes} porM2={formatarRendaM2} insuficiente={est.dados_insuficientes_renda} vazio="Sem estimativa de renda para esta freguesia." fonte={est.fonte_renda} />
          </div>
        </Secao>

        <Secao titulo="Pressupostos">
          <TabelaPressupostos pressupostos={analise.pressupostos} />
        </Secao>

        <Secao titulo="Vender ou arrendar">
          <ComparacaoEstrategias resultado={analise.resultado} />
          <TabelaCenarios cenarios={analise.resultado.cenarios} />
          <RendaEquilibrio resultado={analise.resultado} />
        </Secao>

        <Secao titulo="Impostos e fluxos de caixa">
          <BlocoFiscal fiscal={analise.resultado.fiscal} resultado={analise.resultado} semAvisos />
          <TabelaFluxos resultado={analise.resultado} />
        </Secao>

        <Secao titulo="Explicação da análise">
          <section className="rounded-xl border border-line bg-background p-5">
            {analise.explicacao ? (
              <>
                <Explicacao texto={analise.explicacao} />
                <p className="mt-4 text-xs text-ink-3">Gerada por IA a partir dos números desta análise. Pode conter imprecisões.</p>
              </>
            ) : (
              <p className="text-sm text-ink-2">
                Explicação ainda não gerada.{" "}
                <Link href={`/analises/${analise.id}`} className="font-semibold text-rent underline underline-offset-2 print:hidden">
                  Gerar nos resultados
                </Link>
              </p>
            )}
          </section>
        </Secao>

        <ListaAvisos resultado={analise.resultado} />

        <Secao titulo="Fontes e datas">
          <section className="rounded-xl border border-line bg-background p-5">
            <ul className="space-y-2">
              {fontes.map((f) => (
                <li key={`${f.nome}|${f.periodo}|${f.url}`}>
                  <Fonte fonte={f} />
                  {f.url ? <p className="hidden break-all text-xs text-ink-3 print:block">{f.url}</p> : null}
                </li>
              ))}
              <li className="text-xs text-ink-3">Análise feita em {formatarData(analise.criado_em)}.</li>
            </ul>
          </section>
        </Secao>

        <AvisoInformativo />
        <div className="flex flex-wrap gap-3 print:hidden">
          <Link href={`/analises/${analise.id}/detalhes`} className={CLASSE_BOTAO_SECUNDARIO}>
            ← Detalhes
          </Link>
          <Link href={`/analises/${analise.id}`} className={CLASSE_BOTAO_SECUNDARIO}>
            Resultados
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Relatório: a análise toda junta, para ler ou imprimir (sem PDF). */
export function RelatorioPasso() {
  return <ComAnalise>{(analise, imovel, erroImovel) => <Relatorio analise={analise} imovel={imovel} erroImovel={erroImovel} />}</ComAnalise>;
}
