// DADOS_DE_EXEMPLO_NAO_PUBLICAR
// Dados inventados, só para ver os ecrãs em `next dev` sem backend (NEXT_PUBLIC_DADOS_EXEMPLO=1).
// Seguem `tipos.ts` e `backend/app/routers/*.py` à letra. Nunca entram no build de produção.
// Os números são coerentes entre si (contas feitas com o motor: 5 anos, IRS autónomo de 28 %) mas não são estimativas reais.

import type {
  Analise,
  Origem,
  Tipologia,
  Creditos,
  Estimativa,
  EstimativaZona,
  Fonte,
  Imovel,
  Perfil,
  Ponto,
} from "../tipos";
import { PACOTES } from "../tipos";

export const MARCA = "DADOS_DE_EXEMPLO_NAO_PUBLICAR";

export interface Zona {
  id: string;
  nome: string;
  concelho: string;
  codigo_ine: string;
  piloto: boolean;
}

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

// --- Zonas ---------------------------------------------------------------------------------------

// nome, €/m² de venda, €/m² de renda por mês, contributos de venda, contributos de renda, valorização anual
const BASE_ZONAS: [string, number | null, number | null, number, number, number | null][] = [
  ["Alvalade", 5200, 18.5, 7, 6, 0.02],
  ["Arroios", 5100, 19.6, 6, 5, 0.06],
  ["Avenidas Novas", 5600, 20.1, 9, 8, 0.03],
  ["Campo de Ourique", 5900, 21, 5, 5, 0.035],
  ["Estrela", 6300, 22.4, 4, 5, 0.04], // 4 contributos de venda: «dados insuficientes» + INE
  ["Misericórdia", 6800, 23.8, 6, 7, 0.045],
  ["Parque das Nações", 5700, 19, 5, 6, 0.025],
  ["Santa Maria Maior", 5400, 22, 5, 5, 0.05],
  ["Belém", null, null, 0, 0, null], // sem dados: o ③ e os pressupostos dão 409
];

export const ZONAS: Zona[] = BASE_ZONAS.map(([nome], i) => ({
  id: uuid(100 + i),
  nome,
  concelho: "Lisboa",
  codigo_ine: `1A011060${i + 1}`,
  piloto: true,
}));

const FONTE_VENDA: Fonte = {
  nome: "INE · Valor mediano das vendas por m² (indicador 0012234)",
  periodo: "2026-T2",
  url: "https://www.ine.pt/xportal/xmain?xpid=INE&xpgid=ine_indicadores&indOcorrCod=0012234",
};
const FONTE_RENDA: Fonte = {
  nome: "INE · Valor mediano das rendas por m² (indicador 0012600)",
  periodo: "2025",
  url: "https://www.ine.pt/xportal/xmain?xpid=INE&xpgid=ine_indicadores&indOcorrCod=0012600",
};

/** Como o backend: com 5 ou mais contributos válidos a fonte é «Contributos REII (n=…)»; com menos, o INE. */
export function fonteDe(tipo: "venda" | "renda", n: number): Fonte {
  if (n >= 5) return { nome: `Contributos REII (n=${n})`, periodo: "últimos 24 meses", url: "" };
  return tipo === "venda" ? FONTE_VENDA : FONTE_RENDA;
}

function serie(venda: number, g: number): Ponto[] {
  const periodos = ["2024-T3", "2024-T4", "2025-T1", "2025-T2", "2025-T3", "2025-T4", "2026-T1", "2026-T2"];
  return periodos.map((periodo, i) => ({ periodo, valor: Math.round(venda * (1 + g) ** (-(periodos.length - 1 - i) / 4)) }));
}

export function estimativaDaZona(zona_id: string): EstimativaZona {
  const i = ZONAS.findIndex((z) => z.id === zona_id);
  const [, venda, renda, cv, cr, g] = BASE_ZONAS[i];
  return {
    zona_id,
    venda_eur_m2: venda,
    renda_eur_m2: renda,
    comparaveis_venda: cv,
    comparaveis_renda: cr,
    dados_insuficientes_venda: cv < 5,
    dados_insuficientes_renda: cr < 5,
    fonte_venda: fonteDe("venda", cv),
    fonte_renda: fonteDe("renda", cr),
    valorizacao_anual: g,
    serie_venda: venda === null || g === null ? [] : serie(venda, g),
  };
}

// --- Contributos da zona ---------------------------------------------------------------------------

type ContributoPublico = {
  tipo: "venda" | "renda";
  eur_m2: number;
  tipologia: Tipologia;
  data_ref: string;
  origem: Origem;
  fonte_url: string | null;
};

export function contributosDaZona(zona_id: string) {
  const i = ZONAS.findIndex((z) => z.id === zona_id);
  const [, venda, renda, cv, cr] = BASE_ZONAS[i];
  const tip: Tipologia[] = ["T1", "T2", "T3", "T2", "T0", "T3", "T2", "T1", "T4"];
  const lista: ContributoPublico[] = [];
  for (let k = 0; k < cv && venda !== null; k++) {
    lista.push({
      tipo: "venda",
      eur_m2: Math.round(venda * (0.94 + 0.03 * (k % 5))),
      tipologia: tip[k % tip.length],
      data_ref: `2026-0${(k % 6) + 1}-15`,
      origem: k % 3 === 2 ? "fonte_publica" : "utilizador",
      fonte_url: k % 3 === 2 ? "https://www.ine.pt" : null,
    });
  }
  for (let k = 0; k < cr && renda !== null; k++) {
    lista.push({
      tipo: "renda",
      eur_m2: Math.round(renda * (0.93 + 0.035 * (k % 5)) * 10) / 10,
      tipologia: tip[(k + 3) % tip.length],
      data_ref: `2026-0${(k % 6) + 1}-02`,
      origem: k % 4 === 3 ? "fonte_publica" : "utilizador",
      fonte_url: k % 4 === 3 ? "https://www.idealista.pt" : null,
    });
  }
  lista.sort((a, b) => b.data_ref.localeCompare(a.data_ref));
  return {
    venda: cv,
    renda: cr,
    por_origem: {
      utilizador: lista.filter((c) => c.origem === "utilizador").length,
      fonte_publica: lista.filter((c) => c.origem === "fonte_publica").length,
    },
    lista,
  };
}

// --- Imóveis, estimativas e pressupostos ---------------------------------------------------------

export const IMOVEL_A: Imovel = {
  id: uuid(1),
  zona_id: ZONAS[0].id,
  tipologia: "T2",
  area_m2: 88,
  estado: "bom",
  ano_construcao: 1985,
  vpt: null,
  valor_aquisicao: null,
  data_aquisicao: null,
  encargos_aquisicao: null,
  valor_praticado: null,
  criado_em: "2026-12-01T10:00:00Z",
};

// Sem análise e com área fracionada: os pressupostos por omissão saem com casas decimais, como os do backend.
export const IMOVEL_C: Imovel = {
  id: uuid(3),
  zona_id: ZONAS[3].id,
  tipologia: "T1",
  area_m2: 57.5,
  estado: "novo",
  ano_construcao: 2019,
  vpt: null,
  valor_aquisicao: null,
  data_aquisicao: null,
  encargos_aquisicao: null,
  valor_praticado: null,
  criado_em: "2026-12-05T18:20:00Z",
};

export const IMOVEL_B: Imovel = {
  id: uuid(2),
  zona_id: ZONAS[1].id,
  tipologia: "T3",
  area_m2: 120,
  estado: "para_obras",
  ano_construcao: 1962,
  vpt: null,
  valor_aquisicao: null,
  data_aquisicao: null,
  encargos_aquisicao: null,
  valor_praticado: null,
  criado_em: "2026-12-03T15:30:00Z",
};

const ESTIMATIVA_A: Estimativa = {
  ...estimativaDaZona(IMOVEL_A.zona_id),
  venda: { minimo: 440000, mediana: 457600, maximo: 475200, eur_m2: 5200 },
  renda: { minimo: 1496, mediana: 1628, maximo: 1760, eur_m2: 18.5 },
};

const ESTIMATIVA_B: Estimativa = {
  ...estimativaDaZona(IMOVEL_B.zona_id),
  venda: { minimo: 499800, mediana: 520200, maximo: 540600, eur_m2: 4335 },
  renda: { minimo: 1876.8, mediana: 1999.2, maximo: 2121.6, eur_m2: 16.66 },
};

/** O que `GET /api/imoveis/{id}/estimativa` devolve para um imóvel (o motor não corre aqui: usa a zona e a área). */
export function estimativaDoImovel(imovel: Imovel): Estimativa {
  if (imovel.id === IMOVEL_A.id) return ESTIMATIVA_A;
  if (imovel.id === IMOVEL_B.id) return ESTIMATIVA_B;
  const zona = estimativaDaZona(imovel.zona_id);
  const fator = { novo: 1.05, bom: 1, para_obras: 0.85 }[imovel.estado];
  const intervalo = (eur: number | null, margem: number) =>
    eur === null
      ? null
      : {
          minimo: eur * fator * imovel.area_m2 * (1 - margem),
          mediana: eur * fator * imovel.area_m2,
          maximo: eur * fator * imovel.area_m2 * (1 + margem),
          eur_m2: eur * fator,
        };
  return { ...zona, venda: intervalo(zona.venda_eur_m2, 0.1), renda: intervalo(zona.renda_eur_m2, 0.1) };
}

const ORIGEM_OMISSAO = "Valor por omissão do REII";

export const PRESSUPOSTOS_A: Analise["pressupostos"] = {
  valor_venda: 457600,
  horizonte_anos: 5,
  renda_mensal: 1628,
  ocupacao: 0.92,
  manutencao_anual: 792,
  condominio_mensal: 40,
  custos_venda_pct: 0.0615,
  taxa_desconto: 0.0375,
  valorizacao_anual: 0.02,
  regime_irs: "autonoma",
  taxa_marginal_irs: null,
  prestacao_mensal_credito: 600,
  origem: {
    valor_venda: `${ESTIMATIVA_A.fonte_venda.nome}, ${ESTIMATIVA_A.fonte_venda.periodo}`,
    renda_mensal: `${ESTIMATIVA_A.fonte_renda.nome}, ${ESTIMATIVA_A.fonte_renda.periodo}`,
    taxa_desconto: "BPstat, série 12904069, 2026-09",
    manutencao_anual: "9 €/m² por ano",
    valorizacao_anual: "INE 0012234: crescimento médio anual em 5 anos",
    custos_venda_pct: "Comissão de 5 % + IVA de 23 %",
    ocupacao: ORIGEM_OMISSAO,
    horizonte_anos: ORIGEM_OMISSAO,
    condominio_mensal: ORIGEM_OMISSAO,
  },
};

export const PRESSUPOSTOS_B: Analise["pressupostos"] = {
  ...PRESSUPOSTOS_A,
  valor_venda: 520000,
  renda_mensal: 2000,
  manutencao_anual: 1080,
  condominio_mensal: 60,
  valorizacao_anual: 0.06,
  prestacao_mensal_credito: null,
  origem: {
    ...PRESSUPOSTOS_A.origem,
    valor_venda: "Indicado por si",
    renda_mensal: "Indicado por si",
    manutencao_anual: "9 €/m² por ano",
  },
};

/** Crescimento anual médio da série (como o backend, sem arredondar): dá muitas casas decimais. */
function valorizacaoDaSerie(s: Ponto[]): number | null {
  if (s.length < 2) return null;
  return (s[s.length - 1].valor / s[0].valor) ** (4 / (s.length - 1)) - 1;
}

/** O que `GET /api/imoveis/{id}/pressupostos` devolve (os do exemplo mais próximo; nos outros, valores crus como os do backend). */
export function pressupostosDoImovel(imovel: Imovel): Analise["pressupostos"] {
  const base = imovel.id === IMOVEL_B.id ? PRESSUPOSTOS_B : PRESSUPOSTOS_A;
  if (imovel.id === IMOVEL_A.id || imovel.id === IMOVEL_B.id) return { ...base, origem: { ...base.origem } };
  const est = estimativaDoImovel(imovel);
  return {
    ...PRESSUPOSTOS_A,
    valor_venda: est.venda?.mediana ?? 0,
    renda_mensal: est.renda?.mediana ?? 0,
    manutencao_anual: 9 * imovel.area_m2,
    valorizacao_anual: valorizacaoDaSerie(est.serie_venda) ?? 0,
    prestacao_mensal_credito: null,
    origem: {
      ...PRESSUPOSTOS_A.origem,
      valor_venda: `${est.fonte_venda.nome}, ${est.fonte_venda.periodo}`,
      renda_mensal: `${est.fonte_renda.nome}, ${est.fonte_renda.periodo}`,
    },
  };
}

// --- Análises ------------------------------------------------------------------------------------

const MOTIVO_SEM_EQUILIBRIO = "Sem renda de equilíbrio: arrendar tem VAL positivo mesmo com 0 €/mês de renda";
const AVISO_IMI = "IMI não incluído: indique o VPT";
const AVISO_MAIS_VALIA = "Mais-valias sem estimativa de IRS: indique o valor e a data de compra";
const SEM_VALOR_LIQUIDO = "Ao arrendar não recebe um valor hoje: compare pelo VAL";
const SEM_CREDITO = "Sem crédito à habitação indicado";
const VENDER_NA = {
  val: "É o ponto de comparação: o valor que recebe hoje",
  tir: "É o ponto de comparação: o valor que recebe hoje",
  cash_on_cash: "Ao vender não há rendimento anual: só se aplica a arrendar",
  dscr: "Ao vender não há rendas para cobrir a prestação: só se aplica a arrendar",
};

const RESULTADO_A: Analise["resultado"] = {
  vender: { nome: "vender", valor_liquido: 429457.6, val: null, tir: null, cash_on_cash: null, dscr: null, nao_aplicavel: VENDER_NA, fluxos: [429457.6] },
  arrendar: {
    nome: "arrendar",
    valor_liquido: null,
    val: 18892.46,
    tir: 0.04695,
    cash_on_cash: 0.028,
    dscr: 2.32,
    nao_aplicavel: { valor_liquido: SEM_VALOR_LIQUIDO },
    fluxos: [-429457.6, 12024.81, 12024.81, 12024.81, 12024.81, 486180.7],
  },
  renda_equilibrio_mensal: 1097.86,
  cenarios: [
    { nome: "conservador", val: -698.01, tir: 0.03714 },
    { nome: "central", val: 18892.46, tir: 0.04695 },
    { nome: "otimista", val: 39241.21, tir: 0.05677 },
  ],
  fiscal: { imi_anual: null, selo: 162.8, irs_rendas_anual: 4676.31, mais_valia_hoje: null, mais_valia_fim: null },
  avisos: [AVISO_IMI, AVISO_MAIS_VALIA],
};

const RESULTADO_B: Analise["resultado"] = {
  vender: { nome: "vender", valor_liquido: 488020, val: null, tir: null, cash_on_cash: null, dscr: null, nao_aplicavel: VENDER_NA, fluxos: [488020] },
  arrendar: {
    nome: "arrendar",
    valor_liquido: null,
    val: 120726.18,
    tir: 0.0868,
    cash_on_cash: 0.0299,
    dscr: null,
    nao_aplicavel: { valor_liquido: SEM_VALOR_LIQUIDO, dscr: SEM_CREDITO, renda_equilibrio: MOTIVO_SEM_EQUILIBRIO },
    fluxos: [-488020, 14601.6, 14601.6, 14601.6, 14601.6, 667682.45],
  },
  renda_equilibrio_mensal: null,
  cenarios: [
    { nome: "conservador", val: 94803.87, tir: 0.07695 },
    { nome: "central", val: 120726.18, tir: 0.0868 },
    { nome: "otimista", val: 147615.56, tir: 0.09665 },
  ],
  fiscal: { imi_anual: null, selo: 200, irs_rendas_anual: 5678.4, mais_valia_hoje: null, mais_valia_fim: null },
  avisos: [AVISO_IMI, AVISO_MAIS_VALIA, MOTIVO_SEM_EQUILIBRIO],
};

export const ANALISE_A: Analise = {
  id: uuid(11),
  imovel_id: IMOVEL_A.id,
  pressupostos: PRESSUPOSTOS_A,
  estimativa: ESTIMATIVA_A,
  resultado: RESULTADO_A,
  explicacao: null, // pede-se a `POST /explicacao`
  criado_em: "2026-12-02T09:15:00Z",
};

export const ANALISE_B: Analise = {
  id: uuid(12),
  imovel_id: IMOVEL_B.id,
  pressupostos: PRESSUPOSTOS_B,
  estimativa: ESTIMATIVA_B,
  resultado: RESULTADO_B,
  explicacao: null,
  criado_em: "2026-12-04T11:40:00Z",
};

// Com Markdown, como o modelo costuma escrever: o app tem de o mostrar como texto simples (sem asteriscos nem cardinais).
export const EXPLICACAO =
  "## Resumo\n\n" +
  "(Texto de exemplo, não gerado pela IA.) Com estes pressupostos, **arrendar** e **vender** o imóvel no fim do horizonte compara-se pelo VAL: quanto vale hoje o dinheiro das rendas e da venda final, descontado à taxa indicada.\n\n" +
  "O resultado depende sobretudo de:\n- a *valorização anual*;\n- a `renda` mensal.\n\n" +
  "No cenário conservador o VAL aproxima-se de zero; no otimista, fica claramente positivo. Uma taxa de 6,15 % ao ano durante 2 * 3 anos não muda esta ordem.\n\n" +
  "Antes de decidir, confirme o VPT, o valor de compra e o regime de IRS: sem eles, o IMI e as mais-valias não entram nas contas.";

export const RESPOSTA = "(Resposta de exemplo, não gerada pela IA.) A **renda de equilíbrio** é a renda mensal com que arrendar e vender dão o mesmo VAL.";

// --- Créditos e perfil -----------------------------------------------------------------------------

export const CREDITOS: Creditos = { saldo: 38, pacotes: PACOTES };

export const PERFIL: Perfil = { situacao: "Tenho um imóvel e quero decidir o que fazer", prioridade: "Rendimento mensal" };
