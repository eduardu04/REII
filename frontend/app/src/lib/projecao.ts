// A projeção ano a ano que os ecrãs do PDF mostram (Os meus imóveis, Resultados, Detalhes, Relatório).
// Usa só números da análise: os pressupostos e os fluxos que o motor devolve. Nada aqui é fixo.
import type { Pressupostos, Resultado } from "./tipos";

/** O valor do imóvel daqui a `anos`: a mesma conta do motor (`_valor_no_fim` em backend/app/finance.py). */
export const valorDaquiA = (p: Pressupostos, anos: number) => p.valor_venda * (1 + p.valorizacao_anual) ** anos;

/** O que o imóvel ganha até ao fim do horizonte, em euros e em fração do valor de hoje. */
export function ganhoNoHorizonte(p: Pressupostos) {
  const fim = valorDaquiA(p, p.horizonte_anos);
  const ganho = fim - p.valor_venda;
  return { fim, ganho, fracao: p.valor_venda > 0 ? ganho / p.valor_venda : null };
}

/** Rendas recebidas no horizonte, com a ocupação dos pressupostos (a receita do motor: renda × 12 × ocupação). */
export const rendasNoHorizonte = (p: Pressupostos) => p.renda_mensal * 12 * p.ocupacao * p.horizonte_anos;

/**
 * As rendas líquidas de cada ano (depois de despesas, IMI, Selo e IRS), tiradas dos fluxos de arrendar.
 * `fluxos[0]` é o investimento e o último ano inclui a venda no fim: esse ano usa o fluxo de um ano normal
 * (o 2.º, que já não tem Selo). Os horizontes possíveis (3, 5, 10, 15) têm sempre um 2.º ano.
 */
export function rendasLiquidasPorAno(r: Resultado): number[] {
  const f = r.arrendar.fluxos;
  const anos = f.length - 1;
  if (anos < 1) return [];
  const normal = anos >= 3 ? f[2] : f[1];
  return Array.from({ length: anos }, (_, i) => (i + 1 < anos ? f[i + 1] : normal));
}

export interface PontoProjecao {
  ano: number;
  vender: number;
  arrendar: number;
}

/** Ano 0 a N: «Vender» = valor do imóvel; «Arrendar» = valor do imóvel + rendas líquidas acumuladas. */
export function serieProjecao(p: Pressupostos, r: Resultado): PontoProjecao[] {
  const liquidas = rendasLiquidasPorAno(r);
  const pontos: PontoProjecao[] = [];
  let acumulado = 0;
  for (let ano = 0; ano <= p.horizonte_anos; ano++) {
    if (ano > 0) acumulado += liquidas[ano - 1] ?? 0;
    const valor = valorDaquiA(p, ano);
    pontos.push({ ano, vender: valor, arrendar: valor + acumulado });
  }
  return pontos;
}
