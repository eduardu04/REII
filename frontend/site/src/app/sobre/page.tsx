import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/shared/button-link";
import { SectionIntro } from "@/components/shared/section-heading";
import { siteConfig } from "@/config/site";
import { aboutContact, aboutHero, aboutWhy, howWeWork, status, team } from "@/content/about";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sobre nós",
  description: "O REII é um projeto de sete estudantes do Iscte: quem somos, porque o criámos, como trabalhamos e em que ponto estamos.",
};

/** Página Sobre nós: quem somos, porquê, a equipa, como trabalhamos, em que ponto estamos e contacto. */
export default function AboutPage() {
  return (
    <>
      {/* Quem somos */}
      <section className="bg-white pt-32 pb-20 sm:pt-40 sm:pb-28">
        <div className="shell grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-8">
          <Reveal immediate delay={0.1} className="lg:col-span-8">
            <p className="type-label text-rent">{aboutHero.label}</p>
            <h1 className="type-display mt-5 max-w-[18ch] text-ink">{aboutHero.title}</h1>
          </Reveal>
          <Reveal immediate delay={0.1} index={2} className="lg:col-span-4 lg:pb-2">
            <p className="type-lead text-ink-2">{aboutHero.lead}</p>
          </Reveal>
        </div>
      </section>

      {/* Porque criámos o REII */}
      <section className="bg-surface py-24 sm:py-32">
        <div className="shell">
          <SectionIntro title={aboutWhy.title} lead={aboutWhy.lead} />
          <ul className="mt-14 grid gap-3 md:grid-cols-3 lg:mt-20">
            {aboutWhy.principles.map((p, i) => (
              <li key={p.title}>
                <Reveal index={i} className={cn("flex h-full flex-col rounded-[1.75rem] p-7 sm:p-9", i === 0 ? "bg-rent text-white" : "bg-white")}>
                  <span className={cn("text-[0.85rem] font-semibold tabular", i === 0 ? "text-mint" : "text-rent")}>0{i + 1}</span>
                  <span className="mt-10 text-[1.75rem] leading-tight font-semibold tracking-[-0.03em]">{p.title}</span>
                  <span className={cn("mt-3 text-[1rem] leading-relaxed", i === 0 ? "text-white/80" : "text-ink-2")}>{p.text}</span>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* A equipa */}
      <section className="bg-white py-24 sm:py-32">
        <div className="shell">
          <SectionIntro title={team.title} lead={team.lead} />
          <ul className="mt-14 grid gap-3 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
            {team.members.map((m, i) => (
              <li key={m.name}>
                <Reveal index={i} className="flex h-full min-h-[12rem] flex-col justify-between rounded-[1.75rem] bg-surface p-7">
                  <span className="text-[1.3rem] leading-tight font-semibold tracking-[-0.02em] text-ink">{m.name}</span>
                  <span className="mt-8">
                    <span className="block text-[0.95rem] font-semibold text-rent">{m.role}</span>
                    <span className="mt-1 block text-[0.92rem] text-ink-2">{m.area}</span>
                  </span>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Como trabalhamos */}
      <section className="bg-surface py-24 sm:py-32">
        <div className="shell">
          <SectionIntro title={howWeWork.title} />
          <ul className="mt-14 grid gap-3 md:grid-cols-3 lg:mt-20">
            {howWeWork.items.map((t, i) => (
              <li key={t.name}>
                <Reveal index={i} className="flex h-full min-h-[14rem] flex-col justify-between rounded-[1.75rem] bg-white p-7 sm:p-9">
                  <span className="text-[2.5rem] leading-none font-semibold tracking-[-0.05em] text-ink">{t.name}</span>
                  <span className="mt-10 text-[1rem] leading-relaxed text-ink-2">{t.text}</span>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Em que ponto estamos */}
      <section className="bg-rent-deep py-24 text-white sm:py-32">
        <div className="shell">
          <SectionIntro title={status.title} tone="light" />
          <div className="mt-14 grid gap-3 lg:mt-20 lg:grid-cols-2">
            {[status.now, status.next].map((col, i) => (
              <Reveal key={col.title} index={i} className={cn("rounded-[1.75rem] p-7 sm:p-9", i === 0 ? "bg-white text-ink" : "bg-white/[0.06] ring-1 ring-white/10")}>
                <p className={cn("text-[1.4rem] font-semibold tracking-[-0.02em]", i === 0 ? "text-ink" : "text-white")}>{col.title}</p>
                <ul className="mt-6 space-y-2">
                  {col.items.map((it) => (
                    <li key={it} className={cn("rounded-[1rem] px-4 py-3 text-[1rem]", i === 0 ? "bg-surface text-ink-2" : "bg-white/[0.06] text-white/80")}>
                      {it}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Contacto */}
      <section className="bg-white py-24 sm:py-32">
        <div className="shell">
          <Reveal className="flex flex-col gap-8 rounded-[1.75rem] bg-surface p-7 sm:p-12 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <h2 className="type-h2 text-ink">{aboutContact.title}</h2>
              <p className="type-lead mt-5 text-ink-2">{aboutContact.lead}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ButtonLink href={`mailto:${siteConfig.supportEmail}`} size="lg">
                {siteConfig.supportEmail}
              </ButtonLink>
              <Link href="/contactos" className="px-2 text-[0.95rem] font-semibold text-rent hover:underline">
                Ver contactos
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
