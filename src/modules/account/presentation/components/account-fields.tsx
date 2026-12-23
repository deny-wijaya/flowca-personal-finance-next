import { cn } from "@/shared/lib/cn";
import { Checkbox } from "@/shared/ui/primitives/checkbox";
import { Chip } from "@/shared/ui/primitives/chip";
import { fieldLabelClass, fieldMessageClass } from "@/shared/ui/primitives/field.variants";
import { MoneyInput } from "@/shared/ui/primitives/money-input";
import { TextField } from "@/shared/ui/primitives/text-field";
import { ACCOUNT_KIND_OPTIONS, type AccountFormValues } from "../view-models/account-view-model";

type AccountFieldsProps = {
  /** Awalan id input, supaya label tetap unik saat beberapa form terbuka di layar yang sama. */
  idPrefix: string;
  values: AccountFormValues;
  onChange: (values: AccountFormValues) => void;
  errors?: Record<string, string[] | undefined>;
  balanceLabel: string;
  balanceHint: string;
};

/** Isian nama, jenis, dan saldo awal. Dipakai form Tambah akun dan kartu akun yang sedang diubah. */
export function AccountFields({ idPrefix, values, onChange, errors, balanceLabel, balanceHint }: AccountFieldsProps) {
  const set = (patch: Partial<AccountFormValues>) => onChange({ ...values, ...patch });

  return (
    <>
      <input type="hidden" name="kind" value={values.kind} />
      <TextField
        id={`${idPrefix}-name`}
        name="name"
        value={values.name}
        onChange={(event) => set({ name: event.target.value })}
        label="Nama akun"
        placeholder="Misal: BCA, GoPay, Dompet"
        maxLength={40}
        size={46}
        error={errors?.name?.[0]}
      />

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className={cn(fieldLabelClass, "mb-2 p-0")}>Jenis</legend>
        <div role="radiogroup" aria-label="Jenis akun" className="flex flex-wrap gap-2">
          {ACCOUNT_KIND_OPTIONS.map((option) => (
            <Chip key={option.id} behavior="radio" selected={values.kind === option.id} onClick={() => set({ kind: option.id })} className="min-h-11 px-4">
              {option.label}
            </Chip>
          ))}
        </div>
        {errors?.kind && <div className={cn(fieldMessageClass, "text-danger")}>{errors.kind[0]}</div>}
      </fieldset>

      <MoneyInput
        id={`${idPrefix}-balance`}
        name="openingBalance"
        label={balanceLabel}
        tone={values.isDebt ? "coral" : "cyan"}
        prefix={values.isDebt ? "−Rp" : "Rp"}
        value={values.balance}
        onValueChange={(balance) => set({ balance })}
        hint={balanceHint}
        error={errors?.openingBalance?.[0]}
      />
      <label className="flex items-center gap-2.5 text-14 font-semibold">
        <Checkbox name="isDebt" boxSize={18} checked={values.isDebt} onChange={(event) => set({ isDebt: event.target.checked })} />
        Saldonya minus (misalnya tagihan kartu kredit)
      </label>
    </>
  );
}
