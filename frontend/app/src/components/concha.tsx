"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { AAcordarGlobal } from "@/lib/acordar";
import { PerfilProvider, useEntradaNoOnboarding } from "@/lib/perfil";
import { SaldoProvider, useSaldo } from "@/lib/saldo";
import { MODO_EXEMPLO } from "@/lib/sessao";

type Icone = "casa" | "mais" | "graficos" | "documento" | "contribuir" | "creditos" | "conta";

const ICONES: Record<Icone, string> = {
  casa: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  mais: "M12 5v14M5 12h14",
  graficos: "M5 20V10M12 20V4M19 20v-7",
  documento: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  contribuir: "M12 20V8M7 12l5-5 5 5M5 20h14",
  creditos: "M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5",
  conta: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
};

const ITENS: { href: string; texto: string; icone: Icone; exato?: boolean; separar?: boolean }[] = [
  { href: "/", texto: "Os meus imóveis", icone: "casa", exato: true },
  { href: "/analise/nova", texto: "Nova análise", icone: "mais" },
  { href: "/analises", texto: "Análises", icone: "graficos" },
  { href: "/relatorios", texto: "Relatórios", icone: "documento" },
  { href: "/contribuir", texto: "Contribuir", icone: "contribuir" },
  { href: "/creditos", texto: "Créditos", icone: "creditos", separar: true },
  { href: "/conta", texto: "Conta", icone: "conta" },
];

function Desenho({ icone }: { icone: Icone }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONES[icone]} />
    </svg>
  );
}

function textoSaldo(n: number) {
  return `${n} ${n === 1 ? "crédito" : "créditos"}`;
}

function Navegacao({ aoNavegar }: { aoNavegar?: () => void }) {
  const pathname = usePathname();
  const { creditos } = useSaldo();
  return (
    <nav aria-label="Principal" className="flex flex-col gap-1">
      {ITENS.map((item) => {
        const ativo = item.exato ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={aoNavegar}
            aria-current={ativo ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
              ativo ? "bg-rent-soft text-rent" : "text-ink-2 hover:bg-surface hover:text-ink"
            } ${item.separar ? "mt-4 border-t border-line pt-4 rounded-t-none" : ""}`}
          >
            <Desenho icone={item.icone} />
            <span className="flex-1">{item.texto}</span>
            {item.href === "/creditos" ? (
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-ink-2">
                {creditos ? textoSaldo(creditos.saldo) : "…"}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function Logotipo() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="REII · Os meus imóveis">
      <Image src="/brand/reii-logo.svg" alt="" width={72} height={23} className="h-6 w-auto" priority />
      <span className="hidden text-[10px] font-semibold leading-tight text-ink-2 md:block">
        Real Estate
        <br />
        Investment
        <br />
        Intelligence
      </span>
    </Link>
  );
}

/** A concha do app: barra lateral (em ecrãs pequenos, um menu), faixa de exemplo e aviso «a acordar». */
export function Concha({ children }: { children: ReactNode }) {
  return (
    <SaldoProvider>
      <PerfilProvider>
        {/* usePathname() é dinâmico nas rotas com [id]: sem Suspense o build não pré-renderiza (o fallback mostra a página, para ela não ficar de fora da casca estática) */}
        <Suspense fallback={<main className="mx-auto w-full max-w-5xl px-4 py-8 md:px-8">{children}</main>}>
          <ConchaVisivel>{children}</ConchaVisivel>
        </Suspense>
      </PerfilProvider>
    </SaldoProvider>
  );
}

const FAIXA_EXEMPLO = (
  <div role="status" className="bg-sell-soft px-4 py-2 text-center text-xs font-semibold text-sell">
    Dados de exemplo (só em desenvolvimento)
  </div>
);

function ConchaVisivel({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const pathname = usePathname();
  useEntradaNoOnboarding(pathname);
  // O onboarding ocupa o ecrã todo, sem barra lateral (como no PDF).
  if (pathname === "/onboarding") {
    return (
      <div className="flex min-h-screen flex-col">
        {MODO_EXEMPLO ? FAIXA_EXEMPLO : null}
        <AAcordarGlobal />
        <div className="flex-1">{children}</div>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <header className="flex items-center justify-between border-b border-line px-4 py-3 md:hidden print:hidden">
        <Logotipo />
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls="menu-principal"
          onClick={() => setAberto((a) => !a)}
          className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink"
        >
          {aberto ? "Fechar" : "Menu"}
        </button>
      </header>
      <aside
        id="menu-principal"
        className={`${aberto ? "block" : "hidden"} print:hidden border-b border-line px-3 py-4 md:sticky md:top-0 md:block md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r md:py-6`}
      >
        <div className="mb-8 hidden px-3 md:block">
          <Logotipo />
        </div>
        <Navegacao aoNavegar={() => setAberto(false)} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col bg-page print:bg-white">
        <div className="print:hidden">{MODO_EXEMPLO ? FAIXA_EXEMPLO : null}</div>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:px-8 print:max-w-none print:p-0">
          <div className="print:hidden">
            <AAcordarGlobal />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
