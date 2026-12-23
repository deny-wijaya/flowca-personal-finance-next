import type { Metadata } from "next";
import { PrivacyScreen } from "@/modules/auth/presentation/screens/legal-screens";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

export default function PrivacyPage() {
  return <PrivacyScreen />;
}
