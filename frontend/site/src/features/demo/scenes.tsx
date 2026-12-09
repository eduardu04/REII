"use client";

import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

import {
  avisos,
  contributos,
  demoImovel,
  eur,
  eurMes,
  estimativaRenda,
  estimativaVenda,
  num,
  origens,
  pct,
  pressupostosBase,
  pressupostosSimulados,
  resultadoBase,
  resultadoSimulado,
} from "./data";
import type { Estado } from "./engine";

/*
 * A app do REII recriada em código para a demonstração do site: a mesma barra lateral, a barra dos 4 passos
 * e os mesmos cartões de frontend/app. Cada ecrã («cena») tem um guião que o cursor segue (ver live-demo.tsx).
 * Os elementos que o cursor visita têm `data-demo="<id>"`.
 */

export type SceneId = "caracterizacao" | "pressupostos" | "estimativa" | "resultados" | "imoveis" | "mercado" | "relatorio" | "calculos";

export type DemoState = {
  freguesia: string;
  freguesiaAberta: boolean;
  tipologia: string | null;
  area: string;
  estado: Estado | null;
  destaque: string | null;
  horizonte: number;
  confirmar: boolean;
  creditos: number;
  valorizacao: string;
  aCalcular: boolean;
  simulado: boolean;
  explicacao: string;
  tipoMercado: "venda" | "renda";
  premido: string | null;
};

export const estadoInicial: DemoState = {
  freguesia: "",
  freguesiaAberta: false,
  tipologia: null,
  area: "",
  estado: null,
  destaque: null,
  horizonte: 5,
  confirmar: false,
  creditos: 64,
  valorizacao: "4,50",
  aCalcular: false,
  simulado: false,
  explicacao: "",
  tipoMercado: "venda",
  premido: null,
};

/** Um passo do guião do cursor. */
export type Step = {
  /** `data-demo` do elemento a que o cursor vai. */
  target?: string;
  click?: boolean;
  /** Escreve `text` no campo `key`, letra a letra (ou palavra a palavra). */
  type?: { key: "freguesia" | "area" | "valorizacao" | "explicacao"; text: string; by?: "char" | "word" };
  set?: Partial<DemoState>;
  /** Espera depois do passo, em ms. */
  wait?: number;
};

const r = resultadoBase;
const rs = resultadoSimulado;

export const textoExplicacao =
  `Com a valorização anual a 1 %, arrendar 5 anos e vender no fim tem um VAL de ${eur(rs.val)} face a vender hoje, ` +
  `que lhe daria ${eur(rs.valorLiquidoHoje)} líquidos. As rendas e a venda futura foram descontadas a ${pct(pressupostosBase.taxaDesconto, 2)}, ` +
  `a taxa de juro do crédito à habitação. A renda de equilíbrio é ${eurMes(rs.rendaEquilibrio ?? 0)}: abaixo dela, vender hoje compensa mais. ` +
  `O IMI e o IRS não entram porque faltam o VPT e o regime de IRS. Informativo; não é aconselhamento financeiro, jurídico ou fiscal.`;

/** O guião de cada cena e o estado com que acaba (para quem prefere menos movimento). */
export const scripts: Record<SceneId, { steps: Step[]; final: Partial<DemoState> }> = {
  caracterizacao: {
    steps: [
      { target: "freguesia", click: true, set: { freguesiaAberta: true }, wait: 200 },
      { type: { key: "freguesia", text: "Miseric" }, wait: 400 },
      { target: "opcao-misericordia", click: true, set: { freguesia: "Misericórdia", freguesiaAberta: false } },
      { target: "tip-T2", click: true, set: { tipologia: "T2" } },
      { target: "area", click: true, wait: 150 },
      { type: { key: "area", text: "78" } },
      { target: "estado-bom", click: true, set: { estado: "bom" } },
      { target: "continuar-1", click: true, wait: 900 },
    ],
    final: { freguesia: "Misericórdia", tipologia: "T2", area: "78", estado: "bom" },
  },
  pressupostos: {
    steps: [
      { target: "origem-valorVenda", set: { destaque: "valorVenda" }, wait: 1300 },
      { target: "origem-taxaDesconto", set: { destaque: "taxaDesconto" }, wait: 1300 },
      { target: "origem-valorizacaoAnual", set: { destaque: "valorizacaoAnual" }, wait: 1300 },
      { target: "horizonte-10", click: true, set: { horizonte: 10, destaque: null }, wait: 500 },
      { target: "horizonte-5", click: true, set: { horizonte: 5 }, wait: 500 },
      { target: "continuar-2", click: true, wait: 900 },
    ],
    final: {},
  },
  estimativa: {
    steps: [
      { target: "est-venda", set: { destaque: "venda" }, wait: 1400 },
      { target: "est-renda", set: { destaque: "renda" }, wait: 1400 },
      { target: "calcular", click: true, set: { destaque: null, confirmar: true }, wait: 600 },
      { target: "confirmar", click: true, set: { confirmar: false, creditos: 45 }, wait: 1000 },
    ],
    final: {},
  },
  resultados: {
    steps: [
      { target: "val-arrendar", set: { destaque: "val" }, wait: 1300 },
      { target: "equilibrio", set: { destaque: "equilibrio" }, wait: 1500 },
      { target: "sim-valorizacao", click: true, set: { valorizacao: "", destaque: null }, wait: 200 },
      { type: { key: "valorizacao", text: "1" }, set: { aCalcular: true }, wait: 700 },
      { set: { aCalcular: false, simulado: true }, wait: 300 },
      { target: "equilibrio", set: { destaque: "equilibrio" }, wait: 1600 },
      { target: "val-arrendar", set: { destaque: "val" }, wait: 1200 },
      { target: "explicar", click: true, set: { destaque: null }, wait: 300 },
      { type: { key: "explicacao", text: textoExplicacao, by: "word" }, wait: 2600 },
    ],
    final: { valorizacao: "1", simulado: true, explicacao: textoExplicacao },
  },
  imoveis: {
    steps: [
      { target: "imovel-card", set: { destaque: "imovel" }, wait: 1300 },
      { target: "imovel-valor", wait: 1100 },
      { target: "imovel-renda", wait: 1100 },
      { target: "ver-analise", click: true, wait: 1000 },
    ],
    final: {},
  },
  mercado: {
    steps: [
      { target: "linha-venda-3", set: { destaque: "linha-3" }, wait: 1200 },
      { target: "mediana", set: { destaque: "mediana" }, wait: 1300 },
      { target: "tab-renda", click: true, set: { tipoMercado: "renda", destaque: null }, wait: 600 },
      { target: "linha-renda-3", set: { destaque: "linha-3" }, wait: 1200 },
      { target: "mediana", set: { destaque: "mediana" }, wait: 1500 },
    ],
    final: { tipoMercado: "venda" },
  },
  relatorio: {
    steps: [
      { target: "rel-resumo", set: { destaque: "resumo" }, wait: 1500 },
      { target: "rel-fontes", set: { destaque: "fontes" }, wait: 1500 },
      { target: "rel-avisos", set: { destaque: "avisos" }, wait: 1400 },
      { target: "imprimir", click: true, set: { destaque: null }, wait: 1000 },
    ],
    final: {},
  },
  calculos: {
    steps: [
      { target: "fluxo-0", set: { destaque: "fluxo-0" }, wait: 1500 },
      { target: "fluxo-1", set: { destaque: "fluxo-1" }, wait: 1400 },
      { target: "fluxo-5", set: { destaque: "fluxo-5" }, wait: 1600 },
      { target: "ind-val", set: { destaque: "ind-val" }, wait: 1400 },
      { target: "ind-coc", set: { destaque: "ind-coc" }, wait: 1400 },
    ],
    final: {},
  },
};

/** Em que item da barra lateral fica cada cena. */
const NAV_ATIVO: Record<SceneId, string> = {
  caracterizacao: "Nova análise",
  pressupostos: "Nova análise",
  estimativa: "Nova análise",
  resultados: "Análises",
  calculos: "Análises",
  mercado: "Análises",
  imoveis: "Os meus imóveis",
  relatorio: "Relatórios",
};

// --- Peças da app -----------------------------------------------------------------------------------

const ICONES = {
  casa: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  mais: "M12 5v14M5 12h14",
  graficos: "M5 20V10M12 20V4M19 20v-7",
  documento: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  contribuir: "M12 20V8M7 12l5-5 5 5M5 20h14",
  creditos: "M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5",
  conta: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
};

const ITENS: { texto: string; icone: keyof typeof ICONES; separar?: boolean }[] = [
  { texto: "Os meus imóveis", icone: "casa" },
  { texto: "Nova análise", icone: "mais" },
  { texto: "Análises", icone: "graficos" },
  { texto: "Relatórios", icone: "documento" },
  { texto: "Contribuir", icone: "contribuir" },
  { texto: "Créditos", icone: "creditos", separar: true },
  { texto: "Conta", icone: "conta" },
];

function Barra({ scene, creditos }: { scene: SceneId; creditos: number }) {
  return (
    <aside className="w-[230px] shrink-0 border-r border-line bg-white px-3 py-6">
      <div className="mb-8 flex items-center gap-3 px-3">
        <Logo className="h-6 text-ink" />
        <span className="text-[10px] leading-tight font-semibold text-ink-2">
          Real Estate
          <br />
          Investment
          <br />
          Intelligence
        </span>
      </div>
      <nav className="flex flex-col gap-1">
        {ITENS.map((i) => {
          const ativo = NAV_ATIVO[scene] === i.texto;
          return (
            <span
              key={i.texto}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold",
                ativo ? "bg-rent-soft text-rent" : "text-ink-2",
                i.separar && "mt-4 rounded-t-none border-t border-line pt-4",
              )}
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d={ICONES[i.icone]} />
              </svg>
              <span className="flex-1">{i.texto}</span>
              {i.texto === "Créditos" && (
                <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-ink-2 tabular">{creditos} créditos</span>
              )}
            </span>
          );
        })}
      </nav>
    </aside>
  );
}

const PASSOS = ["Caracterização", "Pressupostos", "Estimativa de mercado", "Resultados"];

function Passos({ atual }: { atual: 1 | 2 | 3 | 4 }) {
  return (
    <ol className="mb-7 flex items-start">
      {PASSOS.map((nome, i) => {
        const n = i + 1;
        const feito = n < atual;
        const ativo = n === atual;
        return (
          <li key={nome} className="relative flex flex-1 flex-col items-center">
            {i > 0 && <span aria-hidden className={cn("absolute top-3.5 right-1/2 h-0.5 w-full", n <= atual ? "bg-rent" : "bg-line")} />}
            <span
              className={cn(
                "relative flex size-7 items-center justify-center rounded-full text-xs font-bold",
                feito || ativo ? "bg-rent text-white" : "border border-line bg-white text-ink-3",
              )}
            >
              {feito ? "✓" : n}
            </span>
            <span className={cn("relative mt-1.5 text-center text-xs leading-tight", ativo ? "font-bold text-ink" : "font-medium text-ink-2")}>{nome}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Cartão da app; com `on`, fica realçado (o cursor está a apontar para ele). */
function Cartao({ children, className, on, demo }: { children: ReactNode; className?: string; on?: boolean; demo?: string }) {
  return (
    <section
      data-demo={demo}
      className={cn(
        "rounded-xl border border-line bg-white p-5 transition-shadow duration-300",
        on && "shadow-[0_0_0_3px_rgb(15_76_69/0.18)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

function Botao({ children, demo, premido, secundario, className }: { children: ReactNode; demo?: string; premido?: boolean; secundario?: boolean; className?: string }) {
  return (
    <span
      data-demo={demo}
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-bold transition-transform duration-150",
        secundario ? "border border-line bg-white text-ink" : "bg-rent text-white",
        premido && "scale-95",
        className,
      )}
    >
      {children}
    </span>
  );
}

function Etiqueta({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("inline-flex rounded-full bg-rent-soft px-2.5 py-0.5 text-xs font-bold text-rent", className)}>{children}</p>;
}

function Titulo({ etiqueta, titulo, lead }: { etiqueta?: string; titulo: string; lead?: string }) {
  return (
    <div className="mb-6">
      {etiqueta && <Etiqueta>{etiqueta}</Etiqueta>}
      <h3 className="mt-2 text-[1.75rem] font-extrabold tracking-tight text-ink">{titulo}</h3>
      {lead && <p className="mt-1.5 text-sm text-ink-2">{lead}</p>}
    </div>
  );
}

function Fonte({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-xs text-ink-3">Fonte: {children}</p>;
}

function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold text-ink">{rotulo}</p>
      {children}
    </div>
  );
}

function Escolha({ on, children, demo }: { on: boolean; children: ReactNode; demo?: string }) {
  return (
    <span
      data-demo={demo}
      className={cn(
        "inline-flex h-10 min-w-12 items-center justify-center rounded-lg border px-3.5 text-sm font-semibold transition-colors duration-200",
        on ? "border-rent bg-rent text-white" : "border-line bg-white text-ink-2",
      )}
    >
      {children}
    </span>
  );
}

function Caixa({ children, demo, foco, className }: { children: ReactNode; demo?: string; foco?: boolean; className?: string }) {
  return (
    <span
      data-demo={demo}
      className={cn(
        "flex h-10 items-center rounded-lg border bg-white px-3 text-sm text-ink transition-colors",
        foco ? "border-rent ring-2 ring-rent/15" : "border-line",
        className,
      )}
    >
      {children}
    </span>
  );
}

function Linha({ rotulo, valor, on, demo, nota }: { rotulo: ReactNode; valor: ReactNode; on?: boolean; demo?: string; nota?: ReactNode }) {
  return (
    <li data-demo={demo} className={cn("flex items-baseline justify-between gap-4 rounded-md border-b border-black/5 px-1 py-2 transition-colors last:border-0", on && "bg-rent-soft")}>
      <span className="text-sm text-ink-2">{rotulo}</span>
      <span className="text-right">
        <span className="text-sm font-bold text-ink tabular">{valor}</span>
        {nota && <span className="block text-[11px] text-ink-3">{nota}</span>}
      </span>
    </li>
  );
}

// --- Cenas ------------------------------------------------------------------------------------------

type CenaProps = { s: DemoState; compact: boolean };

function Caracterizacao({ s, compact }: CenaProps) {
  const opcoes = ["Misericórdia", "Santa Maria Maior", "Estrela"].filter((o) => o.toLowerCase().startsWith(s.freguesia.toLowerCase()) || !s.freguesia);
  return (
    <>
      <Passos atual={1} />
      <Titulo etiqueta="Passo 1 de 4" titulo="Caracterização do imóvel" lead="Diga-nos onde fica e como é. Os campos com * são obrigatórios." />
      <div className={cn("grid gap-6", !compact && "grid-cols-[minmax(0,1fr)_17rem]")}>
        <Cartao className="space-y-5">
          <Campo rotulo="Freguesia *">
            <div className="relative">
              <Caixa demo="freguesia" foco={s.freguesiaAberta}>
                {s.freguesia || <span className="text-ink-3">Procure a freguesia</span>}
                {s.freguesiaAberta && <span className="ml-px h-4 w-px animate-pulse bg-ink" />}
              </Caixa>
              {s.freguesiaAberta && s.freguesia.length > 0 && (
                <ul className="absolute inset-x-0 top-11 z-10 rounded-lg border border-line bg-white p-1 shadow-lg">
                  {opcoes.map((o) => (
                    <li
                      key={o}
                      data-demo={o === "Misericórdia" ? "opcao-misericordia" : undefined}
                      className={cn("rounded-md px-3 py-2 text-sm", o === "Misericórdia" ? "bg-rent-soft font-semibold text-rent" : "text-ink-2")}
                    >
                      {o} <span className="font-normal text-ink-3">· Lisboa</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Campo>
          <Campo rotulo="Tipologia *">
            <div className="flex flex-wrap gap-2">
              {["T0", "T1", "T2", "T3", "T4+"].map((t) => (
                <Escolha key={t} demo={`tip-${t}`} on={s.tipologia === t}>
                  {t}
                </Escolha>
              ))}
            </div>
          </Campo>
          <Campo rotulo="Área útil (m²) *">
            <Caixa demo="area" foco={s.area.length > 0 && s.estado === null} className="w-40">
              {s.area || <span className="text-ink-3">Ex.: 80</span>}
              <span className="ml-auto text-ink-3">m²</span>
            </Caixa>
          </Campo>
          <Campo rotulo="Estado de conservação *">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["novo", "Novo"],
                  ["bom", "Bom"],
                  ["para_obras", "Para obras"],
                ] as const
              ).map(([v, t]) => (
                <Escolha key={v} demo={`estado-${v}`} on={s.estado === v}>
                  {t}
                </Escolha>
              ))}
            </div>
          </Campo>
          <div className="flex justify-end border-t border-line pt-4">
            <Botao demo="continuar-1" premido={s.premido === "continuar-1"}>
              Continuar para os pressupostos →
            </Botao>
          </div>
        </Cartao>
        {!compact && (
          <Cartao className="self-start">
            <p className="text-base font-bold">Resumo do imóvel</p>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ["Freguesia", s.freguesia && !s.freguesiaAberta ? `${s.freguesia}, Lisboa` : "—"],
                ["Tipologia", s.tipologia ?? "—"],
                ["Área", s.area ? `${s.area} m²` : "—"],
                ["Estado", s.estado ? { novo: "Novo", bom: "Bom", para_obras: "Para obras" }[s.estado] : "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-ink-2">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 rounded-lg bg-rent-soft p-3 text-xs leading-relaxed text-rent">
              O estado ajusta o valor: novo × 1,05; bom × 1,00; para obras × 0,85.
            </p>
          </Cartao>
        )}
      </div>
    </>
  );
}

const LINHAS_PRESSUPOSTOS: { chave: keyof typeof origens; rotulo: string; valor: string }[] = [
  { chave: "valorVenda", rotulo: "Valor de venda hoje", valor: eur(pressupostosBase.valorVenda) },
  { chave: "rendaMensal", rotulo: "Renda mensal", valor: eurMes(pressupostosBase.rendaMensal) },
  { chave: "taxaDesconto", rotulo: "Taxa de desconto (juro)", valor: pct(pressupostosBase.taxaDesconto, 2) },
  { chave: "valorizacaoAnual", rotulo: "Valorização anual", valor: pct(pressupostosBase.valorizacaoAnual, 2) },
  { chave: "ocupacao", rotulo: "Ocupação", valor: pct(pressupostosBase.ocupacao, 1) },
  { chave: "manutencaoAnual", rotulo: "Manutenção anual", valor: eur(pressupostosBase.manutencaoAnual) },
  { chave: "custosVendaPct", rotulo: "Custos de venda", valor: pct(pressupostosBase.custosVendaPct, 2) },
];

function Pressupostos({ s, compact }: CenaProps) {
  return (
    <>
      <Passos atual={2} />
      <Titulo etiqueta="Passo 2 de 4" titulo="Pressupostos" lead="Cada valor diz de onde vem. Pode mudar qualquer um: passa a «Indicado por si»." />
      <div className={cn("grid gap-6", !compact && "grid-cols-[minmax(0,1fr)_17rem]")}>
        <Cartao>
          <ul className="space-y-1">
            {LINHAS_PRESSUPOSTOS.map((l) => (
              <li
                key={l.chave}
                className={cn(
                  "grid items-center gap-x-4 gap-y-1 rounded-lg px-2 py-2 transition-colors",
                  compact ? "grid-cols-1" : "grid-cols-[11rem_8rem_1fr]",
                  s.destaque === l.chave && "bg-rent-soft",
                )}
              >
                <span className="text-sm font-semibold text-ink">{l.rotulo}</span>
                <Caixa className="h-9 justify-end font-semibold tabular">{l.valor}</Caixa>
                <span data-demo={`origem-${l.chave}`} className="text-xs text-ink-2">
                  {origens[l.chave]}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-line pt-4">
            <p className="mb-2 text-sm font-semibold">Horizonte da análise</p>
            <div className="flex gap-2">
              {[3, 5, 10, 15].map((h) => (
                <Escolha key={h} demo={`horizonte-${h}`} on={s.horizonte === h}>
                  {h} anos
                </Escolha>
              ))}
            </div>
          </div>
          <div className="mt-5 flex justify-end border-t border-line pt-4">
            <Botao demo="continuar-2">Continuar para a estimativa →</Botao>
          </div>
        </Cartao>
        {!compact && (
          <Cartao className="self-start">
            <p className="text-base font-bold">Dados fiscais (opcionais)</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-2">Sem eles, a análise avisa o que ficou de fora.</p>
            <dl className="mt-3 space-y-2.5 text-sm">
              {[
                ["Regime de IRS", "Não estimar"],
                ["Taxa marginal", "—"],
                ["VPT (para o IMI)", "—"],
                ["Valor e data de compra", "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-ink-2">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </Cartao>
        )}
      </div>
    </>
  );
}

function CartaoEstimativa({ tipo, on }: { tipo: "venda" | "renda"; on: boolean }) {
  const e = tipo === "venda" ? estimativaVenda : estimativaRenda;
  const f = tipo === "venda" ? eur : eurMes;
  return (
    <Cartao demo={`est-${tipo}`} on={on} className={tipo === "venda" ? "border-sell/25" : "border-rent/25"}>
      <p className={cn("text-base font-bold", tipo === "venda" ? "text-sell" : "text-rent")}>{tipo === "venda" ? "Venda" : "Renda"}</p>
      <p className="mt-2 text-[1.9rem] font-extrabold tracking-tight tabular">{f(e.mediana)}</p>
      <p className="mt-1 text-sm text-ink-2">
        Intervalo: {f(e.minimo)} a {f(e.maximo)}
      </p>
      <p className="mt-3 rounded-lg bg-surface px-3 py-2 text-xs leading-relaxed text-ink-2">
        {num(Math.round(e.eurM2Mediana * 10) / 10)} €/m² (mediana) × {demoImovel.area} m² × 1,00 (bom)
      </p>
      <Fonte>
        Contributos REII (n={e.n}) · últimos 24 meses
      </Fonte>
    </Cartao>
  );
}

function Estimativa({ s, compact }: CenaProps) {
  return (
    <>
      <Passos atual={3} />
      <Titulo etiqueta="Passo 3 de 4" titulo="Estimativa de mercado" lead={`${demoImovel.tipologia} · ${demoImovel.area} m² · ${demoImovel.freguesia}, Lisboa. A estimativa de mercado é grátis.`} />
      <div className={cn("grid gap-4", !compact && "grid-cols-2")}>
        <CartaoEstimativa tipo="venda" on={s.destaque === "venda"} />
        <CartaoEstimativa tipo="renda" on={s.destaque === "renda"} />
      </div>
      <p className="mt-4 text-xs leading-relaxed text-ink-3">
        Com 5 ou mais contributos válidos, o valor é a mediana e o intervalo vai do 1.º ao 3.º quartil. Com menos, usa-se o INE e aparece «dados insuficientes».
      </p>
      <div className="relative mt-5 flex justify-end">
        <Botao demo="calcular">Calcular análise (19 créditos)</Botao>
        {s.confirmar && (
          <div className="absolute right-0 bottom-12 z-10 w-80 rounded-xl border border-line bg-white p-4 shadow-xl">
            <p className="text-sm font-bold">Gastar 19 créditos?</p>
            <p className="mt-1 text-xs text-ink-2">Saldo atual: {s.creditos} créditos. Fica com {s.creditos - 19}.</p>
            <div className="mt-3 flex justify-end gap-2">
              <Botao secundario>Cancelar</Botao>
              <Botao demo="confirmar">Confirmar</Botao>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Resultados({ s, compact }: CenaProps) {
  const res = s.simulado ? rs : r;
  const p = s.simulado ? pressupostosSimulados : pressupostosBase;
  return (
    <>
      <Passos atual={4} />
      <Titulo etiqueta="Resultados da análise" titulo={`Projeção do seu imóvel a ${p.horizonteAnos} anos`} lead="Os dois caminhos, lado a lado. A IA explica cada número; a decisão é sua." />
      {s.simulado && (
        <p className="mb-4 rounded-lg border border-sell/30 bg-sell-soft px-4 py-2.5 text-sm font-semibold text-sell">
          Simulação: estes valores não estão guardados. A análise guardada mantém-se igual.
        </p>
      )}
      <div className={cn("grid gap-5", !compact && "grid-cols-[minmax(0,1fr)_17rem]")}>
        <div className="space-y-5">
          <div className={cn("grid gap-4", !compact && "grid-cols-2")}>
            <Cartao className="border-sell/20 bg-sell-soft">
              <p className="text-lg font-bold text-sell">Vender hoje</p>
              <ul className="mt-1">
                <Linha rotulo="Valor líquido hoje" valor={eur(res.valorLiquidoHoje)} />
                <Linha rotulo="VAL e TIR" valor="Não aplicável" nota="É o ponto de comparação" />
                <Linha rotulo={`Valor daqui a ${p.horizonteAnos} anos`} valor={eur(res.valorNoFim)} />
              </ul>
            </Cartao>
            <Cartao className="border-rent/20 bg-rent-soft">
              <p className="text-lg font-bold text-rent">Arrendar {p.horizonteAnos} anos</p>
              <ul className="mt-1">
                <Linha demo="val-arrendar" on={s.destaque === "val"} rotulo="VAL" valor={eur(res.val)} />
                <Linha rotulo="TIR" valor={pct(res.tir)} />
                <Linha rotulo="Cash-on-Cash" valor={pct(res.cashOnCash)} />
                <Linha rotulo="DSCR" valor="Não aplicável" nota="Sem crédito à habitação indicado" />
              </ul>
            </Cartao>
          </div>
          <Cartao>
            <p className="text-base font-bold">Cenários de arrendar</p>
            <p className="mt-1 mb-2 text-xs text-ink-3">O conservador e o otimista mudam a valorização anual e a ocupação em 1 ponto.</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-3">
                  <th className="py-1.5 font-semibold">Cenário</th>
                  <th className="py-1.5 text-right font-semibold">VAL</th>
                  <th className="py-1.5 text-right font-semibold">TIR</th>
                </tr>
              </thead>
              <tbody>
                {res.cenarios.map((c) => (
                  <tr key={c.nome} className="border-b border-line last:border-0">
                    <th className="py-1.5 text-left font-semibold capitalize">{c.nome}</th>
                    <td className="py-1.5 text-right tabular">{eur(c.val)}</td>
                    <td className="py-1.5 text-right tabular">{pct(c.tir)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>
          <Cartao>
            <div className="flex items-center justify-between gap-3">
              <p className="text-base font-bold">Explicação</p>
              <Botao demo="explicar" secundario className="h-8 text-xs">
                Explicar estes números
              </Botao>
            </div>
            <p className="mt-2 min-h-[4.5rem] text-sm leading-relaxed text-ink-2">
              {s.explicacao || <span className="text-ink-3">A IA explica os números do motor em linguagem simples. Não os calcula nem recomenda.</span>}
            </p>
            {s.explicacao && <p className="mt-2 text-[11px] text-ink-3">Texto de demonstração, escrito no estilo da explicação da app.</p>}
          </Cartao>
        </div>
        <div className="space-y-5">
          <Cartao demo="equilibrio" on={s.destaque === "equilibrio"}>
            <p className="text-base font-bold">Renda de equilíbrio</p>
            {res.rendaEquilibrio !== null ? (
              <>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-rent tabular">{eurMes(res.rendaEquilibrio)}</p>
                <p className="mt-1 text-sm text-ink-2">Com estes pressupostos, se a renda ficar abaixo deste valor, vender compensa mais do que arrendar.</p>
              </>
            ) : (
              <p className="mt-2 text-sm text-ink-2">{res.semEquilibrio}</p>
            )}
          </Cartao>
          <Cartao>
            <p className="text-base font-bold">Simular</p>
            <p className="mt-1 text-xs text-ink-2">Mude um pressuposto. Não gasta créditos nem fica guardado.</p>
            <div className="mt-3 space-y-3">
              <Campo rotulo="Valorização anual (%)">
                <Caixa demo="sim-valorizacao" foco={s.valorizacao !== "4,50" && !s.simulado} className="justify-between tabular">
                  {s.valorizacao || <span className="text-ink-3"> </span>}
                  <span className="text-xs text-ink-3">{s.aCalcular ? "a calcular…" : "%"}</span>
                </Caixa>
              </Campo>
              <Campo rotulo="Ocupação (%)">
                <Caixa className="justify-between tabular">
                  94,00 <span className="text-xs text-ink-3">%</span>
                </Caixa>
              </Campo>
            </div>
          </Cartao>
          <Cartao className="bg-surface">
            <p className="text-base font-bold">Avisos</p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-ink-2">
              {avisos.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </Cartao>
        </div>
      </div>
    </>
  );
}

function Imoveis({ s, compact }: CenaProps) {
  return (
    <>
      <Titulo titulo="Os meus imóveis" lead="Acompanhe, analise e compare as opções de venda ou arrendamento." />
      <div className={cn("grid gap-4", !compact && "grid-cols-[minmax(0,1fr)_17rem]")}>
        <Cartao demo="imovel-card" on={s.destaque === "imovel"}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-lg font-bold">
                {demoImovel.tipologia} · {demoImovel.freguesia}
              </p>
              <p className="text-sm text-ink-2">
                {demoImovel.area} m² · Bom · Lisboa
              </p>
            </div>
            <Etiqueta>Última análise: dez 2026</Etiqueta>
          </div>
          <div className={cn("mt-4 grid gap-3", !compact && "grid-cols-2")}>
            <div data-demo="imovel-valor" className="rounded-lg bg-sell-soft p-4">
              <p className="text-xs font-bold text-sell">Vender</p>
              <p className="mt-1 text-xs text-ink-2">Valor daqui a {pressupostosBase.horizonteAnos} anos</p>
              <p className="mt-0.5 text-xl font-extrabold tabular">{eur(r.valorNoFim)}</p>
              <p className="mt-1 text-xs text-ink-2">Se vender hoje: {eur(r.valorLiquidoHoje)} líquidos</p>
            </div>
            <div data-demo="imovel-renda" className="rounded-lg bg-rent-soft p-4">
              <p className="text-xs font-bold text-rent">Arrendar</p>
              <p className="mt-1 text-xs text-ink-2">Renda estimada</p>
              <p className="mt-0.5 text-xl font-extrabold tabular">{eurMes(pressupostosBase.rendaMensal)}</p>
              <p className="mt-1 text-xs text-ink-2">VAL de arrendar: {eur(r.val)}</p>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Botao secundario>Nova análise</Botao>
            <Botao demo="ver-analise">Ver análise →</Botao>
          </div>
        </Cartao>
        {!compact && (
          <Cartao className="self-start">
            <p className="text-base font-bold">A sua conta</p>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ["Imóveis", "1"],
                ["Análises guardadas", "1"],
                ["Créditos", `${s.creditos}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-ink-2">{k}</dt>
                  <dd className="font-semibold tabular">{v}</dd>
                </div>
              ))}
            </dl>
          </Cartao>
        )}
      </div>
    </>
  );
}

function Mercado({ s }: CenaProps) {
  const tipo = s.tipoMercado;
  const lista = contributos[tipo];
  const e = tipo === "venda" ? estimativaVenda : estimativaRenda;
  return (
    <>
      <Titulo etiqueta="Detalhes da análise" titulo="Mercado comparativo" lead="Os contributos válidos da freguesia que sustentam a estimativa." />
      <div className="mb-4 flex gap-2">
        <Escolha demo="tab-venda" on={tipo === "venda"}>
          Venda
        </Escolha>
        <Escolha demo="tab-renda" on={tipo === "renda"}>
          Renda
        </Escolha>
      </div>
      <Cartao>
        <p className="text-base font-bold">Contributos da freguesia · {demoImovel.freguesia}</p>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-3">
              <th className="py-1.5 font-semibold">Data</th>
              <th className="py-1.5 text-right font-semibold">Área</th>
              <th className="py-1.5 text-right font-semibold">{tipo === "venda" ? "Preço" : "Renda"}</th>
              <th className="py-1.5 text-right font-semibold">€/m²</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((c, i) => (
              <tr
                key={`${tipo}-${i}`}
                data-demo={`linha-${tipo}-${i}`}
                className={cn("border-b border-line transition-colors last:border-0", s.destaque === `linha-${i}` && "bg-rent-soft")}
              >
                <td className="py-1.5">{c.data}</td>
                <td className="py-1.5 text-right tabular">{c.area} m²</td>
                <td className="py-1.5 text-right tabular">{tipo === "venda" ? eur(c.area * c.eurM2) : eurMes(c.area * c.eurM2)}</td>
                <td className="py-1.5 text-right tabular">{num(c.eurM2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div data-demo="mediana" className={cn("mt-4 rounded-lg bg-surface p-3 text-sm transition-colors", s.destaque === "mediana" && "bg-rent-soft")}>
          <b>Mediana: {num(e.eurM2Mediana)} €/m²</b> · {e.n} contributos válidos (5 ou mais: contam). Intervalo do 1.º ao 3.º quartil.
        </div>
        <Fonte>Contributos REII · últimos 24 meses · com menos de 5, a referência é o INE</Fonte>
      </Cartao>
    </>
  );
}

function Relatorio({ s, compact }: CenaProps) {
  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-4">
        <Titulo etiqueta="Relatório" titulo={`${demoImovel.tipologia} · ${demoImovel.freguesia}`} lead="A análise toda numa página, para ler ou imprimir." />
        <Botao demo="imprimir" secundario premido={s.premido === "imprimir"}>
          Imprimir
        </Botao>
      </div>
      <div className={cn("grid gap-4", !compact && "grid-cols-2")}>
        <Cartao demo="rel-resumo" on={s.destaque === "resumo"}>
          <p className="text-base font-bold">O que os números mostram</p>
          <ul className="mt-2 space-y-2 text-sm leading-relaxed text-ink-2">
            <li>Vender hoje dá {eur(r.valorLiquidoHoje)} líquidos, depois de {pct(pressupostosBase.custosVendaPct, 2)} de custos de venda.</li>
            <li>
              Arrendar 5 anos e vender no fim tem um VAL de {eur(r.val)} e uma TIR de {pct(r.tir)}.
            </li>
            <li>{r.semEquilibrio}.</li>
          </ul>
        </Cartao>
        <Cartao demo="rel-fontes" on={s.destaque === "fontes"}>
          <p className="text-base font-bold">Fontes e pressupostos</p>
          <ul className="mt-2 space-y-1.5 text-xs text-ink-2">
            {LINHAS_PRESSUPOSTOS.slice(0, 5).map((l) => (
              <li key={l.chave} className="flex justify-between gap-3">
                <span>{l.rotulo}</span>
                <span className="text-right text-ink">{origens[l.chave]}</span>
              </li>
            ))}
          </ul>
        </Cartao>
        <Cartao demo="rel-avisos" on={s.destaque === "avisos"} className={cn("bg-surface", !compact && "col-span-2")}>
          <p className="text-base font-bold">O que ficou de fora</p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-ink-2">
            {avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-3">Informativo; não é aconselhamento financeiro, jurídico ou fiscal.</p>
        </Cartao>
      </div>
    </>
  );
}

function Calculos({ s, compact }: CenaProps) {
  const p = pressupostosBase;
  const receita = p.rendaMensal * 12 * p.ocupacao;
  const linhas = r.fluxos.map((f, t) => {
    if (t === 0) return { t, texto: "Deixa de receber a venda líquida de hoje", f };
    const despesas = p.manutencaoAnual + (t === 1 ? p.rendaMensal * 0.1 : 0);
    const extra = t === p.horizonteAnos ? " + venda no fim, já com custos" : "";
    return { t, texto: `Rendas ${eur(receita)} − despesas ${eur(despesas)}${t === 1 ? " (com o Selo)" : ""}${extra}`, f };
  });
  return (
    <>
      <Titulo etiqueta="Detalhes da análise" titulo="Cálculos financeiros" lead="Como chegámos aos valores: os fluxos de cada ano e os indicadores." />
      <div className={cn("grid gap-5", !compact && "grid-cols-[minmax(0,1fr)_16rem]")}>
        <Cartao>
          <p className="text-base font-bold">Fluxos de arrendar, ano a ano</p>
          <ul className="mt-2">
            {linhas.map((l) => (
              <Linha
                key={l.t}
                demo={`fluxo-${l.t}`}
                on={s.destaque === `fluxo-${l.t}`}
                rotulo={
                  <>
                    <b className="mr-2 text-ink">Ano {l.t}</b>
                    {l.texto}
                  </>
                }
                valor={eur(l.f)}
              />
            ))}
          </ul>
          <Fonte>Motor financeiro REII · sem dados fiscais, o IMI e o IRS não entram</Fonte>
        </Cartao>
        <div className="space-y-4">
          <Cartao demo="ind-val" on={s.destaque === "ind-val"}>
            <p className="text-xs text-ink-2">VAL, a {pct(p.taxaDesconto, 2)}</p>
            <p className="mt-1 text-2xl font-extrabold tabular">{eur(r.val)}</p>
            <p className="mt-1 text-xs text-ink-3">Soma dos fluxos descontados (BPstat)</p>
          </Cartao>
          <Cartao>
            <p className="text-xs text-ink-2">TIR</p>
            <p className="mt-1 text-2xl font-extrabold tabular">{pct(r.tir)}</p>
            <p className="mt-1 text-xs text-ink-3">A taxa com VAL = 0</p>
          </Cartao>
          <Cartao demo="ind-coc" on={s.destaque === "ind-coc"}>
            <p className="text-xs text-ink-2">Cash-on-Cash</p>
            <p className="mt-1 text-2xl font-extrabold tabular">{pct(r.cashOnCash)}</p>
            <p className="mt-1 text-xs text-ink-3">Fluxo do ano 1 ÷ venda líquida de hoje</p>
          </Cartao>
        </div>
      </div>
    </>
  );
}

const CENAS: Record<SceneId, (p: CenaProps) => ReactNode> = {
  caracterizacao: Caracterizacao,
  pressupostos: Pressupostos,
  estimativa: Estimativa,
  resultados: Resultados,
  imoveis: Imoveis,
  mercado: Mercado,
  relatorio: Relatorio,
  calculos: Calculos,
};

/** A app recriada: barra lateral (só em ecrãs largos), faixa de demonstração e a cena. */
export function DemoApp({ scene, s, compact, scrollRef }: { scene: SceneId; s: DemoState; compact: boolean; scrollRef: React.Ref<HTMLDivElement> }) {
  const Cena = CENAS[scene];
  return (
    <div className="flex h-full bg-white text-left font-sans text-ink">
      {!compact && <Barra scene={scene} creditos={s.creditos} />}
      <div className="flex min-w-0 flex-1 flex-col bg-cream">
        <div className="bg-sell-soft px-4 py-1.5 text-center text-xs font-semibold text-sell">Valores de demonstração</div>
        <div ref={scrollRef} className={cn("min-h-0 flex-1 overflow-hidden", compact ? "px-5 py-5" : "px-8 py-7")}>
          <Cena s={s} compact={compact} />
        </div>
      </div>
    </div>
  );
}
