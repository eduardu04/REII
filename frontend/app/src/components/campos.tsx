import type { ReactNode } from "react";
import type { ChaveTermo } from "@/lib/glossario";
import { Termo } from "./termo";

export const CLASSE_ENTRADA =
  "w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-rent focus:outline-none focus:ring-2 focus:ring-rent/20 disabled:bg-surface aria-[invalid=true]:border-sell";

/** Um campo de formulário: etiqueta, ajuda e erro à volta do controlo (`children`). */
export function Campo({
  id,
  etiqueta,
  obrigatorio = false,
  ajuda,
  erro,
  origem,
  termo,
  className = "",
  children,
}: {
  id: string;
  etiqueta: string;
  obrigatorio?: boolean;
  ajuda?: string;
  erro?: string;
  /** De onde vem o valor (pressupostos): mostra-se por baixo do campo. */
  origem?: string;
  /** O termo do glossário a explicar com o «i» ao lado da etiqueta. */
  termo?: ChaveTermo;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center gap-1.5">
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {etiqueta}
          {obrigatorio ? (
            <span aria-hidden className="text-sell">
              {" "}
              *
            </span>
          ) : null}
        </label>
        {termo ? <Termo termo={termo} /> : null}
      </div>
      {children}
      {erro ? (
        <p id={`${id}-erro`} role="alert" className="mt-1.5 text-xs font-semibold text-sell">
          {erro}
        </p>
      ) : null}
      {ajuda ? <p className="mt-1.5 text-xs text-ink-3">{ajuda}</p> : null}
      {origem ? <p className="mt-1.5 text-xs text-ink-3">Origem: {origem}</p> : null}
    </div>
  );
}

/** Campo de texto para números (aceita «1 234,5»). `sufixo` mostra a unidade à direita. */
export function EntradaNumero({
  id,
  valor,
  aoMudar,
  sufixo,
  erro,
  placeholder,
}: {
  id: string;
  valor: string;
  aoMudar: (v: string) => void;
  sufixo?: string;
  erro?: string;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={valor}
        placeholder={placeholder}
        onChange={(e) => aoMudar(e.target.value)}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={`${CLASSE_ENTRADA} ${sufixo ? "pr-16" : ""}`}
      />
      {sufixo ? <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-ink-3">{sufixo}</span> : null}
    </div>
  );
}

/** Cartão com título (os blocos dos formulários). */
export function Cartao({ titulo, descricao, children }: { titulo: ReactNode; descricao?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-background p-5 md:p-6">
      <h2 className="text-base font-bold text-ink">{titulo}</h2>
      {descricao ? <p className="mt-1 text-sm text-ink-2">{descricao}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export const CLASSE_BOTAO_PRIMARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-rent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-rent/90 disabled:cursor-not-allowed disabled:opacity-50";
export const CLASSE_BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-background px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface";
