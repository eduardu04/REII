"use client";

import { useState, type FormEvent } from "react";
import { Campo, Cartao, CLASSE_BOTAO_PRIMARIO, CLASSE_ENTRADA, EntradaNumero } from "@/components/campos";
import { casasDoCampo, fracaoParaPercentagem, lerNumero, percentagemParaFracao, textoArredondado } from "@/lib/numeros";
import type { ChaveTermo } from "@/lib/glossario";
import { HORIZONTES, REGIMES_IRS } from "@/lib/rotulos";
import type { Pressupostos, RegimeIRS } from "@/lib/tipos";
import { soErros, validarNumero, type Erros } from "@/lib/validacao";
import { Icone } from "./icone";
import { Termo } from "./termo";

export const ORIGEM_UTILIZADOR = "Indicado por si";

type CampoNumerico = "valor_venda" | "renda_mensal" | "ocupacao" | "manutencao_anual" | "condominio_mensal" | "custos_venda_pct" | "taxa_desconto" | "valorizacao_anual";

interface DefinicaoCampo {
  campo: CampoNumerico;
  etiqueta: string;
  termo: ChaveTermo;
  /** Unidade no campo. `%` = o campo mostra percentagem e a API recebe fração. */
  unidade: string;
  min: number;
  max?: number;
  excluirMin?: boolean;
}

// Limites de `Pressupostos` em backend/app/schemas.py (percentagens já em %).
const CAMPOS: DefinicaoCampo[] = [
  { campo: "valor_venda", etiqueta: "Valor de venda hoje", termo: "valor_venda", unidade: "€", min: 0, max: 100_000_000, excluirMin: true },
  { campo: "renda_mensal", etiqueta: "Renda mensal", termo: "renda_mensal", unidade: "€/mês", min: 0, max: 1_000_000, excluirMin: true },
  { campo: "ocupacao", etiqueta: "Taxa de ocupação", termo: "ocupacao", unidade: "%", min: 50, max: 100 },
  { campo: "manutencao_anual", etiqueta: "Manutenção anual", termo: "manutencao_anual", unidade: "€/ano", min: 0 },
  { campo: "condominio_mensal", etiqueta: "Condomínio mensal", termo: "condominio_mensal", unidade: "€/mês", min: 0 },
  { campo: "custos_venda_pct", etiqueta: "Custos de venda", termo: "custos_venda", unidade: "%", min: 0, max: 15 },
  { campo: "taxa_desconto", etiqueta: "Taxa de desconto", termo: "taxa_desconto", unidade: "%", min: 0, max: 20 },
  { campo: "valorizacao_anual", etiqueta: "Valorização anual", termo: "valorizacao_anual", unidade: "%", min: -10, max: 20 },
];

interface Estado {
  numeros: Record<CampoNumerico, string>;
  horizonte: string;
  regime: RegimeIRS;
  marginal: string;
  prestacao: string;
}

const ePercentagem = (d: DefinicaoCampo) => d.unidade === "%";
const doCampo = (d: DefinicaoCampo, p: Pressupostos): number => (ePercentagem(d) ? fracaoParaPercentagem(p[d.campo]) : p[d.campo]);
const marginalDe = (p: Pressupostos) => (p.taxa_marginal_irs == null ? null : fracaoParaPercentagem(p.taxa_marginal_irs));

/** O que os campos mostram ao abrir: os valores da API arredondados (euros às unidades, percentagens a 2 casas). */
function estadoInicial(p: Pressupostos): Estado {
  return {
    numeros: Object.fromEntries(CAMPOS.map((d) => [d.campo, textoArredondado(doCampo(d, p), casasDoCampo(d.unidade))])) as Record<CampoNumerico, string>,
    horizonte: String(p.horizonte_anos),
    regime: p.regime_irs,
    marginal: textoArredondado(marginalDe(p), casasDoCampo("%")),
    prestacao: textoArredondado(p.prestacao_mensal_credito, casasDoCampo("€/mês")),
  };
}

/**
 * Edição dos pressupostos (passo ②). Mostra cada valor com a sua origem; um valor alterado passa a «Indicado por si».
 * As percentagens vêem-se em pt-PT e seguem para a API como fração.
 */
export function PressupostosForm({
  inicial,
  aoGuardar,
  textoBotao,
}: {
  /** Os pressupostos de partida (da API ou os já editados). A origem de cada valor vem daqui. */
  inicial: Pressupostos;
  aoGuardar: (p: Pressupostos) => void;
  textoBotao: string;
}) {
  const [e, setE] = useState<Estado>(() => estadoInicial(inicial));
  const [erros, setErros] = useState<Erros>({});
  const [original] = useState(inicial); // os valores exatos, que seguem para a API se o campo não mudar
  const [textoInicial] = useState(() => estadoInicial(inicial)); // o que os campos mostraram ao abrir (já arredondado)

  const limpar = (campo: string) => setErros((antes) => (antes[campo] ? { ...antes, [campo]: "" } : antes));
  const mudarNumero = (campo: CampoNumerico, valor: string) => {
    setE((antes) => ({ ...antes, numeros: { ...antes.numeros, [campo]: valor } }));
    limpar(campo);
  };

  // Mudou = o número escrito é outro que não o mostrado ao abrir (D7). Arredondar para o ecrã não conta como mudança.
  const mudou = (d: DefinicaoCampo) => lerNumero(e.numeros[d.campo]) !== lerNumero(textoInicial.numeros[d.campo]);
  const origemDe = (d: DefinicaoCampo) => (mudou(d) ? ORIGEM_UTILIZADOR : original.origem[d.campo]);
  const regimeMudou = e.regime !== original.regime_irs;
  const horizonteMudou = Number(e.horizonte) !== original.horizonte_anos;
  const prestacaoMudou = lerNumero(e.prestacao) !== lerNumero(textoInicial.prestacao);
  const marginalMudou = lerNumero(e.marginal) !== lerNumero(textoInicial.marginal);

  function submeter(ev: FormEvent) {
    ev.preventDefault();
    const encontrados: Erros = {};
    for (const d of CAMPOS) {
      encontrados[d.campo] = validarNumero(e.numeros[d.campo], { obrigatorio: true, min: d.min, max: d.max, excluirMin: d.excluirMin, unidade: ePercentagem(d) ? "%" : d.unidade });
    }
    encontrados.marginal = e.regime === "englobamento" ? validarNumero(e.marginal, { obrigatorio: true, min: 0, max: 53, unidade: "%" }) : "";
    encontrados.prestacao = validarNumero(e.prestacao, { min: 0 });
    const so = soErros(encontrados);
    setErros(so);
    if (Object.keys(so).length) return;

    const origem: Record<string, string> = { ...original.origem };
    const valores = {} as Record<CampoNumerico, number>;
    for (const d of CAMPOS) {
      if (!mudou(d)) {
        valores[d.campo] = original[d.campo]; // sem mexer: o valor exato da API, não o arredondado
        continue;
      }
      const n = lerNumero(e.numeros[d.campo]) as number;
      valores[d.campo] = ePercentagem(d) ? percentagemParaFracao(n) : n;
      origem[d.campo] = ORIGEM_UTILIZADOR;
    }
    if (horizonteMudou) origem.horizonte_anos = ORIGEM_UTILIZADOR;
    if (regimeMudou) origem.regime_irs = ORIGEM_UTILIZADOR;
    if (e.regime === "englobamento" && marginalMudou) origem.taxa_marginal_irs = ORIGEM_UTILIZADOR;
    if (prestacaoMudou) origem.prestacao_mensal_credito = ORIGEM_UTILIZADOR;
    const marginalEscrita = lerNumero(e.marginal);
    const marginal = !marginalMudou ? original.taxa_marginal_irs : marginalEscrita === null ? null : percentagemParaFracao(marginalEscrita);
    aoGuardar({
      ...valores,
      horizonte_anos: Number(e.horizonte) as Pressupostos["horizonte_anos"],
      regime_irs: e.regime,
      taxa_marginal_irs: e.regime === "englobamento" ? marginal : null,
      prestacao_mensal_credito: prestacaoMudou ? lerNumero(e.prestacao) : original.prestacao_mensal_credito,
      origem,
    });
  }

  return (
    <form onSubmit={submeter} noValidate className="space-y-6">
      <Cartao titulo="Valores da análise" descricao="Partimos dos valores do mercado da freguesia. Pode alterar qualquer um; o que alterar passa a constar como «Indicado por si».">
        <div className="grid gap-4 sm:grid-cols-2">
          {CAMPOS.map((d) => (
            <Campo key={d.campo} id={d.campo} etiqueta={d.etiqueta} termo={d.termo} erro={erros[d.campo]} origem={origemDe(d)}>
              <EntradaNumero id={d.campo} valor={e.numeros[d.campo]} aoMudar={(v) => mudarNumero(d.campo, v)} sufixo={d.unidade} erro={erros[d.campo]} />
            </Campo>
          ))}
          <Campo id="horizonte_anos" etiqueta="Horizonte de análise" termo="horizonte" origem={horizonteMudou ? ORIGEM_UTILIZADOR : original.origem.horizonte_anos}>
            <select id="horizonte_anos" value={e.horizonte} onChange={(ev) => setE((a) => ({ ...a, horizonte: ev.target.value }))} className={CLASSE_ENTRADA}>
              {HORIZONTES.map((h) => (
                <option key={h} value={h}>
                  {h} anos
                </option>
              ))}
            </select>
          </Campo>
          <Campo
            id="prestacao"
            etiqueta="Prestação mensal do crédito à habitação"
            termo="prestacao_credito"
            erro={erros.prestacao}
            ajuda="Opcional. Deixe em branco se não tem crédito."
            origem={prestacaoMudou ? ORIGEM_UTILIZADOR : original.origem.prestacao_mensal_credito}
          >
            <EntradaNumero id="prestacao" valor={e.prestacao} aoMudar={(v) => { setE((a) => ({ ...a, prestacao: v })); limpar("prestacao"); }} sufixo="€/mês" erro={erros.prestacao} />
          </Campo>
        </div>
      </Cartao>

      <Cartao titulo={<Termo termo="irs_rendas">IRS sobre as rendas</Termo>} descricao="Como quer que se estime o IRS das rendas.">
        <fieldset>
          <legend className="sr-only">Regime de IRS</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {REGIMES_IRS.map((r) => (
              <label key={r.valor} className={`radio-card has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-rent ${e.regime === r.valor ? "is-on" : ""}`}>
                <input type="radio" name="regime_irs" value={r.valor} checked={e.regime === r.valor} onChange={() => setE((a) => ({ ...a, regime: r.valor }))} className="sr-only" />
                <span aria-hidden className="dot" />
                <span className="flex flex-col gap-1">
                  <span className="font-semibold text-ink">{r.texto}</span>
                  <span className="text-xs text-muted">{r.ajuda}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {e.regime === "englobamento" ? (
          <Campo id="marginal" etiqueta="Taxa marginal de IRS" termo="taxa_marginal" obrigatorio erro={erros.marginal} ajuda="Entre 0 e 53 %." origem={marginalMudou ? ORIGEM_UTILIZADOR : original.origem.taxa_marginal_irs} className="mt-5 max-w-xs">
            <EntradaNumero id="marginal" valor={e.marginal} aoMudar={(v) => { setE((a) => ({ ...a, marginal: v })); limpar("marginal"); }} sufixo="%" erro={erros.marginal} />
          </Campo>
        ) : null}
        {regimeMudou ? <p className="mt-4 text-xs text-ink-3">Origem: {ORIGEM_UTILIZADOR}</p> : original.origem.regime_irs ? <p className="mt-4 text-xs text-ink-3">Origem: {original.origem.regime_irs}</p> : null}
      </Cartao>

      {Object.values(erros).some(Boolean) ? (
        <p role="alert" className="err text-sm">
          Corrija os campos assinalados para continuar.
        </p>
      ) : null}
      <div className="actions justify-end">
        <button type="submit" className={CLASSE_BOTAO_PRIMARIO}>
          {textoBotao}
          <Icone nome="right" />
        </button>
      </div>
    </form>
  );
}
