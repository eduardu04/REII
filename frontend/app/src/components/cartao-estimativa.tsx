import { Fonte } from "./fonte";
import { Icone } from "./icone";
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
  const venda = cor === "sell";
  const Titulo = compacto ? "h3" : "h2";
  return (
    <section className={`scen ${venda ? "venda" : "arrendar"} ${compacto ? "!p-4" : ""}`}>
      <Titulo className="scen-head">
        <Icone nome={venda ? "home" : "coins"} tamanho={compacto ? 16 : 24} />
        {titulo}
      </Titulo>
      {intervalo ? (
        <>
          {rotulo ? (
            <span className="t-sm txt mt-2">
              <Termo termo="estimativa">{rotulo}</Termo>
            </span>
          ) : null}
          <span className={compacto ? "n-m" : "n-l"}>{medida(intervalo.mediana)}</span>
          <span className="t-sm txt">
            Entre {medida(intervalo.minimo)} e {medida(intervalo.maximo)} · <Termo termo="eur_m2">{porM2(intervalo.eur_m2)}</Termo>
          </span>
          {compacto ? (
            insuficiente ? <span className="t-cap txt">{TEXTO_DADOS_INSUFICIENTES}</span> : null
          ) : (
            <span className="badge outline mt-1 h-auto self-start !whitespace-normal bg-white py-1">
              {insuficiente ? TEXTO_DADOS_INSUFICIENTES : `Com base em ${comparaveis} contributos da freguesia.`}
            </span>
          )}
        </>
      ) : (
        <p className="t-sm txt">{vazio}</p>
      )}
      <Fonte fonte={fonte} className="mt-1" />
    </section>
  );
}
