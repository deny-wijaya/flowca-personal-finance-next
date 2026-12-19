"use client";

import { useEffect, useState, useTransition } from "react";
import { signInWithGoogleAction } from "../actions";
import type { GoogleButtonStatus } from "./google-button";

/**
 * State tombol Google + pesannya. Dipakai layar Masuk (mobile & desktop) dan Daftar.
 * Kalau berhasil, action mengarahkan browser ke Google dan tombol tetap "loading" sampai halaman berganti.
 */
export function useGoogleSignIn() {
  const [status, setStatus] = useState<GoogleButtonStatus>("idle");
  const [message, setMessage] = useState("");
  const [, startTransition] = useTransition();

  // Tombol Back dari halaman Google bisa memulihkan halaman ini apa adanya (bfcache), termasuk state
  // "loading". Tanpa reset ini tombolnya terkunci selamanya.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setStatus("idle");
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  function start() {
    if (status === "loading") return;
    setStatus("loading");
    setMessage("");
    startTransition(async () => {
      try {
        const result = await signInWithGoogleAction();
        if (result.status === "cancelled") {
          setStatus("idle");
          setMessage("Masuk dengan Google dibatalkan. Kamu bisa coba lagi kapan saja.");
        } else {
          setStatus(result.status);
          if (result.status === "error") setMessage(result.message);
        }
      } catch (error) {
        // redirect() di action sampai ke sini sebagai error khusus Next dan harus diteruskan.
        if (isRedirect(error)) throw error;
        setStatus("error");
        setMessage("Koneksi terputus. Periksa internetmu lalu coba lagi.");
      }
    });
  }

  return { status, message, start };
}

function isRedirect(error: unknown) {
  return typeof error === "object" && error !== null && "digest" in error && String(error.digest).startsWith("NEXT_REDIRECT");
}
