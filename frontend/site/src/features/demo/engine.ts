/**
 * Cópia, só para a demonstração do site, das regras do motor da REII (docs/motor.md;
 * backend/app/estimate.py e backend/app/finance.py). Não é o motor: o motor corre no backend.
 * Serve para os números da demo animada serem coerentes entre si quando o cursor muda um pressuposto.
 *
 * Simplificação da demo: sem dados fiscais (sem VPT, sem valor de compra, regime de IRS por escolher),
 * por isso o IMI, o IRS e as mais-valias não entram, como no motor quando faltam esses dados.
 * O Imposto do Selo do contrato (10 % de uma renda) entra no ano 1, como no motor.
 */

export const FATOR_ESTADO = { novo: 1.05, bom: 1, para_obras: 0.85 } as const;
export type Estado = keyof typeof FATOR_ESTADO;

const SELO_ARRENDAMENTO = 0.1;
const DELTA_CENARIOS = 0.01;
const LIMITES_OCUPACAO: [number, number] = [0.5, 1];
const LIMITES_VALORIZACAO: [number, number] = [-0.1, 0.2];

export type Pressupostos = {
  valorVenda: number;
  rendaMensal: number;
  manutencaoAnual: number;
  condominioMensal: number;
  taxaDesconto: number;
  valorizacaoAnual: number;
  custosVendaPct: number;
  ocupacao: number;
  horizonteAnos: number;
};

export type Cenario = { nome: "conservador" | "central" | "otimista"; val: number; tir: number | null };

export type Resultado = {
  valorLiquidoHoje: number;
  val: number;
  tir: number | null;
  cashOnCash: number;
  fluxos: number[];
  valorNoFim: number;
  rendaEquilibrio: number | null;
  semEquilibrio: string | null;
  cenarios: Cenario[];
};

/** Mediana do €/m² × fator do estado × área (estimate.py, `estimar_imovel`). */
export const estimar = (eurM2: number, area: number, estado: Estado) => eurM2 * FATOR_ESTADO[estado] * area;

export function npv(rate: number, flows: number[]): number {
  return flows.reduce((s, cf, t) => s + cf / (1 + rate) ** t, 0);
}

export function irr(flows: number[], lo = -0.99, hi = 1, tol = 1e-7): number | null {
  let fLo = npv(lo, flows);
  const fHi = npv(hi, flows);
  if (fLo * fHi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npv(mid, flows);
    if (Math.abs(fMid) < tol) return mid;
    if (fLo * fMid < 0) hi = mid;
    else [lo, fLo] = [mid, fMid];
  }
  return (lo + hi) / 2;
}

const limitar = (v: number, [a, b]: [number, number]) => Math.min(Math.max(v, a), b);

const valorNoFim = (p: Pressupostos) => p.valorVenda * (1 + p.valorizacaoAnual) ** p.horizonteAnos;

function fluxosArrendar(p: Pressupostos, investimento: number): number[] {
  const selo = p.rendaMensal * SELO_ARRENDAMENTO;
  const fluxos = [-investimento];
  for (let t = 1; t <= p.horizonteAnos; t++) {
    const receita = p.rendaMensal * 12 * p.ocupacao;
    const despesas = p.manutencaoAnual + p.condominioMensal * 12 + (t === 1 ? selo : 0);
    fluxos.push(receita - despesas);
  }
  fluxos[fluxos.length - 1] += valorNoFim(p) * (1 - p.custosVendaPct);
  return fluxos;
}

function rendaEquilibrio(p: Pressupostos, investimento: number): { renda: number | null; motivo: string | null } {
  const val = (renda: number) => npv(p.taxaDesconto, fluxosArrendar({ ...p, rendaMensal: renda }, investimento));
  let lo = 0;
  let hi = 5 * p.rendaMensal;
  let fLo = val(lo);
  const fHi = val(hi);
  if (Math.abs(fLo) < 1) return { renda: lo, motivo: null };
  if (Math.abs(fHi) < 1) return { renda: hi, motivo: null };
  if (fLo > 0 === fHi > 0) {
    return {
      renda: null,
      motivo:
        fLo > 0
          ? "Sem renda de equilíbrio: arrendar tem VAL positivo mesmo com 0 €/mês de renda"
          : `Sem renda de equilíbrio: nem com ${Math.round(hi).toLocaleString("pt-PT")} €/mês o VAL de arrendar chega a 0`,
    };
  }
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fMid = val(mid);
    if (Math.abs(fMid) < 1) return { renda: mid, motivo: null };
    if (fMid > 0 === fLo > 0) [lo, fLo] = [mid, fMid];
    else hi = mid;
  }
  return { renda: (lo + hi) / 2, motivo: null };
}

/** Vender hoje vs arrendar N anos e vender no fim (finance.py, `analisar`), sem dados fiscais. */
export function analisar(p: Pressupostos): Resultado {
  const liquidoHoje = p.valorVenda * (1 - p.custosVendaPct);
  const fluxos = fluxosArrendar(p, liquidoHoje);
  const eq = rendaEquilibrio(p, liquidoHoje);
  const cenarios: Cenario[] = (
    [
      ["conservador", -DELTA_CENARIOS],
      ["central", 0],
      ["otimista", DELTA_CENARIOS],
    ] as const
  ).map(([nome, d]) => {
    const q = { ...p, valorizacaoAnual: limitar(p.valorizacaoAnual + d, LIMITES_VALORIZACAO), ocupacao: limitar(p.ocupacao + d, LIMITES_OCUPACAO) };
    const f = fluxosArrendar(q, liquidoHoje);
    return { nome, val: npv(q.taxaDesconto, f), tir: irr(f) };
  });
  return {
    valorLiquidoHoje: liquidoHoje,
    val: npv(p.taxaDesconto, fluxos),
    tir: irr(fluxos),
    cashOnCash: fluxos[1] / liquidoHoje,
    fluxos,
    valorNoFim: valorNoFim(p),
    rendaEquilibrio: eq.renda,
    semEquilibrio: eq.motivo,
    cenarios,
  };
}
