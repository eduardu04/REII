import { Fonte } from "./fonte";
import { Termo } from "./termo";
import { TEXTO_DADOS_INSUFICIENTES } from "@/lib/rotulos";
import type { Fonte as FonteDados, Intervalo } from "@/lib/tipos";

/** O cartão de uma estimativa de mercado (venda: terracota; arrendamento: verde-escuro). `compacto` é o dos Detalhes e do Relatório. */
export function CartaoEstimativa({ cor, titulo, rotulo, intervalo, medida, porM2, insuficiente, comparaveis, vazio, fonte, compacto = false }: {
  cor: "sell" | "rent";
  titulo: string;
  rotulo?: string;
  intervalo: Intervalo | null;
  medida: (v: number) => string;
  porM2: (v: number) => string;
  insuficiente: boolean;
  comparaveis?: number;
  vazio: string;
  fonte?: FonteDados;
  compacto?: boolean;
}) {
  const estilo = cor === "sell" ? "border-sell/20 bg-sell-soft text-sell" : "border-rent/20 bg-rent-soft text-rent";
  const Titulo = compacto ? "h3" : "h2";
  return (
    <section className={`rounded-xl border ${compacto ? "p-4" : "p-5"} ${estilo}`}>
      <Titulo className="text-sm font-bold">{titulo}</Titulo>
      {intervalo ? (
        <>
          {rotulo ? (
            <p className="mt-4 text-xs text-ink-2">
              <Termo termo="estimativa">{rotulo}</Termo>
            </p>
          ) : null}
          <p className={`${rotulo ? "mt-1" : "mt-2"} font-extrabold tracking-tight ${compacto ? "text-xl" : "text-2xl"}`}>{medida(intervalo.mediana)}</p>
          {compacto ? (
            <p className="mt-1 text-xs text-ink-2">
              Entre {medida(intervalo.minimo)} e {medida(intervalo.maximo)} · <Termo termo="eur_m2">{porM2(intervalo.eur_m2)}</Termo>
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm text-ink-2">
                Entre {medida(intervalo.minimo)} e {medida(intervalo.maximo)}
              </p>
              <p className="mt-1 text-sm text-ink-2">
                <Termo termo="eur_m2">{porM2(intervalo.eur_m2)}</Termo>
              </p>
            </>
          )}
          {compacto ? (
            insuficiente ? <p className="mt-2 text-xs text-ink-2">{TEXTO_DADOS_INSUFICIENTES}</p> : null
          ) : (
            <p className="mt-4 rounded-lg bg-background/70 px-3 py-2 text-xs text-ink-2">
              {insuficiente ? TEXTO_DADOS_INSUFICIENTES : `Com base em ${comparaveis} contributos da freguesia.`}
            </p>
          )}
        </>
      ) : (
        <p className={`${compacto ? "mt-2" : "mt-4"} text-sm text-ink-2`}>{vazio}</p>
      )}
      <Fonte fonte={fonte} className="mt-2" />
    </section>
  );
}
