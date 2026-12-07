import { Suspense } from "react";
import { MercadoPasso } from "@/components/mercado-passo";

export default function Pagina() {
  return (
    <Suspense>
      <MercadoPasso />
    </Suspense>
  );
}
