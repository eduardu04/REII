"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CLASSE_BOTAO_PRIMARIO } from "@/components/campos";
import { formatarData } from "@/lib/formato";
import type { Analise, Imovel } from "@/lib/tipos";
import { useDados } from "@/lib/use-api";
import type { Zona } from "@/lib/zona";

const VISTAS = {
  analises: {
    titulo: "Análises",
    descricao: "As análises que já calculou, da mais recente para a mais antiga.",
    textoLigacao: "Ver resultados",
    destino: (id: string) => `/analises/${id}`,
  },
  relatorios: {
    titulo: "Relatórios",
    descricao: "O relatório de cada análise: tudo junto, com fontes, datas e aviso.",
    textoLigacao: "Abrir relatório",
    destino: (id: string) => `/analises/${id}/relatorio`,
  },
};

/** Lista simples das análises do utilizador (mais recentes primeiro); a ligação de cada linha depende da vista (análise ou relatório). */
export function ListaAnalises({ vista }: { vista: "analises" | "relatorios" }) {
  const { titulo, descricao, textoLigacao, destino } = VISTAS[vista];
  const analises = useDados<Analise[]>("/api/analises");
  const imoveis = useDados<Imovel[]>("/api/imoveis");
  const zonas = useDados<Zona[]>("/api/zonas");
  const lista = useMemo(() => [...(analises.dados ?? [])].sort((a, b) => b.criado_em.localeCompare(a.criado_em)), [analises.dados]);

  const nome = (a: Analise) => {
    const imovel = imoveis.dados?.find((i) => i.id === a.imovel_id);
    const zona = imovel ? zonas.dados?.find((z) => z.id === imovel.zona_id) : undefined;
    return imovel ? [imovel.tipologia, zona?.nome].filter(Boolean).join(" · ") : "Imóvel";
  };

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight">{titulo}</h1>
      <p className="mt-2 text-sm text-ink-2">{descricao}</p>
      <div className="mt-8">
        {analises.erro ? (
          <div role="alert" className="rounded-xl border border-sell/30 bg-sell-soft p-5 text-sm">
            <p className="font-semibold text-sell">{analises.erro.message}</p>
            <button type="button" onClick={analises.recarregar} className="mt-2 font-semibold underline">
              Tentar de novo
            </button>
          </div>
        ) : analises.aCarregar ? (
          <div aria-hidden className="h-24 animate-pulse rounded-xl border border-line bg-surface" />
        ) : lista.length === 0 ? (
          <section className="rounded-xl border border-line bg-surface p-8 text-center">
            <h2 className="text-lg font-bold">Ainda não tem análises</h2>
            <p className="mt-2 text-sm text-ink-2">Faça a primeira análise de um imóvel.</p>
            <Link href="/analise/nova" className={`${CLASSE_BOTAO_PRIMARIO} mt-5`}>
              + Nova análise
            </Link>
          </section>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-background">
            {lista.map((a) => (
              <li key={a.id}>
                <Link href={destino(a.id)} className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 transition-colors hover:bg-surface">
                  <span>
                    <span className="block text-sm font-bold text-ink">{nome(a)}</span>
                    <span className="block text-xs text-ink-2">{formatarData(a.criado_em)}</span>
                  </span>
                  <span className="text-sm font-semibold text-rent">{textoLigacao} →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
