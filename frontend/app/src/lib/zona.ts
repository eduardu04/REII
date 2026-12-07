import type { EstimativaZona, Fonte } from "./tipos";

/** Uma freguesia, tal como `GET /api/zonas` a devolve. */
export interface Zona {
  id: string;
  nome: string;
  concelho: string;
  codigo_ine: string;
  piloto: boolean;
}

/** `GET /api/zonas/{id}`: a freguesia e a estimativa de mercado dela. */
export interface ZonaComEstimativa {
  zona: Zona;
  estimativa: EstimativaZona;
}

/** A série de preços de venda vem sempre do INE; isto só serve as análises gravadas antes de a API mandar a fonte. */
const FONTE_SERIE_INE: Fonte = { nome: "INE, preço mediano de venda por m² da freguesia", periodo: "", url: "" };

/**
 * A fonte do gráfico da série de venda: a `fonte_serie_venda` da API (INE, com período e ligação). Sem ela (análise
 * antiga), com dados insuficientes a `fonte_venda` é a do INE e serve; com contributos suficientes é «Contributos REII
 * (n=…)», que não é a origem da série: aí diz-se só que é do INE.
 */
export function fonteDaSerie(est: EstimativaZona): Fonte {
  if (est.fonte_serie_venda) return est.fonte_serie_venda;
  return est.dados_insuficientes_venda ? est.fonte_venda : FONTE_SERIE_INE;
}
