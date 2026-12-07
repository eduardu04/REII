import type { ReactNode } from "react";
import { formatarEuros, formatarEurosMes, formatarPercentagem } from "@/lib/formato";
import { avisosVisiveis } from "@/lib/resultado";
import type { ChaveTermo } from "@/lib/glossario";
import { REGIMES_IRS } from "@/lib/rotulos";
import type { DetalheFiscal, MaisValia, Pressupostos, Resultado } from "@/lib/tipos";
import { Termo } from "./termo";

const NAO_ESTIMADO = "Não estimado";
const semValor = <span className="text-ink-2">{NAO_ESTIMADO}</span>;

/** Fluxos de caixa ano a ano (ano 0 = hoje), das duas estratégias. */
export function TabelaFluxos({ resultado }: { resultado: Resultado }) {
  const anos = Math.max(resultado.vender.fluxos.length, resultado.arrendar.fluxos.length);
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">
        <Termo termo="fluxos_caixa">Fluxos de caixa por ano</Termo>
      </h2>
      <p className="mb-3 mt-1 text-xs text-ink-3">Ano 0 é hoje. Vender: recebe-se o valor líquido e não há mais fluxos. Arrendar: deixa de o receber (negativo no ano 0) e depois entra o fluxo de cada ano, com a venda no último.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-3">
              <th scope="col" className="py-2 pr-4 font-semibold">Ano</th>
              <th scope="col" className="py-2 pr-4 text-right font-semibold text-sell">Vender</th>
              <th scope="col" className="py-2 text-right font-semibold text-rent">Arrendar</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: anos }, (_, ano) => (
              <tr key={ano} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pr-4 text-left font-semibold">{ano}</th>
                <td className="py-2 pr-4 text-right">{ano < resultado.vender.fluxos.length ? formatarEuros(resultado.vender.fluxos[ano]) : "—"}</td>
                <td className="py-2 text-right">{ano < resultado.arrendar.fluxos.length ? formatarEuros(resultado.arrendar.fluxos[ano]) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Linha({ rotulo, termo, children }: { rotulo: string; termo?: ChaveTermo; children: ReactNode }) {
  return (
    <li className="flex items-baseline justify-between gap-4 border-b border-line py-2 last:border-0">
      <span className="text-sm text-ink-2">{termo ? <Termo termo={termo}>{rotulo}</Termo> : rotulo}</span>
      <span className="text-right text-sm font-bold text-ink">{children}</span>
    </li>
  );
}

const euros = (v: number | null) => (v === null ? semValor : formatarEuros(v));

function BlocoMaisValia({ titulo, mv }: { titulo: string; mv: MaisValia | null }) {
  return (
    <div className="mt-4">
      <h3 className="text-sm font-bold">
        <Termo termo="mais_valia">{titulo}</Termo>
      </h3>
      <ul>
        <Linha rotulo="Saldo" termo="mais_valia_saldo">{euros(mv?.saldo ?? null)}</Linha>
        <Linha rotulo="A englobar" termo="mais_valia_englobar">{euros(mv?.a_englobar ?? null)}</Linha>
        <Linha rotulo="Imposto">{euros(mv?.imposto ?? null)}</Linha>
      </ul>
    </div>
  );
}

/** Impostos estimados. Um valor nulo é «Não estimado», com os avisos do resultado a dizer porquê (`semAvisos`: quando a página já os lista). */
export function BlocoFiscal({ fiscal, resultado, semAvisos = false }: { fiscal: DetalheFiscal; resultado: Resultado; semAvisos?: boolean }) {
  const avisos = semAvisos ? [] : avisosVisiveis(resultado);
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">Impostos</h2>
      <ul className="mt-2">
        <Linha rotulo="IMI anual" termo="imi">{euros(fiscal.imi_anual)}</Linha>
        <Linha rotulo="Imposto do Selo" termo="imposto_selo">{euros(fiscal.selo)}</Linha>
        <Linha rotulo="IRS sobre rendas (anual)" termo="irs_rendas">{euros(fiscal.irs_rendas_anual)}</Linha>
      </ul>
      <BlocoMaisValia titulo="Mais-valia vendendo hoje" mv={fiscal.mais_valia_hoje} />
      <BlocoMaisValia titulo="Mais-valia vendendo no fim do horizonte" mv={fiscal.mais_valia_fim} />
      {avisos.length > 0 ? (
        <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-ink-2">
          {avisos.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

type LinhaPressuposto = { campo: keyof Pressupostos; rotulo: string; termo: ChaveTermo; texto: (p: Pressupostos) => string };

const LINHAS_PRESSUPOSTOS: LinhaPressuposto[] = [
  { campo: "valor_venda", rotulo: "Valor de venda hoje", termo: "valor_venda", texto: (p) => formatarEuros(p.valor_venda) },
  { campo: "horizonte_anos", rotulo: "Horizonte", termo: "horizonte", texto: (p) => `${p.horizonte_anos} anos` },
  { campo: "renda_mensal", rotulo: "Renda mensal", termo: "renda_mensal", texto: (p) => formatarEurosMes(p.renda_mensal) },
  { campo: "ocupacao", rotulo: "Taxa de ocupação", termo: "ocupacao", texto: (p) => formatarPercentagem(p.ocupacao) },
  { campo: "manutencao_anual", rotulo: "Manutenção anual", termo: "manutencao_anual", texto: (p) => formatarEuros(p.manutencao_anual) },
  { campo: "condominio_mensal", rotulo: "Condomínio mensal", termo: "condominio_mensal", texto: (p) => formatarEurosMes(p.condominio_mensal) },
  { campo: "custos_venda_pct", rotulo: "Custos de venda", termo: "custos_venda", texto: (p) => formatarPercentagem(p.custos_venda_pct) },
  { campo: "taxa_desconto", rotulo: "Taxa de desconto", termo: "taxa_desconto", texto: (p) => formatarPercentagem(p.taxa_desconto) },
  { campo: "valorizacao_anual", rotulo: "Valorização anual", termo: "valorizacao_anual", texto: (p) => formatarPercentagem(p.valorizacao_anual) },
  { campo: "regime_irs", rotulo: "Regime de IRS", termo: "irs_rendas", texto: (p) => REGIMES_IRS.find((r) => r.valor === p.regime_irs)?.texto ?? p.regime_irs },
  { campo: "taxa_marginal_irs", rotulo: "Taxa marginal de IRS", termo: "taxa_marginal", texto: (p) => (p.taxa_marginal_irs === null ? "Não indicada" : formatarPercentagem(p.taxa_marginal_irs)) },
  { campo: "prestacao_mensal_credito", rotulo: "Prestação do crédito", termo: "prestacao_credito", texto: (p) => (p.prestacao_mensal_credito === null ? "Não indicada" : formatarEurosMes(p.prestacao_mensal_credito)) },
];

/** Os pressupostos usados nas contas, cada um com a sua origem. */
export function TabelaPressupostos({ pressupostos }: { pressupostos: Pressupostos }) {
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-base font-bold">Pressupostos utilizados</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-3">
              <th scope="col" className="py-2 pr-4 font-semibold">Pressuposto</th>
              <th scope="col" className="py-2 pr-4 text-right font-semibold">Valor</th>
              <th scope="col" className="py-2 font-semibold">
                <Termo termo="origem">Origem</Termo>
              </th>
            </tr>
          </thead>
          <tbody>
            {LINHAS_PRESSUPOSTOS.map((l) => (
              <tr key={l.campo} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pr-4 text-left font-medium text-ink-2">
                  <Termo termo={l.termo} rotulo={l.rotulo}>
                    {l.rotulo}
                  </Termo>
                </th>
                <td className="py-2 pr-4 text-right font-bold">{l.texto(pressupostos)}</td>
                <td className="py-2 text-xs text-ink-3">{pressupostos.origem[l.campo] ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
