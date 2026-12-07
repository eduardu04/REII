import Link from "next/link";

const PASSOS = ["Caracterização", "Pressupostos", "Estimativa de mercado", "Resultados"];

/** A barra de passos do percurso RP2. `atual` é 1 a 4; `hrefs[i]` torna o passo i+1 uma ligação (só passos já feitos). */
export function Passos({ atual, hrefs = [] }: { atual: 1 | 2 | 3 | 4; hrefs?: (string | undefined)[] }) {
  return (
    <nav aria-label="Passos da análise" className="mb-8">
      <ol className="flex items-start">
        {PASSOS.map((nome, i) => {
          const n = i + 1;
          const feito = n < atual;
          const ativo = n === atual;
          const href = hrefs[i];
          const bola = (
            <span
              aria-hidden
              className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${
                feito || ativo ? "bg-rent text-white" : "border border-line bg-background text-ink-3"
              }`}
            >
              {feito ? "✓" : n}
            </span>
          );
          const texto = <span className={`mt-1.5 text-center text-xs leading-tight ${ativo ? "font-bold text-ink" : "font-medium text-ink-2"}`}>{nome}</span>;
          return (
            <li key={nome} aria-current={ativo ? "step" : undefined} className="relative flex flex-1 flex-col items-center">
              {i > 0 ? <span aria-hidden className={`absolute right-1/2 top-3.5 h-0.5 w-full ${n <= atual ? "bg-rent" : "bg-line"}`} /> : null}
              {href && !ativo ? (
                <Link href={href} className="relative flex flex-col items-center">
                  {bola}
                  {texto}
                </Link>
              ) : (
                <span className="relative flex flex-col items-center">
                  {bola}
                  {texto}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
