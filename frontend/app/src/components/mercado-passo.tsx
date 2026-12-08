"use client";

import Link from "next/link";
import { AvisoInformativo } from "./aviso-informativo";
import { CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO } from "./campos";
import { ComAnalise } from "./com-analise";
import { ResumoImovel } from "./resumo-imovel";
import { SeparadoresDetalhes } from "./separadores-detalhes";
import { Termo } from "./termo";
import { formatarData, formatarEurosM2, formatarNumero, formatarRendaM2 } from "@/lib/formato";
import { LIMIAR_CONTRIBUTOS, TEXTO_DADOS_INSUFICIENTES } from "@/lib/rotulos";
import type { Imovel, Origem, Tipologia, TipoContributo } from "@/lib/tipos";
import { useDados } from "@/lib/use-api";

interface ContributoPublico {
  tipo: TipoContributo;
  eur_m2: number;
  tipologia: Tipologia;
  data_ref: string;
  origem: Origem;
  fonte_url: string | null;
}

/** `GET /api/zonas/{id}/contributos`: só os válidos dos últimos 24 meses. */
interface ContributosZona {
  venda: number;
  renda: number;
  por_origem: Record<string, number>;
  lista: ContributoPublico[];
}

const TEXTO_ORIGEM: Record<Origem, string> = { utilizador: "Utilizador", fonte_publica: "Fonte pública" };
const TEXTO_TIPO: Record<TipoContributo, string> = { venda: "Venda", renda: "Renda" };

function Contagem({ titulo, n }: { titulo: string; n: number }) {
  const suficiente = n >= LIMIAR_CONTRIBUTOS;
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-sm font-bold text-ink-2">
        <Termo termo="contributos">{titulo}</Termo>
      </h2>
      <p className="mt-3 text-2xl font-extrabold tracking-tight">
        {formatarNumero(n)} <span className="text-sm font-semibold text-ink-3">(mínimo {LIMIAR_CONTRIBUTOS})</span>
      </p>
      <p className={`mt-3 text-xs ${suficiente ? "text-rent" : "text-sell"}`}>
        {suficiente ? "Suficientes: a estimativa usa os contributos da freguesia." : TEXTO_DADOS_INSUFICIENTES}
      </p>
    </section>
  );
}

function TabelaContributos({ lista }: { lista: ContributoPublico[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">Contributos válidos da freguesia, dos últimos 24 meses</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs text-ink-3">
            <th scope="col" className="py-2 pr-4 font-semibold">Tipo</th>
            <th scope="col" className="py-2 pr-4 text-right font-semibold">
              <Termo termo="eur_m2">€/m²</Termo>
            </th>
            <th scope="col" className="hidden py-2 pr-4 font-semibold sm:table-cell">Tipologia</th>
            <th scope="col" className="hidden py-2 pr-4 font-semibold sm:table-cell">Data</th>
            <th scope="col" className="py-2 font-semibold">Origem</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((c, i) => (
            <tr key={i} className="border-b border-line last:border-0">
              <th scope="row" className={`py-2 pr-4 text-left font-semibold ${c.tipo === "venda" ? "text-sell" : "text-rent"}`}>
                {TEXTO_TIPO[c.tipo]}
                <span className="block text-xs font-normal text-ink-2 sm:hidden">
                  {c.tipologia} · {formatarData(c.data_ref)}
                </span>
              </th>
              <td className="py-2 pr-4 text-right font-bold">{c.tipo === "renda" ? formatarRendaM2(c.eur_m2) : formatarEurosM2(c.eur_m2)}</td>
              <td className="hidden py-2 pr-4 sm:table-cell">{c.tipologia}</td>
              <td className="hidden py-2 pr-4 sm:table-cell">{formatarData(c.data_ref)}</td>
              <td className="py-2">
                {c.origem === "fonte_publica" && c.fonte_url ? (
                  <a href={c.fonte_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-rent underline underline-offset-2">
                    {TEXTO_ORIGEM[c.origem]}
                  </a>
                ) : (
                  TEXTO_ORIGEM[c.origem]
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DadosDoMercado({ imovel }: { imovel: Imovel }) {
  const c = useDados<ContributosZona>(`/api/zonas/${imovel.zona_id}/contributos`);
  if (c.erro) {
    return (
      <p role="alert" className="rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
        {c.erro.message}{" "}
        <button type="button" onClick={c.recarregar} className="font-semibold underline">
          Tentar de novo
        </button>
      </p>
    );
  }
  if (!c.dados) return <div aria-hidden className="h-64 animate-pulse rounded-xl border border-line bg-surface" />;
  const { venda, renda, por_origem, lista } = c.dados;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Contagem titulo="Contributos de venda" n={venda} />
        <Contagem titulo="Contributos de renda" n={renda} />
      </div>
      <section className="rounded-xl border border-line bg-background p-5">
        <h2 className="text-base font-bold">Contributos da freguesia</h2>
        <p className="mb-3 mt-1 text-xs text-ink-3">
          {formatarNumero(por_origem.fonte_publica ?? 0)} de fontes públicas e {formatarNumero(por_origem.utilizador ?? 0)} de utilizadores. Só contam os válidos dos últimos 24 meses.
        </p>
        {lista.length > 0 ? (
          <TabelaContributos lista={lista} />
        ) : (
          <p className="rounded-lg bg-surface px-4 py-3 text-sm text-ink-2">Ainda não há contributos nesta freguesia. A estimativa usa a referência do INE.</p>
        )}
      </section>
    </div>
  );
}

/** Detalhes · Mercado comparativo: os contributos da freguesia, com a origem, contra a regra dos 5 (RF02, NF05). */
export function MercadoPasso() {
  return (
    <ComAnalise>
      {(analise, imovel, erroImovel) => (
        <div>
          <p className="text-xs font-semibold text-ink-3">Detalhes da análise</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Mercado comparativo</h1>
          <p className="mb-6 mt-2 text-sm text-ink-2">Os preços registados na freguesia e de onde vêm. Analisado em {formatarData(analise.criado_em)}.</p>
          {erroImovel ?? <ResumoImovel imovel={imovel} />}
          <SeparadoresDetalhes analiseId={analise.id} atual="mercado" />
          <div className="space-y-6">
            {imovel ? <DadosDoMercado imovel={imovel} /> : erroImovel ? null : <div aria-hidden className="h-64 animate-pulse rounded-xl border border-line bg-surface" />}
            <AvisoInformativo />
            <div className="flex flex-wrap gap-3">
              <Link href={`/analises/${analise.id}/zona`} className={CLASSE_BOTAO_SECUNDARIO}>
                ← Zona e valorização
              </Link>
              <Link href="/contribuir" className={CLASSE_BOTAO_PRIMARIO}>
                Contribuir com um preço
              </Link>
            </div>
          </div>
        </div>
      )}
    </ComAnalise>
  );
}
