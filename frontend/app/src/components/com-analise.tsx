"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { ErroApi } from "@/lib/api";
import type { Analise, Imovel } from "@/lib/tipos";
import { useDados } from "@/lib/use-api";
import { CLASSE_BOTAO_SECUNDARIO } from "./campos";

/**
 * Carrega a análise da rota (`/analises/[id]/…`) e o seu imóvel; trata «a carregar», o 404 e os outros erros.
 * `erroImovel` é o aviso com «Tentar de novo» quando o pedido do imóvel falhou (`null` se não falhou): as páginas
 * mostram-no no lugar do cartão do imóvel e não deixam esqueletos à espera de um imóvel que não vem (m31).
 */
export function ComAnalise({ children }: { children: (analise: Analise, imovel: Imovel | null, erroImovel: ReactNode) => ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const analise = useDados<Analise>(`/api/analises/${id}`);
  const imovel = useDados<Imovel>(analise.dados ? `/api/imoveis/${analise.dados.imovel_id}` : null);

  if (analise.erro instanceof ErroApi && analise.erro.status === 404) {
    return (
      <section role="alert" className="rounded-xl border border-line bg-background p-6">
        <h1 className="text-xl font-extrabold tracking-tight">Análise não encontrada</h1>
        <p className="mt-2 text-sm text-ink-2">Esta análise não existe ou não é sua.</p>
        <Link href="/" className={`${CLASSE_BOTAO_SECUNDARIO} mt-4`}>
          Os meus imóveis
        </Link>
      </section>
    );
  }
  if (analise.erro) {
    return (
      <p role="alert" className="rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
        {analise.erro.message}{" "}
        <button type="button" onClick={analise.recarregar} className="font-semibold underline">
          Tentar de novo
        </button>
      </p>
    );
  }
  if (!analise.dados) return <div aria-hidden className="h-64 animate-pulse rounded-xl border border-line bg-surface" />;
  const erroImovel = imovel.erro ? (
    <p role="alert" className="mb-6 rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
      {imovel.erro.message}{" "}
      <button type="button" onClick={imovel.recarregar} className="font-semibold underline">
        Tentar de novo
      </button>
    </p>
  ) : null;
  return <>{children(analise.dados, imovel.dados, erroImovel)}</>;
}
