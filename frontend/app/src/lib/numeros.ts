// Leitura e escrita de números nos campos de formulário, em pt-PT («1 234,5» ou «1234.5»).

/** Lê o texto de um campo: vazio → `null`; inválido → `NaN`. */
export function lerNumero(texto: string): number | null {
  const limpo = texto.replace(/[\s  ]/g, "");
  if (limpo === "") return null;
  // com vírgula, os pontos são separadores de milhares; sem vírgula, um ponto único é o decimal
  const normal = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  return /^-?\d+(\.\d+)?$/.test(normal) ? Number(normal) : Number.NaN;
}

/** Número → texto de campo («6,15»), sem separador de milhares. */
export function textoNumero(n: number | null | undefined): string {
  return n == null ? "" : String(n).replace(".", ",");
}

/** Fração da API → percentagem do campo (0.0615 → 6.15), sem ruído de vírgula flutuante. */
export const fracaoParaPercentagem = (f: number): number => Number((f * 100).toPrecision(10));

/** Percentagem do campo → fração para a API (6.15 → 0.0615). */
export const percentagemParaFracao = (p: number): number => Number((p / 100).toPrecision(10));
