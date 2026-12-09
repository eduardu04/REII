/**
 * Dados da demonstração animada (a app recriada no site). São VALORES DE DEMONSTRAÇÃO: seguem o imóvel do
 * guião da demo (T2 de 78 m² em Misericórdia, estado bom) e os valores de exemplo da app em desenvolvimento
 * (frontend/app/src/lib/exemplo). Não são estimativas reais. As contas seguem as regras do motor (./engine).
 */
import { analisar, estimar, type Pressupostos } from "./engine";

export const demoImovel = {
  freguesia: "Misericórdia",
  concelho: "Lisboa",
  tipologia: "T2",
  area: 78,
  estado: "bom" as const,
};

type Contributo = { area: number; eurM2: number; data: string };

/** Contributos válidos da freguesia (de demonstração): 6 de venda e 7 de renda, todos dos últimos 24 meses. */
export const contributos: { venda: Contributo[]; renda: Contributo[] } = {
  venda: [
    { area: 72, eurM2: 6200, data: "mar 2025" },
    { area: 85, eurM2: 6550, data: "jun 2025" },
    { area: 64, eurM2: 6700, data: "set 2025" },
    { area: 90, eurM2: 6900, data: "dez 2025" },
    { area: 78, eurM2: 7150, data: "abr 2026" },
    { area: 70, eurM2: 7400, data: "ago 2026" },
  ],
  renda: [
    { area: 80, eurM2: 19.5, data: "jan 2025" },
    { area: 66, eurM2: 21.2, data: "mai 2025" },
    { area: 75, eurM2: 22.6, data: "out 2025" },
    { area: 70, eurM2: 23.8, data: "jan 2026" },
    { area: 92, eurM2: 24.9, data: "mar 2026" },
    { area: 60, eurM2: 26.1, data: "jun 2026" },
    { area: 74, eurM2: 28.0, data: "set 2026" },
  ],
};

/** Quartis pelo método «inclusive» (Python `statistics.quantiles(..., method="inclusive")`, `QUARTILE.INC`). */
function quartil(valores: number[], k: 1 | 2 | 3): number {
  const v = [...valores].sort((a, b) => a - b);
  const pos = ((v.length - 1) * k) / 4;
  const i = Math.floor(pos);
  return v[i] + (v[Math.min(i + 1, v.length - 1)] - v[i]) * (pos - i);
}

function estimativa(tipo: "venda" | "renda") {
  const eurM2 = contributos[tipo].map((c) => c.eurM2);
  const { area, estado } = demoImovel;
  return {
    eurM2Mediana: quartil(eurM2, 2),
    mediana: estimar(quartil(eurM2, 2), area, estado),
    minimo: estimar(quartil(eurM2, 1), area, estado),
    maximo: estimar(quartil(eurM2, 3), area, estado),
    n: eurM2.length,
  };
}

export const estimativaVenda = estimativa("venda");
export const estimativaRenda = estimativa("renda");

export const pressupostosBase: Pressupostos = {
  valorVenda: estimativaVenda.mediana,
  rendaMensal: estimativaRenda.mediana,
  manutencaoAnual: 9 * demoImovel.area,
  condominioMensal: 0,
  taxaDesconto: 0.0375,
  valorizacaoAnual: 0.045,
  custosVendaPct: 0.0615,
  ocupacao: 0.94,
  horizonteAnos: 5,
};

/** A simulação que o cursor faz no passo ④: a valorização anual a 1 % (como no guião da demo). */
export const pressupostosSimulados: Pressupostos = { ...pressupostosBase, valorizacaoAnual: 0.01 };

export const resultadoBase = analisar(pressupostosBase);
export const resultadoSimulado = analisar(pressupostosSimulados);

export const origens = {
  valorVenda: `Contributos REII (n=${estimativaVenda.n}), últimos 24 meses`,
  rendaMensal: `Contributos REII (n=${estimativaRenda.n}), últimos 24 meses`,
  taxaDesconto: "BPstat, série 12904069",
  valorizacaoAnual: "INE 0012234: crescimento médio anual em 5 anos",
  ocupacao: "Valor por omissão do REII",
  manutencaoAnual: "9 €/m² por ano",
  custosVendaPct: "Comissão de 5 % + IVA de 23 %",
  horizonteAnos: "Valor por omissão do REII",
};

export const avisos = [
  "IMI não incluído: indique o VPT",
  "Mais-valias sem estimativa de IRS: indique o valor e a data de compra",
  "IRS sobre rendas não estimado: escolha o regime",
];

// --- Formatação pt-PT (espaço fino nos milhares, como a app) -------------------------------------

const nf0 = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 0, useGrouping: "always" });
const nf1 = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const nbsp = (s: string) => s.replace(/\s/g, " ");
export const eur = (n: number) => nbsp(`${nf0.format(Math.round(n))} €`);
export const eurMes = (n: number) => nbsp(`${nf0.format(Math.round(n))} €/mês`);
export const pct = (f: number | null, casas: 1 | 2 = 1) => (f === null ? "—" : nbsp(`${(casas === 1 ? nf1 : nf2).format(f * 100)} %`));
export const num = (n: number) => nbsp(nf0.format(n));
