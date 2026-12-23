import type { Metadata } from "next";
import { TermsScreen } from "@/modules/auth/presentation/screens/legal-screens";

export const metadata: Metadata = { title: "Syarat Layanan" };

export default function TermsPage() {
  return <TermsScreen />;
}
