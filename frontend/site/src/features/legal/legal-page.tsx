import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { siteConfig } from "@/config/site";
import type { LegalPageContent } from "@/content/legal";

/**
 * Página legal (Privacidade, Aviso legal): título e data à esquerda, as secções em painéis arredondados
 * à direita. Só tipografia e painéis, como o resto do site.
 */
export function LegalPage({ content }: { content: LegalPageContent }) {
  return (
    <section className="bg-white pt-32 pb-24 sm:pt-40 sm:pb-32">
      <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-8">
        <Reveal immediate delay={0.1} className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
          <h1 className="type-display text-ink">{content.title}</h1>
          <p className="type-lead mt-6 text-ink-2">{content.lead}</p>
          <p className="mt-6 text-[0.85rem] text-ink-3">Última atualização: {content.updated}</p>
          <p className="mt-8 rounded-[1.25rem] bg-surface p-5 text-[0.95rem] leading-relaxed text-ink-2">
            Dúvidas sobre esta página? Escreva-nos para{" "}
            <a href={`mailto:${siteConfig.supportEmail}`} className="font-semibold text-rent hover:underline">
              {siteConfig.supportEmail}
            </a>{" "}
            ou veja os{" "}
            <Link href="/contactos" className="font-semibold text-rent hover:underline">
              contactos
            </Link>
            .
          </p>
        </Reveal>

        <div className="space-y-3 lg:col-span-7 lg:col-start-6">
          {content.sections.map((s, i) => (
            <Reveal key={s.title} immediate={i < 2} delay={0.15} index={i} className="rounded-[1.75rem] bg-surface p-7 sm:p-9">
              <h2 className="text-[1.35rem] font-semibold tracking-[-0.02em] text-ink sm:text-[1.5rem]">{s.title}</h2>
              {s.paragraphs?.map((p) => (
                <p key={p} className="mt-4 text-[1rem] leading-relaxed text-ink-2">
                  {p}
                </p>
              ))}
              {s.items && (
                <ul className="mt-4 space-y-3">
                  {s.items.map((it) => (
                    <li key={it} className="rounded-[1rem] bg-white px-4 py-3 text-[0.98rem] leading-relaxed text-ink-2">
                      {it}
                    </li>
                  ))}
                </ul>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
