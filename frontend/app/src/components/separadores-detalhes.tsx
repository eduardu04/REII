import Link from "next/link";
import { Icone, type NomeIcone } from "./icone";

export type SeparadorDetalhes = "detalhes" | "calculos" | "zona" | "mercado";

const SEPARADORES: { chave: SeparadorDetalhes; texto: string; caminho: string }[] = [
  { chave: "detalhes", texto: "Visão detalhada", caminho: "detalhes" },
  { chave: "calculos", texto: "Cálculos financeiros", caminho: "calculos" },
  { chave: "zona", texto: "Zona e valorização", caminho: "zona" },
  { chave: "mercado", texto: "Mercado comparativo", caminho: "mercado" },
];

const ICONES: Record<SeparadorDetalhes, NomeIcone> = { detalhes: "chart", calculos: "calc", zona: "pin", mercado: "layers" };

/** A barra de separadores das páginas de detalhes de uma análise (⑥ e as outras três): `.tabs` do design system. */
export function SeparadoresDetalhes({ analiseId, atual }: { analiseId: string; atual: SeparadorDetalhes }) {
  return (
    <nav aria-label="Detalhes da análise" className="tabs mb-6">
      {SEPARADORES.map((s) => (
        <Link key={s.chave} href={`/analises/${analiseId}/${s.caminho}`} aria-current={s.chave === atual ? "page" : undefined} className={`tab ${s.chave === atual ? "is-on" : ""}`}>
          <Icone nome={ICONES[s.chave]} tamanho={16} />
          {s.texto}
        </Link>
      ))}
      <Link href={`/analises/${analiseId}/relatorio`} className="tab md:ml-auto">
        <Icone nome="file" tamanho={16} />
        Relatório
      </Link>
    </nav>
  );
}
