import { Reveal } from "@/components/motion/reveal";
import { siteConfig } from "@/config/site";
import { packPriceLabel, packs, pricesAnnounced, pricingPacks } from "@/content/pricing";
import { formatEuro } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * 1 · Abertura da página Preços, em verde como o rodapé, no padrão das páginas de planos do Claude e do ChatGPT:
 * título curto ao centro e os três planos logo a seguir, sem imagens. Cada plano diz para quem é,
 * quanto custa, um botão e o que entrega ("Inclui" / "Tudo do anterior, mais").
 */
export function PricingPacks() {
  return (
    <section id="pacotes" data-hero-dark className="scroll-mt-24 bg-rent-deep pt-36 pb-24 text-white sm:pt-44 sm:pb-32">
      <div className="shell">
        <Reveal immediate delay={0.1} className="mx-auto max-w-2xl text-center">
          <h1 className="type-display text-white">{pricingPacks.title}</h1>
          <p className="type-lead mt-6 text-white/70">{pricingPacks.lead}</p>
        </Reveal>

        <ul className="mx-auto mt-14 grid max-w-6xl gap-3 sm:mt-20 lg:grid-cols-3">
          {packs.map((p, i) => {
            // Sobre o verde: os planos em verde translúcido; o destacado em branco.
            const dark = !p.featured;
            return (
              <li key={p.id}>
                <Reveal
                  immediate
                  delay={0.2}
                  index={i}
                  className={cn("flex h-full flex-col rounded-[1.75rem] p-8", dark ? "bg-white/[0.06] text-white ring-1 ring-white/10" : "bg-white text-ink")}
                >
                  <div className="flex min-h-7 items-center justify-between gap-3">
                    <h2 className="text-[1.5rem] font-semibold tracking-[-0.03em]">{p.name}</h2>
                  </div>
                  <p className={cn("mt-1.5 text-[0.95rem]", dark ? "text-white/70" : "text-ink-2")}>{p.audience}</p>

                  <p className="mt-8 flex items-baseline gap-2">
                    <span className="text-[3.25rem] leading-none font-semibold tracking-[-0.05em] tabular">{p.credits}</span>
                    <span className={cn("text-[0.9rem]", dark ? "text-white/65" : "text-ink-3")}>créditos</span>
                  </p>
                  <p className={cn("mt-3 text-[0.9rem]", dark ? "text-white/75" : "text-ink-2")}>
                    {packPriceLabel(p, formatEuro)}
                    {pricesAnnounced && " · pagamento único"}
                  </p>

                  <a
                    href={siteConfig.signUpUrl}
                    className={cn(
                      "mt-8 flex h-12 items-center justify-center rounded-full text-[0.95rem] font-semibold transition-colors",
                      dark ? "bg-white text-rent-deep hover:bg-cream" : "bg-rent text-white hover:bg-rent-deep",
                    )}
                  >
                    Escolher {p.name}
                  </a>

                  <p className={cn("mt-9 text-[0.9rem] font-semibold", dark ? "text-white" : "text-ink")}>{p.includesTitle}:</p>
                  <ul className="mt-4 flex-1 space-y-3">
                    {p.items.map((f, j) => (
                      <li key={f} className={cn("text-[0.95rem] leading-snug", dark ? "text-white/80" : "text-ink-2")}>
                        {j === 0 ? <b className={cn("font-semibold", dark ? "text-white" : "text-ink")}>{f}</b> : f}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </li>
            );
          })}
        </ul>

        <Reveal immediate delay={0.4} className="mx-auto mt-10 max-w-3xl text-center text-[0.92rem] leading-relaxed text-white/65">
          {pricingPacks.facts.join("  ·  ")}
          {!pricesAnnounced && <span className="mt-2 block text-white/50">{pricingPacks.tbaNote}</span>}
        </Reveal>
      </div>
    </section>
  );
}
