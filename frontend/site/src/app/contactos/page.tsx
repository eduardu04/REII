import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/shared/button-link";
import { siteConfig } from "@/config/site";
import { contact } from "@/content/about";

export const metadata: Metadata = {
  title: "Contactos",
  description: "Como falar com a equipa do REII: apoio e dúvidas, dados pessoais, projeto e parcerias.",
};

/** Página Contactos: o endereço de apoio, os assuntos e as ligações para as respostas que já existem. */
export default function ContactPage() {
  return (
    <section className="bg-white pt-32 pb-24 sm:pt-40 sm:pb-32">
      <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-8">
        <Reveal immediate delay={0.1} className="lg:col-span-5">
          <h1 className="type-display text-ink">{contact.title}</h1>
          <p className="type-lead mt-6 text-ink-2">{contact.lead}</p>
          <ButtonLink href={`mailto:${siteConfig.supportEmail}`} size="lg" className="mt-8">
            {siteConfig.supportEmail}
          </ButtonLink>
        </Reveal>

        <div className="space-y-3 lg:col-span-6 lg:col-start-7">
          <ul className="grid gap-3">
            {contact.subjects.map((s, i) => (
              <li key={s.title}>
                <Reveal immediate delay={0.15} index={i} className="rounded-[1.75rem] bg-surface p-7">
                  <p className="text-[1.3rem] font-semibold tracking-[-0.02em] text-ink">{s.title}</p>
                  <p className="mt-2 text-[1rem] leading-relaxed text-ink-2">{s.text}</p>
                </Reveal>
              </li>
            ))}
          </ul>

          <Reveal immediate delay={0.15} index={3} className="rounded-[1.75rem] bg-rent-deep p-7 text-white">
            <p className="text-[1.1rem] font-semibold">{contact.links.title}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {contact.links.items.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex h-10 items-center rounded-full bg-white/10 px-4 text-[0.92rem] font-medium text-white ring-1 ring-white/15 transition-colors hover:bg-white/20">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
