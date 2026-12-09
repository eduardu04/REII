import Link from "next/link";
import { Icone } from "@/components/icone";

const PASSOS = ["Caracterização", "Pressupostos", "Estimativa de mercado", "Resultados"];

/** A barra de passos do percurso (`.steps` do design system). `atual` é 1 a 4; `hrefs[i]` torna o passo i+1 uma ligação (só passos já feitos). */
export function Passos({ atual, hrefs = [] }: { atual: 1 | 2 | 3 | 4; hrefs?: (string | undefined)[] }) {
  return (
    <nav aria-label="Passos da análise" className="mx-auto mb-6 w-full max-w-2xl">
      <ol className="steps">
        {PASSOS.map((nome, i) => {
          const n = i + 1;
          const feito = n < atual;
          const ativo = n === atual;
          const href = hrefs[i];
          const classe = `step ${feito ? "done" : ""} ${ativo ? "now" : ""}`;
          const conteudo = (
            <>
              <span className="dot" aria-hidden>
                {feito ? <Icone nome="check" tamanho={16} /> : n}
              </span>
              <span>{nome}</span>
            </>
          );
          return (
            <li key={nome} aria-current={ativo ? "step" : undefined} className="flex flex-1">
              {href && !ativo ? (
                <Link href={href} className={`${classe} w-full`}>
                  {conteudo}
                </Link>
              ) : (
                <span className={`${classe} w-full`}>{conteudo}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
