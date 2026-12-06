import type { Fonte as FonteDados } from "@/lib/tipos";

/** Mostra a origem de um número: nome da fonte, período e ligação. Sem fonte, não mostra nada. */
export function Fonte({ fonte, className = "" }: { fonte: FonteDados | null | undefined; className?: string }) {
  if (!fonte) return null;
  return (
    <p className={`text-xs text-ink-3 ${className}`}>
      Fonte:{" "}
      {fonte.url ? (
        <a href={fonte.url} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:text-ink-2">
          {fonte.nome}
        </a>
      ) : (
        fonte.nome
      )}
      {fonte.periodo ? ` · ${fonte.periodo}` : null}
    </p>
  );
}
