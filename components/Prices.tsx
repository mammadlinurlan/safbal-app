"use client";

import { useState } from "react";
import { priceRows, priceTypes, SAN_PRICE } from "@/lib/products";
import { waLink } from "@/lib/contact";
import BeePerch from "./BeePerch";
import { WhatsappIcon } from "./icons";

type PriceType = (typeof priceTypes)[number];
const maxGrams = Math.max(...priceRows.map((r) => r.grams));

export default function Prices() {
  const [type, setType] = useState<PriceType>(priceTypes[0]);

  return (
    <section id="qiymetler" className="super" style={{ "--paint": "var(--color-nane)" } as React.CSSProperties}>
      <span className="handhold" aria-hidden="true" />
      <BeePerch className="lg:hidden absolute left-1/2 top-5 -translate-x-1/2 w-20" yaw={-0.6} />
      <div className="mx-auto max-w-[88rem] px-5 sm:px-8 pt-20 sm:pt-28 pb-20 sm:pb-28 grid lg:grid-cols-[5fr_7fr] gap-12 lg:gap-20">
        <div>
          <h2 className="stencil text-[clamp(2.75rem,6.5vw,5.25rem)]">
            Qiymət
            <br />
            çəkiyə görədir
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-tar/80 max-w-md">
            Çiçək, dağ və may balının qiyməti eynidir — yalnız bankanın çəkisi fərqlənir.
          </p>
          <p className="mt-4 text-[15px] text-tar/80 max-w-md">
            Şan balı ayrıca satılır: <span className="font-bold text-tar whitespace-nowrap">{SAN_PRICE.grams} qr — {SAN_PRICE.price} AZN</span>
          </p>

          <fieldset className="mt-10">
            <legend className="text-[15px] font-bold mb-3">Hansı bal?</legend>
            <div className="flex flex-wrap gap-2">
              {priceTypes.map((t) => (
                <label
                  key={t}
                  className={`press cursor-pointer inline-flex items-center min-h-11 rounded-[3px] px-4 text-[15px] font-bold border-2 border-tar ${
                    t === type ? "bg-tar text-sari" : "hover:bg-tar/10"
                  }`}
                >
                  <input type="radio" name="price-type" checked={t === type} onChange={() => setType(t)} className="sr-only" />
                  {t}
                </label>
              ))}
            </div>
          </fieldset>
          <BeePerch className="hidden lg:block w-48 mt-20 ml-[22%]" yaw={0.8} />
        </div>

        <div className="self-start">
          <p className="text-[15px] font-semibold text-tar/80 mb-3">Sətrə toxunun — sifariş WhatsApp-a gedir</p>
          {/* Frames hung in the box: bar length = weight, filled with honey */}
          <ul className="border-t-[3px] border-tar">
            {priceRows.map((row) => (
              <li key={row.grams} className="border-b-2 border-tar/15">
                <a
                  href={waLink(`Salam! ${type}, ${row.grams} qr (${row.price} AZN) sifariş etmək istəyirəm.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${type}, ${row.grams} qram — ${row.price} AZN. WhatsApp-da sifariş et`}
                  className="group grid grid-cols-[4.5rem_1fr_auto_auto] sm:grid-cols-[6.5rem_1fr_auto_auto] items-center gap-3 sm:gap-6 py-5 sm:py-6 hover:bg-tar/5 active:bg-tar/10 transition-colors"
                >
                  <span className="flex items-baseline gap-1">
                    <span className="stencil text-3xl sm:text-5xl">{row.grams}</span>
                    <span className="text-[12px] font-bold">qr</span>
                  </span>
                  <span className="relative h-3 rounded-[2px] border-2 border-tar/70 bg-ag/60">
                    <span
                      className="absolute inset-y-0 left-0 bg-kehreba/85 group-hover:bg-kehreba transition-colors"
                      style={{ width: `${(row.grams / maxGrams) * 100}%` }}
                    />
                  </span>
                  <span className="text-right whitespace-nowrap">
                    <span className="stencil text-3xl sm:text-5xl">{row.price}</span>
                    <span className="ml-1 text-[12px] font-bold">AZN</span>
                  </span>
                  <span className="inline-flex w-10 h-10 sm:w-11 sm:h-11 items-center justify-center rounded-[3px] border-2 border-tar transition-[transform,background-color,color] duration-150 ease-(--ease-out) group-hover:bg-tar group-hover:text-sari group-active:scale-90">
                    <WhatsappIcon className="w-5 h-5" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
