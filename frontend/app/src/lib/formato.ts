// Formatação pt-PT. Nenhuma página formata números ou datas à mão.

const euros = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" });
const eurosCentimos = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", minimumFractionDigits: 2, useGrouping: "always" });
const numero = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 2, useGrouping: "always" });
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

/** Uma data como AAAA-MM-DD no fuso do utilizador (o formato que a API pede). */
export function paraISO(d: Date): string {
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** Data de hoje em AAAA-MM-DD, no fuso local (não em UTC). */
export const hojeISO = () => paraISO(new Date());
