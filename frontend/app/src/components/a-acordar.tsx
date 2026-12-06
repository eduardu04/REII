/** Aviso enquanto o servidor (Render grátis) acorda: o primeiro pedido pode levar cerca de 50 s. */
export function AAcordar({ className = "" }: { className?: string }) {
  return (
    <div role="status" aria-live="polite" className={`flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm text-ink-2 ${className}`}>
      <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-line border-t-rent" />
      <span>
        <strong className="font-semibold text-ink">A acordar o servidor…</strong> O primeiro pedido pode demorar cerca de um minuto.
      </span>
    </div>
  );
}
