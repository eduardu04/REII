/** Uma freguesia, tal como `GET /api/zonas` a devolve. */
export interface Zona {
  id: string;
  nome: string;
  concelho: string;
  codigo_ine: string;
  piloto: boolean;
}
