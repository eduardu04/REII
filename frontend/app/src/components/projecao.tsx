"use client";

// Os blocos da projeção, como no PDF de 21/11 (p. 6, 7 e 11): os dois cartões grandes, o gráfico
// «Valor estimado ao longo do tempo» e os «Indicadores principais». Os números vêm todos da análise.

import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatarEuros, formatarEurosMes, formatarPercentagem, formatarPercentagemSinal, formatarVariacao } from "@/lib/formato";
import { ganhoNoHorizonte, rendasLiquidasPorAno, rendasNoHorizonte, serieProjecao } from "@/lib/projecao";
import type { ChaveTermo } from "@/lib/glossario";
import type { Pressupostos, Resultado } from "@/lib/tipos";
import { Termo } from "./termo";

const VENDER = "#b4532a";
const ARRENDAR = "#0f4c45";

/** «Rendas brutas em 5 anos (92 % de ocupação)»: o mesmo rótulo em todos os ecrãs. */
export const rotuloRendas = (p: Pressupostos) => `Rendas brutas em ${p.horizonte_anos} anos (${formatarPercentagem(p.ocupacao).replace(",00", "")} de ocupação)`;

/** O ganho em chip: verde se sobe, vermelho se desce. */
export function ChipVariacao({ ganho, fracao }: { ganho: number; fracao: number | null }) {
  const cor = ganho < 0 ? "bg-[#fcebe9] text-[#b42318]" : "bg-[#e3f2e9] text-[#1e7b46]";
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${cor}`}>{formatarVariacao(ganho, fracao)}</span>;
}

/** Os dois cartões grandes: «Vender · Daqui a N anos» e «Arrendar · Renda estimada». */
export function CartoesProjecao({ pressupostos: p, resultado: r, compacto = false }: { pressupostos: Pressupostos; resultado: Resultado; compacto?: boolean }) {
  const { fim, ganho, fracao } = ganhoNoHorizonte(p);
  const numero = compacto ? "text-xl" : "text-3xl";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <section className={`rounded-xl border border-sell/20 bg-sell-soft ${compacto ? "p-4" : "p-5"}`}>
        <h2 className="text-sm font-bold text-sell">Vender</h2>
        <p className="mt-2 text-xs text-ink-2">Valor do imóvel daqui a {p.horizonte_anos} anos</p>
        <p className={`${numero} font-extrabold tracking-tight`}>{formatarEuros(fim)}</p>
        <div className="mt-2">
          <ChipVariacao ganho={ganho} fracao={fracao} />
        </div>
        {!compacto ? <p className="mt-3 text-xs text-ink-2">Antes de custos de venda e impostos. Se vender hoje, recebe {formatarEuros(r.vender.valor_liquido)} líquidos.</p> : null}
      </section>
      <section className={`rounded-xl border border-rent/20 bg-rent-soft ${compacto ? "p-4" : "p-5"}`}>
        <h2 className="text-sm font-bold text-rent">Arrendar</h2>
        <p className="mt-2 text-xs text-ink-2">Renda estimada</p>
        <p className={`${numero} font-extrabold tracking-tight`}>{formatarEurosMes(p.renda_mensal)}</p>
        <p className="mt-2 text-xs text-ink-2">
          {rotuloRendas(p)}: <span className="font-bold text-ink">{formatarEuros(rendasNoHorizonte(p))}</span>
        </p>
      </section>
    </div>
  );
}

/** Gráfico «Valor estimado ao longo do tempo»: Vender = valor do imóvel; Arrendar = valor + rendas líquidas. */
export function GraficoProjecao({ pressupostos, resultado }: { pressupostos: Pressupostos; resultado: Resultado }) {
  const pontos = serieProjecao(pressupostos, resultado).map((p) => ({ ...p, rotulo: p.ano === 0 ? "Hoje" : `${p.ano}` }));
  const fim = pontos[pontos.length - 1];
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">Valor estimado ao longo do tempo</h2>
      <div
        role="img"
        aria-label={`Projeção a ${pressupostos.horizonte_anos} anos: vender chega a ${formatarEuros(fim?.vender)}; arrendar, com as rendas líquidas, a ${formatarEuros(fim?.arrendar)}.`}
        className="mt-3 h-64 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={pontos} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#e6e6e1" vertical={false} />
            <XAxis dataKey="rotulo" tick={{ fontSize: 11, fill: "#56615e" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#56615e" }} tickLine={false} axisLine={false} width={80} domain={["auto", "auto"]} tickFormatter={(v: number) => formatarEuros(v)} />
            <Tooltip formatter={(v, nome) => [formatarEuros(Number(v)), nome]} labelFormatter={(l) => (l === "Hoje" ? "Hoje" : `Ano ${l}`)} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="vender" name="Vender: valor do imóvel" stroke={VENDER} strokeWidth={2} dot={{ r: 3, fill: VENDER }} isAnimationActive={false} />
            <Line type="monotone" dataKey="arrendar" name="Arrendar: valor + rendas líquidas" stroke={ARRENDAR} strokeWidth={2} dot={{ r: 3, fill: ARRENDAR }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-ink-3">
        Valorização de {formatarPercentagem(pressupostos.valorizacao_anual)} ao ano
        {pressupostos.origem.valorizacao_anual ? ` (${pressupostos.origem.valorizacao_anual})` : ""}. Rendas líquidas de despesas, IMI, Selo e IRS (as «rendas brutas» dos cartões são antes destes custos).
      </p>
    </section>
  );
}

function Linha({ rotulo, valor, termo }: { rotulo: string; valor: ReactNode; termo?: ChaveTermo }) {
  return (
    <li className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
      <span className="text-ink-2">
        {termo ? (
          <Termo termo={termo} rotulo={rotulo}>
            {rotulo}
          </Termo>
        ) : (
          rotulo
        )}
      </span>
      <span className="text-right font-bold text-ink">{valor}</span>
    </li>
  );
}

/** «Indicadores principais»: o resumo de venda e de arrendamento, como na coluna da direita do PDF. */
export function IndicadoresPrincipais({ pressupostos: p, resultado: r }: { pressupostos: Pressupostos; resultado: Resultado }) {
  const { fim, ganho, fracao } = ganhoNoHorizonte(p);
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">Indicadores principais</h2>
      <div className="mt-3 rounded-lg bg-sell-soft p-4">
        <h3 className="text-sm font-bold text-sell">Venda</h3>
        <ul className="mt-1">
          <Linha rotulo={`Valor daqui a ${p.horizonte_anos} anos`} valor={formatarEuros(fim)} />
          <Linha rotulo="Ganho estimado" valor={formatarVariacao(ganho, null)} />
          <Linha rotulo="Valorização" valor={fracao == null ? "—" : formatarPercentagemSinal(fracao)} />
          <Linha rotulo="Horizonte" termo="horizonte" valor={`${p.horizonte_anos} anos`} />
        </ul>
      </div>
      <div className="mt-3 rounded-lg bg-rent-soft p-4">
        <h3 className="text-sm font-bold text-rent">Arrendamento</h3>
        <ul className="mt-1">
          <Linha rotulo="Renda mensal" termo="renda_mensal" valor={formatarEurosMes(p.renda_mensal)} />
          <Linha rotulo={`Rendas brutas (${p.horizonte_anos} anos)`} termo="ocupacao" valor={formatarEuros(rendasNoHorizonte(p))} />
          <Linha rotulo="TIR" termo="tir" valor={r.arrendar.tir == null ? "—" : `${formatarPercentagem(r.arrendar.tir)} ao ano`} />
          <Linha rotulo="VAL" termo="val" valor={formatarEuros(r.arrendar.val)} />
        </ul>
      </div>
    </section>
  );
}

/** Os três mosaicos do topo de «Cálculos financeiros» (PDF p. 8): VAL, TIR e Cash-on-Cash de arrendar. */
export function MosaicosIndicadores({ resultado: r, pressupostos: p }: { resultado: Resultado; pressupostos: Pressupostos }) {
  const a = r.arrendar;
  const mosaicos = [
    { rotulo: "VAL", termo: "val" as ChaveTermo, valor: formatarEuros(a.val), nota: a.val == null ? a.nao_aplicavel.val : `Arrendar ${p.horizonte_anos} anos e vender no fim, a valores de hoje (taxa de ${formatarPercentagem(p.taxa_desconto)})` },
    { rotulo: "TIR", termo: "tir" as ChaveTermo, valor: a.tir == null ? "—" : `${formatarPercentagem(a.tir)} ao ano`, nota: a.tir == null ? a.nao_aplicavel.tir : "Rendimento anual de arrendar" },
    { rotulo: "Cash-on-Cash", termo: "cash_on_cash" as ChaveTermo, valor: formatarPercentagem(a.cash_on_cash), nota: a.cash_on_cash == null ? a.nao_aplicavel.cash_on_cash : "Fluxo do 1.º ano sobre o valor líquido de hoje" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {mosaicos.map((m) => (
        <section key={m.rotulo} className="rounded-xl border border-line bg-background p-5">
          <h2 className="text-sm font-bold text-ink-2">
            <Termo termo={m.termo}>{m.rotulo}</Termo>
          </h2>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-rent">{m.valor}</p>
          {m.nota ? <p className="mt-1 text-xs text-ink-3">{m.nota}</p> : null}
        </section>
      ))}
    </div>
  );
}

/** Barras do fluxo de caixa de arrendar, ano a ano, sem a venda do último ano (essa está na tabela). */
export function GraficoFluxos({ resultado }: { resultado: Resultado }) {
  const pontos = rendasLiquidasPorAno(resultado).map((valor, i) => ({ ano: `Ano ${i + 1}`, valor }));
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">Fluxo de caixa anual de arrendar</h2>
      <p className="mt-1 text-xs text-ink-3">Rendas recebidas menos despesas, IMI, Selo e IRS. A venda no fim do horizonte está na tabela abaixo.</p>
      <div role="img" aria-label={`Fluxo de caixa anual de arrendar: ${pontos.map((p) => `${p.ano} ${formatarEuros(p.valor)}`).join("; ")}.`} className="mt-3 h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={pontos} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#e6e6e1" vertical={false} />
            <XAxis dataKey="ano" tick={{ fontSize: 11, fill: "#56615e" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#56615e" }} tickLine={false} axisLine={false} width={70} tickFormatter={(v: number) => formatarEuros(v)} />
            <Tooltip formatter={(v) => [formatarEuros(Number(v)), "Fluxo"]} />
            <Bar dataKey="valor" fill={ARRENDAR} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

/** Na Estimativa (PDF p. 5), antes de haver análise: o valor e as rendas no horizonte, só com os pressupostos. */
export function ProjecaoPressupostos({ pressupostos: p }: { pressupostos: Pressupostos }) {
  const { fim, ganho, fracao } = ganhoNoHorizonte(p);
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">Projeção a {p.horizonte_anos} anos (cenário central)</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-bold text-sell">Venda daqui a {p.horizonte_anos} anos</p>
          <p className="mt-1 text-xl font-extrabold">{formatarEuros(fim)}</p>
          <div className="mt-1">
            <ChipVariacao ganho={ganho} fracao={fracao} />
          </div>
        </div>
        <div>
          <p className="text-xs font-bold text-rent">{rotuloRendas(p)}</p>
          <p className="mt-1 text-xl font-extrabold">{formatarEuros(rendasNoHorizonte(p))}</p>
          <p className="mt-1 text-xs text-ink-2">A {formatarEurosMes(p.renda_mensal)}, antes de despesas e impostos.</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-ink-3">Com os pressupostos do passo ②: valor de {formatarEuros(p.valor_venda)} e valorização de {formatarPercentagem(p.valorizacao_anual)} ao ano.</p>
    </section>
  );
}
