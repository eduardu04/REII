import { Suspense } from "react";
import { EstimativaPasso } from "@/components/estimativa-passo";

export default function Estimativa() {
  return (
    <Suspense>
      <EstimativaPasso />
    </Suspense>
  );
}
