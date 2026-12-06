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
