import { Suspense } from "react";
import { DetalhesPasso } from "@/components/detalhes-passo";

export default function Detalhes() {
  return (
    <Suspense>
      <DetalhesPasso />
    </Suspense>
  );
}
