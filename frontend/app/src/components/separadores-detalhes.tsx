import Link from "next/link";

export type SeparadorDetalhes = "detalhes" | "calculos" | "zona" | "mercado";

const SEPARADORES: { chave: SeparadorDetalhes; texto: string; caminho: string }[] = [
  { chave: "detalhes", texto: "Visão detalhada", caminho: "detalhes" },
  { chave: "calculos", texto: "Cálculos financeiros", caminho: "calculos" },
  { chave: "zona", texto: "Zona e valorização", caminho: "zona" },
  { chave: "mercado", texto: "Mercado comparativo", caminho: "mercado" },
];

/** A barra de separadores das páginas de detalhes de uma análise (⑥ e as outras três). */
export function SeparadoresDetalhes({ analiseId, atual }: { analiseId: string; atual: SeparadorDetalhes }) {
  return (
    <nav aria-label="Detalhes da análise" className="mb-6 flex flex-wrap gap-1 rounded-xl border border-line bg-background p-1.5">
      {SEPARADORES.map((s) => (
        <Link
          key={s.chave}
          href={`/analises/${analiseId}/${s.caminho}`}
          aria-current={s.chave === atual ? "page" : undefined}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            s.chave === atual ? "bg-rent text-white" : "text-ink-2 hover:bg-surface hover:text-ink"
          }`}
        >
          {s.texto}
        </Link>
      ))}
      <Link href={`/analises/${analiseId}/relatorio`} className="rounded-lg px-4 py-2 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface hover:text-ink sm:ml-auto">
        Relatório
      </Link>
    </nav>
  );
}
