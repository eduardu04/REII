import { Suspense } from "react";
import { AuthPagina } from "@/components/auth-pagina";

export default function Pagina() {
  return (
    <Suspense>
      <AuthPagina modo="registar" />
    </Suspense>
  );
}
