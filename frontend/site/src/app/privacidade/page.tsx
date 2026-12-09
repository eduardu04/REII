import type { Metadata } from "next";

import { privacy } from "@/content/legal";
import { LegalPage } from "@/features/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Que dados o REII guarda, para que servem, quem os trata e que direitos tem ao abrigo do RGPD.",
};

export default function PrivacyPage() {
  return <LegalPage content={privacy} />;
}
