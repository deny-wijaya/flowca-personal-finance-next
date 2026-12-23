"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/shared/ui/primitives/icon";
import { IconButton } from "@/shared/ui/primitives/icon-button";

/**
 * `navigation.canGoBack` hanya bernilai true kalau halaman sebelumnya juga di Flowca, sedangkan `history.length`
 * ikut menghitung tab kosong dan situs lain. Browser lama tanpa Navigation API dianggap tidak punya riwayat.
 */
function canGoBack() {
  return (window as { navigation?: { canGoBack: boolean } }).navigation?.canGoBack ?? false;
}

/**
 * Kembali ke halaman sebelumnya, misalnya form Daftar yang sedang diisi.
 * Kalau halaman dibuka langsung dari link, tujuannya layar Masuk.
 */
export function BackButton() {
  const router = useRouter();
  return (
    <IconButton aria-label="Kembali" elevation={1} onClick={() => (canGoBack() ? router.back() : router.push("/login"))}>
      <Icon name="chevron-left" size={20} />
    </IconButton>
  );
}
