import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // Mengizinkan HP di jaringan Wi-Fi yang sama membuka dev server lewat IP laptop (misalnya
  // http://192.168.18.4:3200). Tanpa ini, Next memblokir file JavaScript dev dan tombol di HP tidak bereaksi.
  // Hanya berlaku untuk `next dev`.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  turbopack: {
    // Ada package-lock.json di home directory; root dikunci ke folder proyek ini.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
