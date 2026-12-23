import { Button } from "@/shared/ui/primitives/button";
import { Icon } from "@/shared/ui/primitives/icon";
import { signOutAction } from "../actions";

/** Tombol Keluar di menu Pengaturan. Sama dengan "Keluar" di menu profil: menghapus cookie token lalu membuka Login. */
export function SignOutButton() {
  return (
    <form action={signOutAction} className="m-0">
      <Button type="submit" tone="paper" size={50} font="body-sm" block>
        <Icon name="logout" size={20} />
        <span>Keluar</span>
      </Button>
    </form>
  );
}
