"use client";

import Link from "next/link";
import { SignOutButton, UserProfile } from "@clerk/nextjs";
import { CLASSE_BOTAO_SECUNDARIO } from "@/components/campos";
import { aspetoClerk } from "@/lib/clerk-aspeto";
import { CLERK_ATIVO } from "@/lib/sessao";

/** Conta: o perfil do Clerk e «Sair» (com login ativo); sempre «Alterar respostas do início». */
export function ContaPagina() {
  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight">Conta</h1>

      <section className="mt-8 rounded-xl border border-line bg-background p-5">
        <h2 className="text-base font-bold">Respostas do início</h2>
        <p className="mt-1 text-sm text-ink-2">A sua situação e o que mais pesa na decisão. Pode mudá-las quando quiser.</p>
        <Link href="/onboarding" className={`${CLASSE_BOTAO_SECUNDARIO} mt-4`}>
          Alterar respostas do início
        </Link>
      </section>

      {CLERK_ATIVO ? (
        <>
          <section className="mt-6 rounded-xl border border-line bg-background p-5">
            <h2 className="text-base font-bold">Sessão</h2>
            <SignOutButton redirectUrl="/entrar">
              <button type="button" className={`${CLASSE_BOTAO_SECUNDARIO} mt-4`}>
                Sair
              </button>
            </SignOutButton>
          </section>
          <div className="mt-6 overflow-x-auto">
            <UserProfile routing="hash" appearance={aspetoClerk} />
          </div>
        </>
      ) : (
        <p role="status" className="mt-6 rounded-lg border border-line bg-surface px-5 py-4 text-sm text-ink-2">
          O login ainda não está configurado neste ambiente.
        </p>
      )}
    </div>
  );
}
