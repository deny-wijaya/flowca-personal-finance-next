import type { ReactNode } from "react";
import { Card } from "@/shared/ui/primitives/card";
import { BackButton } from "./back-button";

/** Email untuk pertanyaan dan permintaan hapus data. Tampil di halaman publik. */
const CONTACT_EMAIL = "denyekayana@gmail.com";

export function ContactLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold break-words">
      {CONTACT_EMAIL}
    </a>
  );
}

/** Kerangka halaman dokumen: tombol kembali, judul, tanggal berlaku, lalu satu kartu berisi semua bagian. */
export function LegalPage({ title, intro, updatedAt, children }: { title: string; intro: string; updatedAt: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-cream">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-5 pt-4 pb-10 lg:py-12">
        <div className="flex h-11 items-center justify-between">
          <BackButton />
          <div className="font-display text-22 font-bold">Flowca</div>
          <span className="w-11" />
        </div>
        <header className="flex flex-col gap-2">
          <h1 className="m-0 font-display text-28 leading-[1.1] font-bold lg:text-36">{title}</h1>
          <p className="m-0 text-15 leading-normal text-ink-600">{intro}</p>
          <p className="m-0 text-13 text-ink-600">Berlaku sejak {updatedAt}</p>
        </header>
        <Card as="article" elevation={4} className="flex flex-col gap-7 p-5 lg:p-8">
          {children}
        </Card>
      </main>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 text-15 leading-relaxed">
      <h2 className="m-0 font-display text-20 leading-tight font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function LegalText({ children }: { children: ReactNode }) {
  return <p className="m-0">{children}</p>;
}

export function LegalList({ items }: { items: { term: string; body: ReactNode }[] }) {
  return (
    <ul className="m-0 flex list-disc flex-col gap-2 pl-5">
      {items.map((item) => (
        <li key={item.term}>
          <strong>{item.term}:</strong> {item.body}
        </li>
      ))}
    </ul>
  );
}
