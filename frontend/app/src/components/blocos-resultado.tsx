import type { ReactNode } from "react";
import { formatarEuros, formatarEurosMes, formatarNumero, formatarPercentagem } from "@/lib/formato";
import { avisosVisiveis, motivoRendaEquilibrio } from "@/lib/resultado";
import type { ChaveTermo } from "@/lib/glossario";
import type { Cenario, Estrategia, Resultado } from "@/lib/tipos";
import { Termo } from "./termo";

type Metrica = "valor_liquido" | "val" | "tir" | "cash_on_cash" | "dscr";

const METRICAS: { campo: Metrica; rotulo: string; termo: ChaveTermo; formatar: (v: number) => string }[] = [
  { campo: "valor_liquido", rotulo: "Valor líquido hoje", termo: "valor_liquido", formatar: formatarEuros },
  { campo: "val", rotulo: "VAL", termo: "val", formatar: formatarEuros },
  { campo: "tir", rotulo: "TIR", termo: "tir", formatar: formatarPercentagem },
  { campo: "cash_on_cash", rotulo: "Cash-on-Cash", termo: "cash_on_cash", formatar: formatarPercentagem },
  { campo: "dscr", rotulo: "DSCR", termo: "dscr", formatar: formatarNumero },
];

/** O valor de um indicador, ou «Não aplicável: <motivo>» quando a API o dá como nulo. */
export function ValorIndicador({ estrategia, campo }: { estrategia: Estrategia; campo: Metrica }) {
  const valor = estrategia[campo];
  const def = METRICAS.find((m) => m.campo === campo)!;
  if (valor !== null) return <span className="text-sm font-bold text-ink">{def.formatar(valor)}</span>;
  const motivo = estrategia.nao_aplicavel[campo];
  // O motivo da API já explica o «Não aplicável»; sem motivo, o «i» diz o que quer dizer.
  return <span className="max-w-[60%] text-right text-xs text-ink-2">{motivo ? `Não aplicável: ${motivo}` : <Termo termo="nao_aplicavel">Não aplicável</Termo>}</span>;
}

/** Os indicadores de uma estratégia (valor líquido, VAL, TIR, Cash-on-Cash, DSCR) numa lista. */
export function ListaIndicadores({ estrategia }: { estrategia: Estrategia }) {
  return (
    <ul>
      {METRICAS.map((m) => (
        <li key={m.campo} className="flex items-baseline justify-between gap-4 border-b border-black/5 py-2 last:border-0">
          <span className="text-sm text-ink-2">
            <Termo termo={m.termo}>{m.rotulo}</Termo>
          </span>
          <ValorIndicador estrategia={estrategia} campo={m.campo} />
        </li>
      ))}
    </ul>
  );
}

/** As duas estratégias lado a lado: terracota = Vender, verde-escuro = Arrendar. */
export function ComparacaoEstrategias({ resultado }: { resultado: Resultado }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-xl border border-sell/20 bg-sell-soft p-5">
        <h2 className="text-lg font-bold text-sell">Vender</h2>
        <ListaIndicadores estrategia={resultado.vender} />
      </section>
      <section className="rounded-xl border border-rent/20 bg-rent-soft p-5">
        <h2 className="text-lg font-bold text-rent">Arrendar</h2>
        <ListaIndicadores estrategia={resultado.arrendar} />
      </section>
    </div>
  );
}

const NOMES_CENARIO: Record<Cenario["nome"], string> = { conservador: "Conservador", central: "Central", otimista: "Otimista" };

/** VAL e TIR dos três cenários (conservador, central, otimista). */
export function TabelaCenarios({ cenarios }: { cenarios: Cenario[] }) {
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">
        <Termo termo="cenarios">Cenários de arrendar</Termo>
      </h2>
      <p className="mb-3 mt-1 text-xs text-ink-3">O conservador e o otimista mudam a valorização anual e a ocupação.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-3">
              <th scope="col" className="py-2 pr-4 font-semibold">Cenário</th>
              <th scope="col" className="py-2 pr-4 text-right font-semibold">
                <Termo termo="val">VAL</Termo>
              </th>
              <th scope="col" className="py-2 text-right font-semibold">
                <Termo termo="tir">TIR</Termo>
              </th>
            </tr>
          </thead>
          <tbody>
            {cenarios.map((c) => (
              <tr key={c.nome} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pr-4 text-left font-semibold">{NOMES_CENARIO[c.nome]}</th>
                <td className="py-2 pr-4 text-right">{formatarEuros(c.val)}</td>
                <td className="py-2 text-right">{formatarPercentagem(c.tir)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** A renda de equilíbrio, ou o motivo de não haver (mostrado só aqui; os avisos já não o repetem, D8). */
export function RendaEquilibrio({ resultado }: { resultado: Resultado }) {
  const motivo = motivoRendaEquilibrio(resultado);
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">
        <Termo termo="renda_equilibrio">Renda de equilíbrio</Termo>
      </h2>
      {resultado.renda_equilibrio_mensal !== null ? (
        <>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-rent">{formatarEurosMes(resultado.renda_equilibrio_mensal)}</p>
          <p className="mt-1 text-sm text-ink-2">Com estes pressupostos, se a renda ficar abaixo deste valor, vender compensa mais do que arrendar.</p>
        </>
      ) : (
        <p className="mt-2 text-sm text-ink-2">{motivo ?? "Sem renda de equilíbrio para estes pressupostos."}</p>
      )}
    </section>
  );
}

/** A lista de avisos do resultado (sem o motivo da renda de equilíbrio). Não mostra nada se não houver. */
export function ListaAvisos({ resultado, titulo = "Avisos" }: { resultado: Resultado; titulo?: ReactNode }) {
  const avisos = avisosVisiveis(resultado);
  if (avisos.length === 0) return null;
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <h2 className="text-base font-bold">{titulo}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-2">
        {avisos.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
    </section>
  );
}
