/** Aviso NF12, texto exato, em todos os ecrãs de análise. */
export const TEXTO_AVISO = "Informativo. Não é aconselhamento financeiro, jurídico ou fiscal, nem avaliação certificada.";

/** O aviso «Informativo…» (NF12). */
export function AvisoInformativo({ className = "" }: { className?: string }) {
  return (
    <p role="note" className={`text-xs leading-relaxed text-ink-2 ${className}`}>
      {TEXTO_AVISO}
    </p>
  );
}
