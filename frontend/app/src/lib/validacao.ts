// Validação no cliente, com os mesmos limites de `backend/app/schemas.py` (a API continua a ser a palavra final: 422).
import { paraISO } from "./formato";
import { lerNumero } from "./numeros";

export type Erros = Record<string, string>;

const INVALIDO = "Indique um número válido.";

/** O mesmo dia dois anos antes (29/02 → 28/02): o início do prazo de validade de um valor praticado (R42). */
export function inicioValidade(hoje: Date): string {
  const d = new Date(hoje.getFullYear() - 2, hoje.getMonth(), hoje.getDate());
  if (d.getMonth() !== hoje.getMonth()) d.setDate(0); // 29/02 → 28/02
  return paraISO(d);
}

interface Limites {
  min?: number;
  max?: number;
  /** `true` = o mínimo não vale (ex.: «maior do que 0»). */
  excluirMin?: boolean;
  inteiro?: boolean;
  obrigatorio?: boolean;
  unidade?: string;
}

/** Valida um campo numérico; devolve a mensagem de erro, ou `""` se estiver bem (ou vazio e opcional). */
export function validarNumero(texto: string, l: Limites): string {
  const n = lerNumero(texto);
  if (n === null) return l.obrigatorio ? "Campo obrigatório." : "";
  if (Number.isNaN(n)) return INVALIDO;
  if (l.inteiro && !Number.isInteger(n)) return "Indique um número inteiro.";
  const u = l.unidade ? ` ${l.unidade}` : "";
  if (l.min !== undefined && (l.excluirMin ? n <= l.min : n < l.min)) {
    return l.excluirMin ? "Tem de ser maior do que 0." : `Mínimo: ${l.min}${u}.`;
  }
  if (l.max !== undefined && n > l.max) return `Máximo: ${l.max}${u}.`;
  return "";
}

/** Valida uma data AAAA-MM-DD entre `de` e `ate` (limites incluídos). */
export function validarData(iso: string, de: string | null, ate: string, obrigatorio = false): string {
  if (!iso) return obrigatorio ? "Campo obrigatório." : "";
  if (iso > ate) return "A data não pode estar no futuro.";
  if (de && iso < de) return "A data não pode ter mais de 24 meses.";
  return "";
}

/** Tira as mensagens vazias. */
export const soErros = (e: Erros): Erros => Object.fromEntries(Object.entries(e).filter(([, m]) => m));
