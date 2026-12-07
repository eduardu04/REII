import { Suspense } from "react";
import { PressupostosPasso } from "@/components/pressupostos-passo";

export default function Pressupostos() {
  return (
    <Suspense>
      <PressupostosPasso />
    </Suspense>
  );
}
