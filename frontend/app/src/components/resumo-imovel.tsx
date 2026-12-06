"use client";

import { formatarNumero } from "@/lib/formato";
import { rotuloEstado } from "@/lib/rotulos";
import type { Imovel } from "@/lib/tipos";
import { useDados } from "@/lib/use-api";
import type { Zona } from "@/lib/zona";

/** O cartão do imóvel no topo dos passos ② e ③: tipologia e freguesia, área, estado, ano. */
export function ResumoImovel({ imovel }: { imovel: Imovel | null }) {
  const zonas = useDados<Zona[]>("/api/zonas");
  if (!imovel) return <div aria-hidden className="mb-6 h-20 animate-pulse rounded-xl border border-line bg-surface" />;
  const zona = zonas.dados?.find((z) => z.id === imovel.zona_id);
  return (
    <section aria-label="Imóvel" className="mb-6 rounded-xl border border-line bg-background p-5">
      <h2 className="text-lg font-bold">
        {imovel.tipologia}
        {zona ? ` · ${zona.nome}` : ""}
      </h2>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
        <li>{formatarNumero(imovel.area_m2)} m²</li>
        <li>{rotuloEstado(imovel.estado)}</li>
        {zona ? <li>{zona.concelho}</li> : null}
        {imovel.ano_construcao ? <li>Construído em {imovel.ano_construcao}</li> : null}
      </ul>
    </section>
  );
}
