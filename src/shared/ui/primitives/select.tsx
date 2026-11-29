"use client";

import { cva } from "class-variance-authority";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { Icon, type IconName } from "./icon";

export type SelectOption = {
  value: string;
  label: string;
  /** Ikon di kiri teks, misalnya `plus` untuk pilihan "+ Kategori baru". */
  icon?: IconName;
};

const triggerVariants = cva(
  "fc-field flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border-2 px-3 text-left font-body font-semibold",
  {
    variants: {
      size: {
        40: "h-10 text-14",
        42: "h-10.5 text-14",
        46: "h-11.5 text-16",
      },
      tone: {
        /** Di atas latar terang: form dan filter. */
        light: "bg-field text-ink",
        /** Di atas latar gelap: bar aksi transaksi terpilih. */
        dark: "border-cream bg-ink text-cream",
      },
      invalid: { true: "border-danger", false: "" },
    },
    compoundVariants: [{ tone: "light", invalid: false, className: "border-ink" }],
    defaultVariants: { size: 46, tone: "light", invalid: false },
  },
);

const panelVariants = cva(
  "absolute z-50 m-0 flex max-h-72 min-w-full list-none flex-col gap-0.5 overflow-y-auto rounded-xl border-3 border-ink bg-paper p-1.5 text-ink shadow-hard-3 outline-none",
  {
    variants: {
      placement: { bottom: "top-full mt-1.5", top: "bottom-full mb-1.5" },
      align: { start: "left-0", end: "right-0" },
    },
  },
);

const optionVariants = cva("flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-15 whitespace-nowrap select-none", {
  variants: {
    active: { true: "bg-orange-100", false: "" },
    selected: { true: "font-bold", false: "font-semibold" },
  },
});

/** Ruang minimal di bawah pemicu sebelum daftar pilihan dibuka ke atas. */
const MIN_SPACE_BELOW = 300;
/** Jarak minimal daftar pilihan dari tepi kanan layar sebelum daftarnya dirata kanan. */
const EDGE_GAP = 8;

type SelectProps = {
  label: string;
  value: string;
  options: SelectOption[];
  onValueChange: (value: string) => void;
  /** `stack`: label di atas kotak (form). `inline`: label di kiri kotak (filter dan bar aksi). */
  layout?: "stack" | "inline";
  size?: 40 | 42 | 46;
  tone?: "light" | "dark";
  invalid?: boolean;
  /** Dikirim lewat input tersembunyi kalau Select dipakai di dalam <form>. */
  name?: string;
  className?: string;
  labelClassName?: string;
};

/**
 * Pengganti <select> bawaan browser dengan tampilan Flowca: kotak bergaris tinta, daftar pilihan berbayangan
 * keras, pilihan aktif berlatar oranye muda, dan tanda centang di pilihan terpilih.
 * Mengikuti pola ARIA listbox: Panah atas/bawah, Home/End, Enter/Spasi untuk memilih, Esc untuk menutup,
 * dan mengetik huruf awal untuk melompat ke pilihan.
 */
export function Select({
  label,
  value,
  options,
  onValueChange,
  layout = "stack",
  size,
  tone = "light",
  invalid = false,
  name,
  className,
  labelClassName,
}: SelectProps) {
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const buttonId = `${baseId}-button`;
  const listId = `${baseId}-list`;
  const optionId = (index: number) => `${baseId}-option-${index}`;

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [placement, setPlacement] = useState<"bottom" | "top">("bottom");
  const [align, setAlign] = useState<"start" | "end">("start");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];

  useLayoutEffect(() => {
    if (!open || !listRef.current) return;
    // Daftar yang lebih lebar dari kotaknya bisa keluar dari tepi kanan layar, misalnya filter di ujung kanan menu Transaksi.
    if (listRef.current.getBoundingClientRect().right > window.innerWidth - EDGE_GAP) setAlign("end");
    listRef.current.focus();
  }, [open]);

  useEffect(() => {
    // Pilihan yang aktif selalu terlihat walau daftarnya panjang dan bisa digulir.
    if (open) document.getElementById(`${baseId}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, baseId]);

  function show() {
    if (options.length === 0) return;
    const rect = buttonRef.current?.getBoundingClientRect();
    // Daftar dibuka ke atas kalau ruang di bawah sempit, misalnya kotak di dekat tepi bawah layar HP.
    setPlacement(rect && window.innerHeight - rect.bottom < MIN_SPACE_BELOW && rect.top > window.innerHeight - rect.bottom ? "top" : "bottom");
    setAlign("start");
    setActive(Math.max(0, selectedIndex));
    setOpen(true);
  }

  function close(refocus = true) {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  }

  function choose(index: number) {
    const option = options[index];
    if (option && option.value !== value) onValueChange(option.value);
    close();
  }

  function onButtonKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      show();
    }
  }

  function onListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((index) => Math.min(last, index + 1));
        return;
      case "ArrowUp":
        event.preventDefault();
        setActive((index) => Math.max(0, index - 1));
        return;
      case "Home":
        event.preventDefault();
        setActive(0);
        return;
      case "End":
        event.preventDefault();
        setActive(last);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(active);
        return;
      case "Escape":
        event.preventDefault();
        close();
        return;
      case "Tab":
        // Fokus pindah ke elemen berikutnya seperti biasa, daftar cukup ditutup.
        close(false);
        return;
    }
    if (event.key.length === 1 && /\S/.test(event.key)) {
      // Lompat ke pilihan berikutnya yang diawali huruf yang diketik.
      const letter = event.key.toLowerCase();
      const order = [...options.keys()].map((offset) => (active + 1 + offset) % options.length);
      const match = order.find((index) => options[index].label.toLowerCase().startsWith(letter));
      if (match !== undefined) setActive(match);
    }
  }

  return (
    <div className={cn(layout === "stack" ? "flex flex-col gap-1.5" : "flex items-center gap-2", className)}>
      <span id={labelId} onClick={() => buttonRef.current?.focus()} className={cn("text-13 font-bold", labelClassName)}>
        {label}
      </span>
      <div className={cn("relative min-w-0", layout === "stack" && "w-full")}>
        <button
          ref={buttonRef}
          id={buttonId}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-labelledby={`${labelId} ${buttonId}`}
          onClick={() => (open ? close() : show())}
          onKeyDown={onButtonKeyDown}
          className={triggerVariants({ size, tone, invalid })}
        >
          <span className="flex min-w-0 items-center gap-2">
            {selected?.icon && <Icon name={selected.icon} size={16} />}
            {/* Semua label ditumpuk tak terlihat di sel yang sama, jadi lebar kotak inline mengikuti pilihan terpanjang
                (seperti <select> bawaan) dan tidak berubah-ubah saat pilihannya diganti. */}
            <span className="grid min-w-0">
              {layout === "inline" &&
                options.map((option) => (
                  <span key={option.value} aria-hidden="true" className="invisible col-start-1 row-start-1 truncate">
                    {option.label}
                  </span>
                ))}
              <span className="col-start-1 row-start-1 truncate">{selected?.label ?? "Pilih"}</span>
            </span>
          </span>
          <Icon name="chevron-down" size={16} className={cn("flex-none transition-transform", open && "rotate-180")} />
        </button>
        {name && <input type="hidden" name={name} value={value} />}

        {open && (
          <>
            <div aria-hidden="true" onClick={() => close(false)} className="fixed inset-0 z-40" />
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={-1}
              aria-labelledby={labelId}
              aria-activedescendant={optionId(active)}
              onKeyDown={onListKeyDown}
              className={panelVariants({ placement, align })}
            >
              {options.map((option, index) => {
                const isSelected = index === selectedIndex;
                return (
                  <li
                    key={option.value}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => choose(index)}
                    onMouseMove={() => setActive(index)}
                    className={optionVariants({ active: index === active, selected: isSelected })}
                  >
                    {option.icon && <Icon name={option.icon} size={16} />}
                    <span className="flex-1">{option.label}</span>
                    <Icon name="check" size={16} className={isSelected ? "flex-none" : "invisible flex-none"} />
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
