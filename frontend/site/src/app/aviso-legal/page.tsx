import type { Metadata } from "next";

import { legalNotice } from "@/content/legal";
import { LegalPage } from "@/features/legal/legal-page";

export const metadata: Metadata = {
  title: "Aviso legal",
  description: "O REII é informativo: não é uma avaliação certificada nem aconselhamento financeiro, jurídico ou fiscal.",
};

export default function LegalNoticePage() {
  return <LegalPage content={legalNotice} />;
}
