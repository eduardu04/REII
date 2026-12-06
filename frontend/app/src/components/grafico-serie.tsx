"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatarEuros, formatarEurosM2 } from "@/lib/formato";
import type { Ponto } from "@/lib/tipos";

/** Série de preços de venda por m² (INE), em área. Os valores e os períodos vêm todos da API. */
export function GraficoSerie({ pontos, descricao }: { pontos: Ponto[]; descricao: string }) {
  return (
    <div role="img" aria-label={descricao} className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={pontos} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="enchimento-serie" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f4c45" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#0f4c45" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e6e6e1" vertical={false} />
          <XAxis dataKey="periodo" tick={{ fontSize: 11, fill: "#56615e" }} tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis
            tick={{ fontSize: 11, fill: "#56615e" }}
            tickLine={false}
            axisLine={false}
            width={70}
            domain={["auto", "auto"]}
            tickFormatter={(v: number) => formatarEuros(v)}
          />
          <Tooltip formatter={(v) => [formatarEurosM2(Number(v)), "Venda"]} labelFormatter={(l) => String(l)} />
          <Area type="monotone" dataKey="valor" stroke="#0f4c45" strokeWidth={2} fill="url(#enchimento-serie)" dot={{ r: 3, fill: "#0f4c45" }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
