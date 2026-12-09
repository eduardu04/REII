"use client";

// Os blocos da projeção, como no PDF de 21/11 (p. 6, 7 e 11): os dois cartões grandes, o gráfico
// «Valor estimado ao longo do tempo» e os «Indicadores principais». Os números vêm todos da análise.

import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatarEuros, formatarEurosMes, formatarPercentagem, formatarPercentagemSinal, formatarVariacao } from "@/lib/formato";
import { ganhoNoHorizonte, rendasLiquidasPorAno, rendasNoHorizonte, serieProjecao } from "@/lib/projecao";
import type { ChaveTermo } from "@/lib/glossario";
import type { Pressupostos, Resultado } from "@/lib/tipos";
import { Icone } from "./icone";
import { NumeroAnimado, useMenosMovimento } from "./numero-animado";
import { Termo } from "./termo";

const VENDER = "#b4532a";
const ARRENDAR = "#0f4c45";

/** «Rendas brutas em 5 anos (92 % de ocupação)»: o mesmo rótulo em todos os ecrãs. */
export const rotuloRendas = (p: Pressupostos) => `Rendas brutas em ${p.horizonte_anos} anos (${formatarPercentagem(p.ocupacao).replace(",00", "")} de ocupação)`;

/** O ganho em chip: verde se sobe, vermelho se desce. */
export function ChipVariacao({ ganho, fracao, base }: { ganho: number; fracao: number | null; /** Com o valor de hoje, o ganho anima-se (simulação). */ base?: number }) {
  return (
    <span className={`delta self-start ${ganho < 0 ? "neg" : "pos"}`}>
      <Icone nome={ganho < 0 ? "arrowdown" : "arrowup"} tamanho={16} />
      {base ? <NumeroAnimado valor={ganho} formatar={(g) => (g == null ? "—" : formatarVariacao(g, base > 0 ? g / base : null))} /> : formatarVariacao(ganho, fracao)}
    </span>
  );
}

/** Os dois cartões grandes (`.scen`): «Vender · Daqui a N anos» e «Arrendar · Renda estimada». */
export function CartoesProjecao({ pressupostos: p, resultado: r, compacto = false }: { pressupostos: Pressupostos; resultado: Resultado; compacto?: boolean }) {
  const { fim, ganho, fracao } = ganhoNoHorizonte(p);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="scen venda" aria-label="Vender">
        <h2 className="scen-head">
          <Icone nome="home" />
          Vender
        </h2>
        <span className="t-sm txt">Valor do imóvel daqui a {p.horizonte_anos} anos</span>
        <span className="n-l">
          <NumeroAnimado valor={fim} formatar={formatarEuros} />
        </span>
        <ChipVariacao ganho={ganho} fracao={fracao} base={p.valor_venda} />
        {!compacto ? (
          <span className="t-sm txt">
            Antes de custos de venda e impostos. Se vender hoje, recebe <NumeroAnimado valor={r.vender.valor_liquido} formatar={formatarEuros} /> líquidos.
          </span>
        ) : null}
      </section>
      <section className="scen arrendar" aria-label="Arrendar">
        <h2 className="scen-head">
          <Icone nome="coins" />
          Arrendar
        </h2>
        <span className="t-sm txt">Renda estimada</span>
        <span className="n-l">
          <NumeroAnimado valor={p.renda_mensal} formatar={formatarEurosMes} />
        </span>
        <span className="t-sm txt">
          {rotuloRendas(p)}:{" "}
          <b className="num">
            <NumeroAnimado valor={rendasNoHorizonte(p)} formatar={formatarEuros} />
          </b>
        </span>
      </section>
    </div>
  );
}

/** Gráfico «Valor estimado ao longo do tempo»: Vender = valor do imóvel; Arrendar = valor + rendas líquidas. */
export function GraficoProjecao({ pressupostos, resultado }: { pressupostos: Pressupostos; resultado: Resultado }) {
  // Na simulação as linhas passam suavemente para os valores novos (sem animação para quem pediu menos movimento).
  const animar = !useMenosMovimento();
  const pontos = serieProjecao(pressupostos, resultado).map((p) => ({ ...p, rotulo: p.ano === 0 ? "Hoje" : `${p.ano}` }));
  const fim = pontos[pontos.length - 1];
  return (
    <section className="card">
      <h2 className="card-title">Valor estimado ao longo do tempo</h2>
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
            <Line type="monotone" dataKey="vender" name="Vender: valor do imóvel" stroke={VENDER} strokeWidth={2} dot={{ r: 3, fill: VENDER }} isAnimationActive={animar} animationDuration={700} animationEasing="ease-out" />
            <Line type="monotone" dataKey="arrendar" name="Arrendar: valor + rendas líquidas" stroke={ARRENDAR} strokeWidth={2} dot={{ r: 3, fill: ARRENDAR }} isAnimationActive={animar} animationDuration={700} animationEasing="ease-out" />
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
    <div>
      <span>
        {termo ? (
          <Termo termo={termo} rotulo={rotulo}>
            {rotulo}
          </Termo>
        ) : (
          rotulo
        )}
      </span>
      <span>{valor}</span>
    </div>
  );
}

/** «Indicadores principais»: o resumo de venda e de arrendamento, como na coluna da direita do artefacto. */
export function IndicadoresPrincipais({ pressupostos: p, resultado: r }: { pressupostos: Pressupostos; resultado: Resultado }) {
  const { fim, ganho, fracao } = ganhoNoHorizonte(p);
  return (
    <section className="card flex flex-col gap-4">
      <h2 className="card-title">Indicadores principais</h2>
      <div className="scen venda !p-4">
        <h3 className="scen-head">
          <Icone nome="home" tamanho={16} />
          Venda
        </h3>
        <div className="dl">
          <Linha rotulo={`Valor daqui a ${p.horizonte_anos} anos`} valor={<NumeroAnimado valor={fim} formatar={formatarEuros} />} />
          <Linha rotulo="Ganho estimado" valor={<NumeroAnimado valor={ganho} formatar={(g) => (g == null ? "—" : formatarVariacao(g, null))} />} />
          <Linha rotulo="Valorização" valor={<NumeroAnimado valor={fracao} formatar={(f) => (f == null ? "—" : formatarPercentagemSinal(f))} />} />
          <Linha rotulo="Horizonte" termo="horizonte" valor={`${p.horizonte_anos} anos`} />
        </div>
      </div>
      <div className="scen arrendar !p-4">
        <h3 className="scen-head">
          <Icone nome="coins" tamanho={16} />
          Arrendamento
        </h3>
        <div className="dl">
          <Linha rotulo="Renda mensal" termo="renda_mensal" valor={<NumeroAnimado valor={p.renda_mensal} formatar={formatarEurosMes} />} />
          <Linha rotulo={`Rendas brutas (${p.horizonte_anos} anos)`} termo="ocupacao" valor={<NumeroAnimado valor={rendasNoHorizonte(p)} formatar={formatarEuros} />} />
          <Linha rotulo="TIR" termo="tir" valor={<NumeroAnimado valor={r.arrendar.tir} formatar={(t) => (t == null ? "—" : `${formatarPercentagem(t)} ao ano`)} />} />
          <Linha rotulo="VAL" termo="val" valor={<NumeroAnimado valor={r.arrendar.val} formatar={formatarEuros} />} />
        </div>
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
    // Mosaicos com 11rem no mínimo: passam a 2 ou 1 colunas quando o espaço não chega (tablet), em vez de a etiqueta sair do cartão.
    <div className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-6">
      {mosaicos.map((m) => (
        <section key={m.rotulo} className="card">
          <h2 className="kpi-label !font-semibold">
            <Termo termo={m.termo}>{m.rotulo}</Termo>
          </h2>
          <p className="n-m mt-1 c-primary">{m.valor}</p>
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
    <section className="card">
      <h2 className="card-title">Fluxo de caixa anual de arrendar</h2>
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

/** Na Estimativa, antes de haver análise: o valor e as rendas no horizonte, só com os pressupostos. */
export function ProjecaoPressupostos({ pressupostos: p }: { pressupostos: Pressupostos }) {
  const { fim, ganho, fracao } = ganhoNoHorizonte(p);
  return (
    <section className="card flex flex-col gap-4">
      <h2 className="card-title">Projeção a {p.horizonte_anos} anos (cenário central)</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="scen venda !p-4">
          <span className="scen-head">
            <Icone nome="home" tamanho={16} />
            Venda daqui a {p.horizonte_anos} anos
          </span>
          <span className="n-m">{formatarEuros(fim)}</span>
          <ChipVariacao ganho={ganho} fracao={fracao} />
        </div>
        <div className="scen arrendar !p-4">
          <span className="scen-head">
            <Icone nome="coins" tamanho={16} />
            {rotuloRendas(p)}
          </span>
          <span className="n-m">{formatarEuros(rendasNoHorizonte(p))}</span>
          <span className="t-sm txt">A {formatarEurosMes(p.renda_mensal)}, antes de despesas e impostos.</span>
        </div>
      </div>
      <p className="help">Com os pressupostos do passo ②: valor de {formatarEuros(p.valor_venda)} e valorização de {formatarPercentagem(p.valorizacao_anual)} ao ano.</p>
    </section>
  );
}
