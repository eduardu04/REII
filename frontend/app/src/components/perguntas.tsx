"use client";

import { useRef, useState, type FormEvent } from "react";
import { ErroApi } from "@/lib/api";
import { textoSimplesDaIA } from "@/lib/texto-ia";
import type { Analise } from "@/lib/tipos";
import { useApi } from "@/lib/use-api";
import { CLASSE_BOTAO_PRIMARIO, CLASSE_ENTRADA } from "./campos";

const MAXIMO = 500; // PedidoPergunta em backend/app/routers/analises.py (1 a 500 caracteres)
const RESPOSTA_INDISPONIVEL = "Resposta indisponível. Tente de novo.";

interface Troca {
  id: number;
  pergunta: string;
  /** `undefined` = a espera; `null` = a IA não respondeu. */
  resposta: string | null | undefined;
  /** Mensagem da API (ex.: o 429) em vez de resposta. */
  erro?: string;
}

/** «Pergunte sobre esta análise» (RF10): perguntas e respostas desta sessão. */
export function Perguntas({ analise }: { analise: Analise }) {
  const chamar = useApi();
  const [texto, setTexto] = useState("");
  const [trocas, setTrocas] = useState<Troca[]>([]);
  const [aEsperar, setAEsperar] = useState(false);
  const emCurso = useRef(false);
  const contador = useRef(0);

  const pergunta = texto.trim();
  const podePerguntar = pergunta.length >= 1 && pergunta.length <= MAXIMO && !aEsperar;

  async function perguntar(ev: FormEvent) {
    ev.preventDefault();
    if (!podePerguntar || emCurso.current) return;
    emCurso.current = true;
    setAEsperar(true);
    const id = ++contador.current;
    setTrocas((t) => [...t, { id, pergunta, resposta: undefined }]);
    const atualizar = (parcial: Partial<Troca>) => setTrocas((t) => t.map((x) => (x.id === id ? { ...x, ...parcial } : x)));
    try {
      const r = await chamar<{ resposta: string | null }>(`/api/analises/${analise.id}/perguntas`, { metodo: "POST", corpo: { pergunta }, repetir: true });
      atualizar({ resposta: r.resposta });
      setTexto((atual) => (atual.trim() === pergunta ? "" : atual)); // limpa só se correu bem (m16) e se não escreveu outra coisa entretanto
    } catch (e) {
      atualizar({ resposta: null, erro: e instanceof ErroApi ? e.message : RESPOSTA_INDISPONIVEL });
    } finally {
      emCurso.current = false;
      setAEsperar(false);
    }
  }

  return (
    <section aria-label="Pergunte sobre esta análise" className="rounded-xl border border-line bg-background p-5 md:p-6">
      <h2 className="text-base font-bold">Pergunte sobre esta análise</h2>
      <p className="mt-1 text-sm text-ink-2">A IA responde com base nos números desta análise. Perguntar não gasta créditos.</p>

      {trocas.length > 0 ? (
        <ul aria-live="polite" className="mt-4 space-y-4">
          {trocas.map((t) => (
            <li key={t.id} className="space-y-2 text-sm">
              <p className="ml-auto max-w-[85%] rounded-xl bg-rent-soft px-4 py-2.5 font-semibold text-rent">{t.pergunta}</p>
              <p className="max-w-[85%] whitespace-pre-line rounded-xl bg-surface px-4 py-2.5 leading-relaxed text-ink">
                {t.resposta === undefined ? "A pensar…" : (t.erro ?? (t.resposta ? textoSimplesDaIA(t.resposta) : RESPOSTA_INDISPONIVEL))}
              </p>
            </li>
          ))}
        </ul>
      ) : null}

      <form onSubmit={perguntar} className="mt-4">
        <label htmlFor="pergunta" className="sr-only">
          A sua pergunta
        </label>
        <textarea
          id="pergunta"
          rows={3}
          maxLength={MAXIMO}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: Porque é que a renda de equilíbrio é esta?"
          className={`${CLASSE_ENTRADA} resize-y`}
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-ink-3" aria-live="off">
            {texto.length}/{MAXIMO}
          </span>
          <button type="submit" disabled={!podePerguntar} className={CLASSE_BOTAO_PRIMARIO}>
            Perguntar
          </button>
        </div>
      </form>
    </section>
  );
}
