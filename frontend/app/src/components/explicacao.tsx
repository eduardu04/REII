import { textoSimplesDaIA } from "@/lib/texto-ia";

/** A explicação da IA: o texto, «A preparar a explicação…» ou «Explicação indisponível.» (com «Tentar de novo»). */
export function Explicacao({
  texto,
  aCarregar = false,
  aoTentarDeNovo,
}: {
  /** `null` = a IA falhou ou demorou mais de 15 s (NF02, NF10). */
  texto: string | null | undefined;
  aCarregar?: boolean;
  aoTentarDeNovo?: () => void;
}) {
  if (aCarregar) return <p className="text-sm text-ink-2">A preparar a explicação…</p>;
  if (texto) {
    return (
      <div className="space-y-3 text-sm leading-relaxed text-ink">
        {textoSimplesDaIA(texto)
          .split(/\n\s*\n/)
          .filter((paragrafo) => paragrafo.trim())
          .map((paragrafo, i) => (
            <p key={i} className="whitespace-pre-line">
              {paragrafo}
            </p>
          ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-ink-2">
      <p>Explicação indisponível.</p>
      {aoTentarDeNovo ? (
        <button type="button" onClick={aoTentarDeNovo} className="rounded-lg border border-line px-3 py-1.5 font-semibold text-ink hover:bg-surface">
          Tentar de novo
        </button>
      ) : null}
    </div>
  );
}
