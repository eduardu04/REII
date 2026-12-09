"use client";

import { FotoImovel } from "@/components/foto-imovel";
import { Icone } from "@/components/icone";
import { formatarNumero } from "@/lib/formato";
import { rotuloEstado } from "@/lib/rotulos";
import type { Imovel } from "@/lib/tipos";
import { useTituloDoImovel } from "@/lib/topo";
import { useDados } from "@/lib/use-api";
import type { Zona } from "@/lib/zona";

/** O cartão do imóvel no topo dos passos: a foto (ilustrativa), tipologia e freguesia, área, estado, concelho, ano. */
export function ResumoImovel({ imovel }: { imovel: Imovel | null }) {
  const zonas = useDados<Zona[]>("/api/zonas");
  const zona = imovel ? zonas.dados?.find((z) => z.id === imovel.zona_id) : undefined;
  useTituloDoImovel(imovel ? `${imovel.tipologia}${zona ? ` · ${zona.nome}` : ""}` : null);
  if (!imovel) return <div aria-hidden className="h-32 animate-pulse rounded-xl border border-line bg-surface" />;
  return (
    <section aria-label="Imóvel em análise" className="prop">
      <FotoImovel tamanho="s" prioridade />
      <div className="flex min-w-0 grow flex-col gap-2">
        <h2 className="t-h3">
          {imovel.tipologia}
          {zona ? ` · ${zona.nome}` : ""}
        </h2>
        <div className="metas">
          <span className="meta">
            <Icone nome="area" tamanho={16} />
            {formatarNumero(imovel.area_m2)} m²
          </span>
          <span className="meta">
            <Icone nome="checkc" tamanho={16} />
            {rotuloEstado(imovel.estado)}
          </span>
          {zona ? (
            <span className="meta">
              <Icone nome="pin" tamanho={16} />
              {zona.concelho}
            </span>
          ) : null}
          {imovel.ano_construcao ? (
            <span className="meta">
              <Icone nome="cal" tamanho={16} />
              Construído em {imovel.ano_construcao}
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}
