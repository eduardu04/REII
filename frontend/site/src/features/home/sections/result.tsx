"use client";

import { useState } from "react";

import { Reveal } from "@/components/motion/reveal";
import { SectionIntro } from "@/components/shared/section-heading";
import { product } from "@/content/home";
import { LiveDemo } from "@/features/demo/live-demo";
import type { SceneId } from "@/features/demo/scenes";
import { cn } from "@/lib/utils";

const SCENES: SceneId[] = ["imoveis", "mercado", "relatorio"];

/**
 * 5 · O produto. Secção verde com a app recriada no site: o cursor abre «Os meus imóveis», mostra os
 * contributos da freguesia no «Mercado comparativo» e o relatório. Os separadores seguem o cursor.
 */
export function Result() {
  const [active, setActive] = useState(0);

  return (
    <section className="bg-rent-deep py-24 text-white sm:py-32">
      <div className="shell">
        <SectionIntro title={product.title} lead={product.lead} tone="light" />

        <div className="mt-14 lg:mt-20">
          <div role="tablist" aria-label="Ecrãs da app" className="grid gap-2 sm:grid-cols-3">
            {product.screens.map((s, i) => {
              const on = i === active;
              return (
                <button
                  key={s.label}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActive(i)}
                  className={cn("relative overflow-hidden rounded-[1.25rem] px-5 py-4 text-left transition-colors duration-500", on ? "bg-white/10" : "hover:bg-white/5")}
                >
                  <span className={cn("relative block text-[1.05rem] font-semibold transition-colors duration-500", on ? "text-white" : "text-white/40")}>{s.label}</span>
                  <span className={cn("relative mt-1 hidden text-[0.88rem] transition-colors duration-500 sm:block", on ? "text-white/65" : "text-white/30")}>{s.text}</span>
                </button>
              );
            })}
          </div>

          <Reveal className="mt-6">
            <div className="relative overflow-hidden rounded-[1.5rem] bg-white/5 p-2 ring-1 ring-white/10 sm:p-3">
              <div className="overflow-hidden rounded-[1rem]">
                <LiveDemo scenes={SCENES} active={active} onActiveChange={setActive} height={{ wide: 640, compact: 820 }} />
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
