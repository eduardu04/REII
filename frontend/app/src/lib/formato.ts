// Formatação pt-PT. Nenhuma página formata números ou datas à mão.

const euros = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 0, useGrouping: "always" });
const eurosCentimos = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", minimumFractionDigits: 2, useGrouping: "always" });
const numero = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 2, useGrouping: "always" });
const percentagem = new Intl.NumberFormat("pt-PT", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const data = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short", year: "numeric" });

const VAZIO = "—";

/** Euros sem cêntimos: «372 000 €». */
export const formatarEuros = (v: number | null | undefined) => (v == null ? VAZIO : euros.format(v));

/** Euros por metro quadrado: «5 200 €/m²». */
export const formatarEurosM2 = (v: number | null | undefined) => (v == null ? VAZIO : `${euros.format(v)}/m²`);

/** Renda por metro quadrado: «18,50 €/m² por mês». A mesma em todos os ecrãs (③, Detalhes, Zona, Relatório, Contribuir). */
export const formatarRendaM2 = (v: number | null | undefined) => (v == null ? VAZIO : `${eurosCentimos.format(v)}/m² por mês`);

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

/** Uma data como AAAA-MM-DD no fuso do utilizador (o formato que a API pede). */
export function paraISO(d: Date): string {
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** Data de hoje em AAAA-MM-DD, no fuso local (não em UTC). */
export const hojeISO = () => paraISO(new Date());

const variacao = new Intl.NumberFormat("pt-PT", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "always" });

/** Fração com sinal e uma casa, como no PDF: 0.163 → «+16,3 %». */
export const formatarPercentagemSinal = (fracao: number) => variacao.format(fracao).replace(/\s?%$/, " %").replace("-", "−");

/** Variação com sinal, como nos chips do PDF: «+52 000 € (+16,3 %)». */
export function formatarVariacao(euros: number, fracao: number | null): string {
  const sinal = euros > 0 ? "+" : euros < 0 ? "−" : "";
  const parte = `${sinal}${formatarEuros(Math.abs(euros))}`;
  return fracao == null ? parte : `${parte} (${formatarPercentagemSinal(fracao)})`;
}
