"use client";

import { useReducedMotion } from "motion/react";
import { useState } from "react";

import { Reveal } from "@/components/motion/reveal";
import { SectionIntro } from "@/components/shared/section-heading";
import { steps } from "@/content/home";
import { LiveDemo } from "@/features/demo/live-demo";
import type { SceneId } from "@/features/demo/scenes";
import { cn } from "@/lib/utils";

const SCENES: SceneId[] = ["caracterizacao", "pressupostos", "estimativa", "resultados"];

/**
 * 4 · Os 4 passos. À direita, a app recriada no site: o cursor preenche o imóvel, mostra a origem
 * de cada pressuposto, calcula a análise e simula a valorização. A lista à esquerda segue o passo
 * em que o cursor está; um clique num passo salta para ele.
 */
export function Steps({ data = steps, background = "bg-surface", id }: { data?: { title: string; lead: string; items: { title: string; text: string }[] }; background?: string; id?: string }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();

  return (
    <section id={id} className={cn("scroll-mt-24 py-24 sm:py-32", background)}>
      <div className="shell">
        <SectionIntro title={data.title} lead={data.lead} />

        <div className="mt-14 grid gap-8 lg:mt-20 lg:grid-cols-12 lg:gap-8">
          <div className="flex flex-col lg:col-span-4">
            <ol className="space-y-1" role="tablist" aria-label="Passos da análise">
              {data.items.map((s, i) => {
                const on = i === active;
                return (
                  <li key={s.title}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => setActive(i)}
                      className={cn(
                        "relative w-full overflow-hidden rounded-[1.25rem] px-5 py-5 text-left transition-colors duration-500",
                        on ? (background === "bg-white" ? "bg-surface" : "bg-white") : background === "bg-white" ? "hover:bg-surface/60" : "hover:bg-white/60",
                      )}
                    >
                      <span className="relative flex items-baseline gap-4">
                        <span className={cn("text-[0.85rem] font-semibold tabular transition-colors duration-500", on ? "text-rent" : "text-ink-3")}>
                          0{i + 1}
                        </span>
                        <span
                          className={cn(
                            "text-[1.35rem] font-semibold tracking-[-0.025em] transition-colors duration-500 sm:text-[1.5rem]",
                            on ? "text-ink" : "text-ink/30 hover:text-ink/55",
                          )}
                        >
                          {s.title}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "relative grid pl-9 transition-[grid-template-rows,opacity] duration-500 ease-out-soft",
                          on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                        )}
                      >
                        <span className="overflow-hidden">
                          <span className="block pt-2 text-[0.98rem] leading-relaxed text-ink-2">{s.text}</span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            {!reduce && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="mt-4 ml-5 inline-flex items-center gap-1.5 self-start text-[0.8rem] text-ink-3 hover:text-ink"
              >
                {paused ? "Continuar a demonstração" : "Pausar a demonstração"}
              </button>
            )}
          </div>

          <Reveal className="lg:col-span-8">
            <div className="relative overflow-hidden rounded-[1.75rem] bg-[radial-gradient(120%_90%_at_50%_0%,#145a51_0%,var(--rent-deep)_70%)] p-3 sm:p-6">
              <div className="overflow-hidden rounded-[1rem] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.55)] ring-1 ring-black/10">
                <LiveDemo scenes={SCENES} active={active} onActiveChange={setActive} paused={paused} />
              </div>
              <p className="mt-3 px-1 text-[0.8rem] text-white/70">A app recriada no site, com valores de demonstração. As contas seguem as regras do motor do REII.</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
