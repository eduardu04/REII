// Formatação pt-PT. Nenhuma página formata números ou datas à mão.

const euros = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const eurosCentimos = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", minimumFractionDigits: 2 });
const numero = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 2 });
const percentagem = new Intl.NumberFormat("pt-PT", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const data = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short", year: "numeric" });
const mesAno = new Intl.DateTimeFormat("pt-PT", { month: "2-digit", year: "numeric" });

const VAZIO = "—";

/** Euros sem cêntimos: «372 000 €». */
export const formatarEuros = (v: number | null | undefined) => (v == null ? VAZIO : euros.format(v));

/** Euros com cêntimos: «1 628,00 €». */
export const formatarEurosCentimos = (v: number | null | undefined) => (v == null ? VAZIO : eurosCentimos.format(v));

/** Euros por metro quadrado: «5 200 €/m²». */
export const formatarEurosM2 = (v: number | null | undefined) => (v == null ? VAZIO : `${euros.format(v)}/m²`);

/** Euros por mês: «1 628 €/mês». */
export const formatarEurosMes = (v: number | null | undefined) => (v == null ? VAZIO : `${euros.format(v)}/mês`);

/** Número simples com separadores pt-PT (áreas, rácios). */
export const formatarNumero = (v: number | null | undefined) => (v == null ? VAZIO : numero.format(v));

/** Fração em percentagem: 0.0615 → «6,15 %». */
export const formatarPercentagem = (v: number | null | undefined) =>
  v == null ? VAZIO : percentagem.format(v).replace(/\s?%$/, " %").replace(/ /g, " ");

/** Data ISO (AAAA-MM-DD ou instante) → «6 dez. 2026». */
export function formatarData(iso: string | null | undefined): string {
  if (!iso) return VAZIO;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? VAZIO : data.format(d);
}

/** Data ISO → «06/2026». */
export function formatarMesAno(iso: string | null | undefined): string {
  if (!iso) return VAZIO;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? VAZIO : mesAno.format(d);
}

/** Data de hoje em AAAA-MM-DD (o formato que a API pede). */
export const hojeISO = () => new Date().toISOString().slice(0, 10);
