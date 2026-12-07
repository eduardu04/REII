// O modelo escreve muitas vezes em Markdown (**negrito**, listas, títulos). O app mostra texto simples: limpa-se aqui,
// num só sítio, para a explicação e para as respostas. Nunca se gera HTML.

const LETRA = "\\p{L}\\p{N}";
// Ênfase com * ou _ colada a palavras: «*isto*», «_isto_». Não toca em «2 * 3», «a*b*c» nem «valor_venda».
const enfase = (m: "\\*" | "_") =>
  new RegExp(`(^|[^${LETRA}${m}])${m}(?=[${LETRA}])([^\\n]*?[^\\s${m}])${m}(?![${LETRA}${m}])`, "gu");
const ENFASE_ASTERISCO = enfase("\\*");
const ENFASE_SUBLINHADO = enfase("_");

/** Markdown da IA → texto simples, com as quebras de linha. Listas «- »/«* » passam a «• ». */
export function textoSimplesDaIA(texto: string): string {
  return texto
    .split("\n")
    .map((linha) =>
      linha
        .replace(/^\s*([-*_])(\s*\1){2,}\s*$/, "") // linha separadora («---», «***»)
        .replace(/^\s{0,3}#{1,6}\s+/, "") // títulos
        .replace(/^(\s*)[-*+]\s+/, "$1• "), // listas
    )
    .join("\n")
    .replace(/\*\*(?=\S)([^\n]*?\S)\*\*/g, "$1") // **negrito**
    .replace(/__(?=\S)([^\n]*?\S)__/g, "$1") // __negrito__
    .replace(ENFASE_ASTERISCO, "$1$2")
    .replace(ENFASE_SUBLINHADO, "$1$2")
    .replace(/`/g, "");
}
