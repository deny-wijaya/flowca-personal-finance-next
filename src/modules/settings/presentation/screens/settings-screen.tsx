import Link from "next/link";
import type { ReactNode } from "react";
import { ProfileForm } from "@/modules/auth/presentation/components/profile-form";
import { SignOutButton } from "@/modules/auth/presentation/components/sign-out-button";
import type { UserVM } from "@/modules/auth/presentation/view-models/user-view-model";
import { CategoryManager } from "@/modules/transaction/presentation/components/category-manager";
import type { CategorySettingsVM } from "@/modules/transaction/presentation/view-models/category-settings-view-model";
import { Card } from "@/shared/ui/primitives/card";
import { Icon } from "@/shared/ui/primitives/icon";

export type SettingsScreenVM = { user: UserVM; categories: CategorySettingsVM };

const LINKS = [
  { href: "/accounts", label: "Akun keuangan" },
  { href: "/terms", label: "Syarat Layanan" },
  { href: "/privacy", label: "Kebijakan Privasi" },
];

/**
 * Layar Pengaturan: profil, kategori, dan link lain. Modul ini agregator seperti `dashboard`: isinya
 * komponen dari modul auth dan transaction. Belum ada desain khusus di design/*.dc.html, jadi tata letaknya
 * mengikuti layar Akun.
 */
export function SettingsScreen({ vm }: { vm: SettingsScreenVM }) {
  return (
    <div className="mx-auto flex w-full max-w-160 flex-col lg:pt-4">
      <header className="px-5 pt-4 pb-2.5">
        <h1 className="m-0 font-display text-28 font-bold">Pengaturan</h1>
      </header>
      <div className="flex flex-col gap-4 px-5 pt-1.5 pb-5">
        <Section id="settings-profile" title="Profil">
          <ProfileForm user={vm.user} />
        </Section>
        <Section id="settings-categories" title="Kategori">
          <CategoryManager vm={vm.categories} />
        </Section>
        <Card as="nav" aria-label="Lainnya" elevation={2} className="flex flex-col p-1.5">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="flex min-h-12 items-center justify-between gap-3 rounded-md px-3 text-15 font-semibold text-ink no-underline hover:bg-orange-100 hover:text-ink">
              {link.label}
              <Icon name="chevron-right" size={16} />
            </Link>
          ))}
        </Card>
        <SignOutButton />
      </div>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card as="section" aria-labelledby={id} elevation={2} className="flex flex-col gap-3.5 p-4.5">
      <h2 id={id} className="m-0 font-display text-20 font-bold">
        {title}
      </h2>
      {children}
    </Card>
  );
}
