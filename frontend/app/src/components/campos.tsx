import type { ReactNode } from "react";
import type { ChaveTermo } from "@/lib/glossario";
import { textoOrigem } from "@/lib/rotulos";
import { Termo } from "./termo";

/** O campo do design system (`.input`): 48 px, borda suave e anel verde ao focar; nos `select` leva a seta própria. */
export const CLASSE_ENTRADA = "input";

/** Uma origem que só diz «é o valor por omissão», sem fonte nem conta: não se mostra por baixo do campo (fica na tabela de Detalhes). */
const ORIGEM_SO_OMISSAO = "Valor por omissão do REII";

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
    <div className={`field ${className}`}>
      <div className="flex items-center gap-1.5">
        <label htmlFor={id} className="label">
          {etiqueta}
          {obrigatorio ? (
            <span aria-hidden className="req">
              {" "}
              *
            </span>
          ) : null}
        </label>
        {termo ? <Termo termo={termo} /> : null}
      </div>
      {children}
      {erro ? (
        <p id={`${id}-erro`} role="alert" className="err">
          {erro}
        </p>
      ) : null}
      {ajuda ? <p className="help">{ajuda}</p> : null}
      {origem && origem !== ORIGEM_SO_OMISSAO ? <p className="help">Origem: {textoOrigem(origem)}</p> : null}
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
  aoConfirmar,
  acao,
}: {
  id: string;
  valor: string;
  aoMudar: (v: string) => void;
  sufixo?: string;
  erro?: string;
  placeholder?: string;
  /** Enter no campo (ex.: aplicar o valor na simulação). */
  aoConfirmar?: () => void;
  /** Um botão ao lado do campo (ex.: o ✓ de aplicar). */
  acao?: ReactNode;
}) {
  const entrada = (
    <div className="input-wrap min-w-0 flex-1">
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
        onKeyDown={
          aoConfirmar
            ? (e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  aoConfirmar();
                }
              }
            : undefined
        }
        className={sufixo ? `${CLASSE_ENTRADA} pr-16` : CLASSE_ENTRADA}
      />
      {sufixo ? <span className="suffix">{sufixo}</span> : null}
    </div>
  );
  if (acao === undefined) return entrada;
  return (
    <div className="flex items-center gap-2">
      {entrada}
      {acao}
    </div>
  );
}

/** Cartão com título (os blocos dos formulários). */
export function Cartao({ titulo, descricao, children }: { titulo: ReactNode; descricao?: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2 className="card-title">{titulo}</h2>
      {descricao ? <p className="mt-1 text-sm text-ink-2">{descricao}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export const CLASSE_BOTAO_PRIMARIO = "btn btn-primary";
export const CLASSE_BOTAO_SECUNDARIO = "btn btn-secondary";
