"use client";

import { useEffect, useRef, useState } from "react";
import { casasDoCampo, fracaoParaPercentagem, lerNumero, percentagemParaFracao, textoArredondado } from "@/lib/numeros";
import type { ChaveTermo } from "@/lib/glossario";
import { HORIZONTES } from "@/lib/rotulos";
import type { Analise, Pressupostos, Resultado } from "@/lib/tipos";
import { useApi } from "@/lib/use-api";
import { soErros, validarNumero, type Erros } from "@/lib/validacao";
import { Campo, CLASSE_BOTAO_SECUNDARIO, CLASSE_ENTRADA, EntradaNumero } from "./campos";
import { ORIGEM_UTILIZADOR } from "./pressupostos-form";

type CampoSimulavel = "valor_venda" | "renda_mensal" | "taxa_desconto" | "ocupacao" | "valorizacao_anual";

// Limites de `Pressupostos` em backend/app/schemas.py (percentagens já em %).
const CAMPOS: { campo: CampoSimulavel; etiqueta: string; termo: ChaveTermo; unidade: string; min: number; max: number; excluirMin?: boolean; pct?: boolean }[] = [
  { campo: "valor_venda", etiqueta: "Valor de venda hoje", termo: "valor_venda", unidade: "€", min: 0, max: 100_000_000, excluirMin: true },
  { campo: "renda_mensal", etiqueta: "Renda mensal", termo: "renda_mensal", unidade: "€/mês", min: 0, max: 1_000_000, excluirMin: true },
  { campo: "taxa_desconto", etiqueta: "Taxa de desconto (juro)", termo: "taxa_desconto", unidade: "%", min: 0, max: 20, pct: true },
  { campo: "ocupacao", etiqueta: "Ocupação", termo: "ocupacao", unidade: "%", min: 50, max: 100, pct: true },
  { campo: "valorizacao_anual", etiqueta: "Valorização anual", termo: "valorizacao_anual", unidade: "%", min: -10, max: 20, pct: true },
];

const ESPERA_MS = 400;

type Textos = Record<CampoSimulavel, string>;

const valorDoCampo = (c: (typeof CAMPOS)[number], p: Pressupostos): number => (c.pct ? fracaoParaPercentagem(p[c.campo]) : p[c.campo]);
/** Os valores da análise como os campos os mostram: arredondados (euros às unidades, percentagens a 2 casas). */
const textosIniciais = (p: Pressupostos): Textos =>
  Object.fromEntries(CAMPOS.map((c) => [c.campo, textoArredondado(valorDoCampo(c, p), casasDoCampo(c.unidade))])) as Textos;

/**
 * Simulação (RF09): muda valor de venda, renda, taxa de desconto, ocupação, valorização anual e horizonte e mostra as contas refeitas por
 * `POST /simular` (sem debitar nem gravar). Espera ~400 ms depois da última alteração; só a última resposta conta.
 * `aoSimular(null)` = voltar aos valores da análise.
 */
export function PainelSimulacao({ analise, aoSimular }: { analise: Analise; aoSimular: (resultado: Resultado | null, pressupostos?: Pressupostos) => void }) {
  const chamar = useApi();
  const original = analise.pressupostos;
  const [textosDaAnalise] = useState<Textos>(() => textosIniciais(original));
  const [textos, setTextos] = useState<Textos>(textosDaAnalise);
  const [horizonte, setHorizonte] = useState(String(original.horizonte_anos));
  const [erros, setErros] = useState<Erros>({});
  const [aCalcular, setACalcular] = useState(false);
  const [erroPedido, setErroPedido] = useState<string | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const sequencia = useRef(0); // cada alteração invalida os pedidos anteriores: a última resposta ganha

  useEffect(
    () => () => {
      clearTimeout(temporizador.current);
      sequencia.current++;
    },
    [],
  );

  // Mudou = outro número que não o mostrado ao abrir; arredondar para o ecrã não conta (D7).
  const mudou = (c: (typeof CAMPOS)[number], t: Textos) => lerNumero(t[c.campo]) !== lerNumero(textosDaAnalise[c.campo]);
  const horizonteMudou = (h: string) => Number(h) !== original.horizonte_anos;
  const alterado = CAMPOS.some((c) => mudou(c, textos)) || horizonteMudou(horizonte);

  function reagir(novos: Textos, novoHorizonte: string) {
    clearTimeout(temporizador.current);
    const minha = ++sequencia.current;
    setACalcular(false);
    setErroPedido(null);
    const encontrados: Erros = {};
    for (const c of CAMPOS) {
      encontrados[c.campo] = validarNumero(novos[c.campo], { obrigatorio: true, min: c.min, max: c.max, excluirMin: c.excluirMin, unidade: c.pct ? "%" : c.unidade });
    }
    const so = soErros(encontrados);
    setErros(so);
    if (Object.keys(so).length) return; // inválido: não se pede nada, o resultado mostrado fica como estava
    if (!CAMPOS.some((c) => mudou(c, novos)) && !horizonteMudou(novoHorizonte)) {
      aoSimular(null);
      return;
    }

    const pressupostos: Pressupostos = { ...original, origem: { ...original.origem }, horizonte_anos: Number(novoHorizonte) as Pressupostos["horizonte_anos"] };
    for (const c of CAMPOS) {
      if (!mudou(c, novos)) continue; // sem mexer: fica o valor exato da análise
      const n = lerNumero(novos[c.campo]) as number;
      pressupostos[c.campo] = c.pct ? percentagemParaFracao(n) : n;
      pressupostos.origem[c.campo] = ORIGEM_UTILIZADOR;
    }
    if (horizonteMudou(novoHorizonte)) pressupostos.origem.horizonte_anos = ORIGEM_UTILIZADOR;

    temporizador.current = setTimeout(async () => {
      setACalcular(true);
      try {
        const resultado = await chamar<Resultado>(`/api/analises/${analise.id}/simular`, { metodo: "POST", corpo: { pressupostos }, repetir: true });
        if (sequencia.current !== minha) return;
        aoSimular(resultado, pressupostos);
      } catch (e) {
        if (sequencia.current === minha) setErroPedido(e instanceof Error ? e.message : "Não foi possível simular.");
      } finally {
        if (sequencia.current === minha) setACalcular(false);
      }
    }, ESPERA_MS);
  }

  function repor() {
    clearTimeout(temporizador.current);
    sequencia.current++;
    setTextos(textosDaAnalise);
    setHorizonte(String(original.horizonte_anos));
    setErros({});
    setErroPedido(null);
    setACalcular(false);
    aoSimular(null);
  }

  return (
    <section aria-label="Simulação" className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">Simular outros valores</h2>
      <p className="mt-1 text-sm text-ink-2">Altere os valores para ver as contas refeitas. A simulação não se guarda e não gasta créditos.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        {CAMPOS.map((c) => (
          <Campo key={c.campo} id={`sim-${c.campo}`} etiqueta={c.etiqueta} termo={c.termo} erro={erros[c.campo]}>
            <EntradaNumero
              id={`sim-${c.campo}`}
              valor={textos[c.campo]}
              aoMudar={(v) => {
                const novos = { ...textos, [c.campo]: v };
                setTextos(novos);
                reagir(novos, horizonte);
              }}
              sufixo={c.unidade}
              erro={erros[c.campo]}
            />
          </Campo>
        ))}
        <Campo id="sim-horizonte" etiqueta="Horizonte" termo="horizonte">
          <select
            id="sim-horizonte"
            value={horizonte}
            onChange={(ev) => {
              setHorizonte(ev.target.value);
              reagir(textos, ev.target.value);
            }}
            className={CLASSE_ENTRADA}
          >
            {HORIZONTES.map((h) => (
              <option key={h} value={h}>
                {h} anos
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3" aria-live="polite">
        {alterado ? (
          <button type="button" onClick={repor} className={CLASSE_BOTAO_SECUNDARIO}>
            Repor valores da análise
          </button>
        ) : null}
        {aCalcular ? <span className="text-sm text-ink-2">A refazer as contas…</span> : null}
      </div>
      {erroPedido ? (
        <p role="alert" className="mt-3 text-sm text-sell">
          {erroPedido}
        </p>
      ) : null}
    </section>
  );
}
