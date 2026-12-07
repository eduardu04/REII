"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { SignIn, SignUp } from "@clerk/nextjs";
import { aspetoClerk } from "@/lib/clerk-aspeto";
import { CLERK_ATIVO, rotaSegura } from "@/lib/sessao";

/** Página de entrar ou de registar, no aspeto da marca. Sem Clerk configurado, diz que o login não está ativo. */
export function AuthPagina({ modo }: { modo: "entrar" | "registar" }) {
  const voltar = rotaSegura(useSearchParams().get("voltar"));
  const parametro = voltar === "/" ? "" : `?voltar=${encodeURIComponent(voltar)}`;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-surface px-4 py-10">
      <Image src="/brand/reii-logo.svg" alt="REII" width={120} height={39} priority className="h-9 w-auto text-ink" />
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
        <p role="status" className="max-w-sm rounded-lg border border-line bg-background px-5 py-4 text-center text-sm text-ink-2">
          O login ainda não está configurado neste ambiente.
        </p>
      )}
    </main>
  );
}
