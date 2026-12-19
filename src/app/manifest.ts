import type { MetadataRoute } from "next";

/**
 * Web app manifest. `display: "standalone"` membuat Flowca yang dipasang dari browser
 * ("Add to Home Screen" / "Install app") terbuka seperti aplikasi biasa, tanpa bar URL browser.
 * Icon dibuat oleh scripts/generate-app-icons.mjs.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Flowca",
    short_name: "Flowca",
    description: "Teman kecil untuk keuangan harianmu. Catat pemasukan, pengeluaran, dan anggaran bulanan.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFF6E5",
    theme_color: "#FFF6E5",
    lang: "id",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
