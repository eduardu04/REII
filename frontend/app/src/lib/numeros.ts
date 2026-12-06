// Leitura e escrita de números nos campos de formulário, em pt-PT («1 234,5» ou «1234.5»).

/** Lê o texto de um campo: vazio → `null`; inválido → `NaN`. */
export function lerNumero(texto: string): number | null {
  const limpo = texto.replace(/[\s  ]/g, "");
  if (limpo === "") return null;
  // com vírgula, os pontos são separadores de milhares; sem vírgula, «372.000» também (grupos de 3 dígitos);
  // senão um ponto é o decimal («6.15»)
  const milhares = limpo.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(limpo);
  const normal = milhares ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  return /^-?\d+(\.\d+)?$/.test(normal) ? Number(normal) : Number.NaN;
}

/** Número → texto de campo («6,15»), sem separador de milhares. */
export function textoNumero(n: number | null | undefined): string {
  return n == null ? "" : String(n).replace(".", ",");
}

/** Casas decimais com que um valor da API aparece num campo: euros às unidades, percentagens a 2 casas. */
export const casasDoCampo = (unidade: string): number => (unidade === "%" ? 2 : 0);

/**
 * Número → texto de campo, arredondado para o ecrã («389988,375» → «389988»; 7,12836451 % → «7,13»).
 * Só serve para mostrar: se o utilizador não mexer no campo, segue para a API o valor original.
 */
export function textoArredondado(n: number | null | undefined, casas: number): string {
  return n == null ? "" : textoNumero(Number(n.toFixed(casas)));
}

/** Fração da API → percentagem do campo (0.0615 → 6.15), sem ruído de vírgula flutuante. */
export const fracaoParaPercentagem = (f: number): number => Number((f * 100).toPrecision(10));

/** Percentagem do campo → fração para a API (6.15 → 0.0615). */
export const percentagemParaFracao = (p: number): number => Number((p / 100).toPrecision(10));
