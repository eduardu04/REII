"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { SignIn, SignUp } from "@clerk/nextjs";
import { aspetoClerk } from "@/lib/clerk-aspeto";
import { CLERK_ATIVO, rotaSegura } from "@/lib/sessao";
import { SITE_URL } from "@/lib/site";

const TEXTO = {
  entrar: {
    titulo: "Vender ou arrendar? Veja os dois caminhos lado a lado.",
    lead: "Entre para voltar aos seus imóveis, às análises que já fez e aos seus créditos.",
  },
  registar: {
    titulo: "Crie a sua conta e veja os números da sua casa.",
    lead: "Com a conta, guarda os seus imóveis e as análises, e pode voltar a cada uma para simular outros pressupostos.",
  },
};

const PONTOS = [
  { titulo: "Estimativa de mercado grátis", texto: "A análise completa gasta 19 créditos; rever e simular não gastam." },
  { titulo: "Cada número com a sua fonte", texto: "INE, Banco de Portugal (BPstat) e contributos dos utilizadores, com o período." },
  { titulo: "A IA explica, a decisão é sua", texto: "Os números vêm do motor de cálculo; a IA só os explica em linguagem simples." },
];

/**
 * Página de entrar ou de registar, no aspeto da marca: um painel verde com o que o REII faz e, ao lado,
 * o formulário do Clerk. Só a apresentação mudou: o <SignIn>/<SignUp> recebe as mesmas rotas e redirecionamentos.
 * Sem Clerk configurado, diz que o login não está ativo.
 */
export function AuthPagina({ modo }: { modo: "entrar" | "registar" }) {
  const voltar = rotaSegura(useSearchParams().get("voltar"));
  const parametro = voltar === "/" ? "" : `?voltar=${encodeURIComponent(voltar)}`;
  const t = TEXTO[modo];

  return (
    <main className="grid min-h-screen grid-cols-1 bg-page lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Painel da marca (no telemóvel fica só o logótipo e o título, por cima do formulário) */}
      <section className="relative overflow-hidden bg-[radial-gradient(120%_90%_at_0%_0%,#145a51_0%,#0f4c45_45%,#0a3632_100%)] px-6 pt-8 pb-10 text-white sm:px-10 lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-12">
        <span aria-hidden className="pointer-events-none absolute -right-32 -bottom-40 size-[28rem] rounded-full bg-white/[0.04]" />
        <span aria-hidden className="pointer-events-none absolute -right-10 -bottom-16 size-[16rem] rounded-full bg-white/[0.05]" />

        {SITE_URL ? (
          <a href={SITE_URL} aria-label="REII · voltar ao site" className="relative block self-start">
            <Image src="/brand/reii-logo.svg" alt="REII" width={120} height={39} priority className="h-8 w-auto brightness-0 invert" />
          </a>
        ) : (
          <Image src="/brand/reii-logo.svg" alt="REII" width={120} height={39} priority className="relative h-8 w-auto self-start brightness-0 invert" />
        )}

        <div className="relative mt-10 max-w-xl lg:mt-0">
          <h1 className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[2.6rem] lg:text-[3.2rem]">{t.titulo}</h1>
          <p className="mt-5 max-w-md text-[1rem] leading-relaxed text-white/75 sm:text-[1.05rem]">{t.lead}</p>

          <div className="mt-8 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#fbf1eb] px-3.5 py-1.5 text-[0.85rem] font-semibold text-[#b4532a]">Vender hoje</span>
            <span className="self-center text-[0.85rem] text-white/60">ou</span>
            <span className="rounded-full bg-[#e6efeb] px-3.5 py-1.5 text-[0.85rem] font-semibold text-[#0f4c45]">Arrendar 3, 5, 10 ou 15 anos</span>
          </div>

          <ul className="mt-10 hidden gap-3 lg:grid">
            {PONTOS.map((p) => (
              <li key={p.titulo} className="rounded-2xl bg-white/[0.07] px-5 py-4 ring-1 ring-white/10 backdrop-blur-sm">
                <p className="text-[0.98rem] font-semibold">{p.titulo}</p>
                <p className="mt-1 text-[0.88rem] leading-relaxed text-white/70">{p.texto}</p>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-10 hidden text-[0.8rem] text-white/55 lg:block">
          Informativo. Não é aconselhamento financeiro, jurídico ou fiscal, nem avaliação certificada.
        </p>
      </section>

      {/* Formulário */}
      <section className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:py-12">
        <div className="w-full max-w-[26rem]">
          {SITE_URL ? (
            <a href={SITE_URL} className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-rent">
              <span aria-hidden>←</span> Voltar ao site
            </a>
          ) : null}
          {CLERK_ATIVO ? (
            modo === "entrar" ? (
              <SignIn
                path="/entrar"
                signUpUrl={`/registar${parametro}`}
                fallbackRedirectUrl={voltar}
                forceRedirectUrl={voltar === "/" ? undefined : voltar}
                appearance={aspetoClerk}
              />
            ) : (
              <SignUp
                path="/registar"
                signInUrl={`/entrar${parametro}`}
                fallbackRedirectUrl={voltar}
                forceRedirectUrl={voltar === "/" ? undefined : voltar}
                appearance={aspetoClerk}
              />
            )
          ) : (
            <p role="status" className="rounded-2xl border border-line bg-background px-6 py-5 text-center text-sm leading-relaxed text-ink-2">
              O login ainda não está configurado neste ambiente.
            </p>
          )}
          <p className="mt-6 text-center text-xs leading-relaxed text-ink-3">
            O nome e o email ficam no Clerk, o serviço de autenticação. A nossa base de dados guarda só o identificador da conta.
          </p>
        </div>
      </section>
    </main>
  );
}
