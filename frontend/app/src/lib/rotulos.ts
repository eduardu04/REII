// Textos dos valores enumerados da API, em português de Portugal.
import type { Estado, RegimeIRS, Tipologia } from "./tipos";

export const TIPOLOGIAS: Tipologia[] = ["T0", "T1", "T2", "T3", "T4", "T5+"];

export const ESTADOS: { valor: Estado; texto: string }[] = [
  { valor: "novo", texto: "Novo ou como novo" },
  { valor: "bom", texto: "Bom estado" },
  { valor: "para_obras", texto: "Para obras" },
];

export const rotuloEstado = (e: Estado) => ESTADOS.find((x) => x.valor === e)?.texto ?? e;

export const REGIMES_IRS: { valor: RegimeIRS; texto: string; ajuda: string }[] = [
  { valor: "nao_estimar", texto: "Não estimar", ajuda: "As contas ficam antes de IRS sobre as rendas." },
  { valor: "autonoma", texto: "Taxa autónoma", ajuda: "As rendas são tributadas à taxa autónoma." },
  { valor: "englobamento", texto: "Englobamento", ajuda: "As rendas somam-se ao seu rendimento: indique a taxa marginal." },
];

export const HORIZONTES = [3, 5, 10, 15] as const;

/** RF02/NF05: com menos de 5 contributos válidos na freguesia, a estimativa usa a referência do INE. */
export const TEXTO_DADOS_INSUFICIENTES = "Dados insuficientes: menos de 5 contributos nesta freguesia; mostramos a referência do INE";

/** RF02/NF05: contributos válidos, do mesmo tipo e freguesia, precisos para a estimativa deixar de usar só o INE. */
export const LIMIAR_CONTRIBUTOS = 5;

/**
 * O texto de uma origem para o ecrã. As análises gravadas antes de 09/12 têm a referência interna «(F30: …)» na manutenção;
 * mostra-se como nas análises novas.
 */
export const textoOrigem = (origem: string): string =>
  /^9 €\/m² por ano \(F30[^)]*\)$/.test(origem) ? "Valor por omissão do REII: 9 €/m² por ano" : origem;
