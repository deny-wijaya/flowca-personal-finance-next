import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { container } from "@/di/container";
import { toUserVM } from "@/modules/auth/presentation/view-models/user-view-model";
import { SettingsScreen } from "@/modules/settings/presentation/screens/settings-screen";
import { toCategorySettings } from "@/modules/transaction/presentation/view-models/category-settings-view-model";
import { ScreenSkeleton } from "../_components/screen-skeleton";

export const metadata: Metadata = { title: "Pengaturan" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  await connection();
  const [user, categories] = await Promise.all([container.auth().currentUser(), container.listCategories().execute()]);
  return <SettingsScreen vm={{ user: toUserVM(user), categories: toCategorySettings(categories) }} />;
}
