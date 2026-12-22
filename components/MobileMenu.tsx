"use client";

import { useEffect, useRef, useState } from "react";
import { INSTAGRAM, PHONE_DISPLAY, PHONE_TEL, waLink } from "@/lib/contact";
import { InstagramIcon, PhoneIcon, WhatsappIcon } from "./icons";

/* Each link is a box of the hive, in the paint of the section it opens. */
const boxes = [
  { label: "Ballar", href: "#ballar", paint: "var(--color-ag)" },
  { label: "Qiymətlər", href: "#qiymetler", paint: "var(--color-nane)" },
  { label: "Hekayə", href: "#hekaye", paint: "var(--color-yasil)", dark: true },
  { label: "Harada almalı", href: "#harada", paint: "var(--color-cehrayi)" },
];

/** Phones and tablets: a burger that stays on screen and opens the hive menu. */
export default function MobileMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const show = () => { dialog.current?.showModal(); setOpen(true); };
  const hide = () => dialog.current?.close();

  // The burger is gone on wide screens, so an open menu must go with it.
  useEffect(() => {
    const wide = matchMedia("(min-width: 1024px)");
    const close = () => { if (wide.matches) dialog.current?.close(); };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  return (
    <div className="lg:hidden">
      <button type="button" onClick={show} aria-label="Menyunu aç" aria-haspopup="dialog" aria-expanded={open} className="menu-button menu-fixed">
        <span className="menu-lines" aria-hidden="true"><i /><i /><i /></span>
      </button>

      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label="Menyu" className="menu">
        <div className="menu-lid">
          <span className="stencil text-2xl text-sari">Menyu</span>
          <button type="button" onClick={hide} aria-label="Menyunu bağla" className="menu-button">
            <span className="menu-lines menu-cross" aria-hidden="true"><i /><i /><i /></span>
          </button>
        </div>

        <nav aria-label="Bölmələr" className="menu-stack">
          {boxes.map((b, i) => (
            <a
              key={b.href}
              href={b.href}
              onClick={hide}
              className={`menu-box ${b.dark ? "on-dark text-sari" : ""}`}
              style={{ backgroundColor: b.paint, "--i": i } as React.CSSProperties}
            >
              <span className="menu-hold" aria-hidden="true" />
              <span className="stencil text-[clamp(2rem,9.5vw,3.25rem)]">{b.label}</span>
            </a>
          ))}
        </nav>

        <div className="menu-foot" style={{ "--i": boxes.length } as React.CSSProperties}>
          <a href={waLink("Salam! Saf Bal sifariş etmək istəyirəm.")} target="_blank" rel="noopener noreferrer" className="plank w-full">
            <WhatsappIcon className="w-5 h-5" />
            WhatsApp-da sifariş et
          </a>
          <div className="mt-2 flex items-center justify-between gap-4">
            <a href={`tel:${PHONE_TEL}`} className="inline-flex min-h-11 items-center gap-2 font-bold">
              <PhoneIcon className="w-5 h-5" />
              {PHONE_DISPLAY}
            </a>
            <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 font-bold">
              <InstagramIcon className="w-5 h-5" />
              Instagram
            </a>
          </div>
        </div>
      </dialog>
    </div>
  );
}
