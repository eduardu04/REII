// Pequenas regras sobre o `Resultado` da API que mais do que um ecrã usa.
import type { Resultado } from "./tipos";

/** O motivo de não haver renda de equilíbrio vem em `nao_aplicavel.renda_equilibrio` e também em `avisos` (D8). */
export const motivoRendaEquilibrio = (r: Resultado): string | null => r.arrendar.nao_aplicavel.renda_equilibrio ?? null;

/** Os avisos sem o motivo da renda de equilíbrio, que se mostra só onde está a renda de equilíbrio (D8). */
export function avisosVisiveis(r: Resultado): string[] {
  const motivo = motivoRendaEquilibrio(r);
  return motivo ? r.avisos.filter((a) => a !== motivo) : r.avisos;
}
