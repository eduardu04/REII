import type { EstimativaZona } from "./tipos";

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
