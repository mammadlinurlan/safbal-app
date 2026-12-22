"use client";

import { useState } from "react";
import Image from "next/image";
import { extras, honeys, type Honey } from "@/lib/products";
import { waLink } from "@/lib/contact";
import BeePerch from "./BeePerch";
import Jar3D from "./Jar3D";
import { WhatsappIcon } from "./icons";

/* Jar height on the card follows the real weight, so 300 qr looks smaller than 900 qr. */
const jarScale: Record<number, number> = { 300: 0.74, 470: 0.86, 900: 1 };

/* Each honey lives in its own painted box. */
const paint: Record<string, string> = {
  cicek: "var(--color-cehrayi)",
  dag: "var(--color-nane)",
  san: "var(--color-sari)",
};

function Box({ color, children, className = "" }: Readonly<{ color: string; children: React.ReactNode; className?: string }>) {
  return (
    <div className={`honey-box relative h-full pt-3 ${className}`} data-tilt="">
      <div className="box-gap absolute inset-x-3 top-1.5 h-2 rounded-full bg-kehreba blur-[3px]" aria-hidden="true" />
      <div className="box-lid absolute -inset-x-1.5 top-0 z-10 h-3 rounded-[2px] bg-tar" aria-hidden="true" />
      <div
        className="box-body relative h-full flex flex-col border-x-2 border-b-2 border-tar/80"
        style={{ backgroundColor: color, boxShadow: "inset 0 3px 0 rgb(34 27 22 / 0.18)" }}
      >
        <span className="absolute top-5 left-1/2 -translate-x-1/2 h-2.5 w-14 rounded-full bg-tar/55 shadow-[inset_0_2px_0_rgba(0,0,0,0.35)]" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}

function HoneyCard({ honey }: Readonly<{ honey: Honey }>) {
  const [index, setIndex] = useState(honey.defaultIndex);
  const size = honey.sizes[index];
  const scale = jarScale[size.grams] ?? 0.9;

  return (
    <Box color={paint[honey.id] ?? "var(--color-ag)"}>
      <article className="flex flex-col flex-1 px-5 sm:px-6 pt-11 pb-6">
        <h3 className="stencil text-[2.6rem] sm:text-5xl">{honey.name}</h3>

        <div className="box-jar relative mt-4 h-72 sm:h-80 -mx-5 sm:-mx-6">
          <span className="absolute bottom-1 inset-x-[22%] h-5 rounded-[50%] bg-tar/25 blur-[7px]" aria-hidden="true" />
          <Jar3D kind={honey.id as "cicek" | "dag" | "san"} grams={size.grams}>
            <Image
              src={size.image}
              alt={`${honey.name}, ${size.grams} qram`}
              width={240}
              height={370}
              className="w-auto object-contain"
              style={{ height: `${scale * 88}%` }}
              sizes="240px"
            />
          </Jar3D>
        </div>

        <p className="mt-4 text-[15px] leading-relaxed flex-1">{honey.description}</p>

        <div className="plate mt-5 px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            {honey.sizes.length > 1 ? (
              <fieldset className="flex gap-1.5">
                <legend className="sr-only">{honey.name} — çəki seçin</legend>
                {honey.sizes.map((s, i) => (
                  <label
                    key={s.grams}
                    className={`press cursor-pointer inline-flex items-center min-h-11 whitespace-nowrap rounded-[3px] px-2.5 text-[13px] font-bold border-2 border-tar ${
                      i === index ? "bg-tar text-sari" : "hover:bg-tar/10"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`size-${honey.id}`}
                      value={s.grams}
                      checked={i === index}
                      onChange={() => setIndex(i)}
                      className="sr-only"
                    />
                    {s.grams} qr
                  </label>
                ))}
              </fieldset>
            ) : (
              <span className="inline-flex items-center min-h-11 rounded-[3px] px-2.5 text-[13px] font-bold border-2 border-tar/25">
                {size.grams} qr
              </span>
            )}
            <p className="leading-none whitespace-nowrap" aria-live="polite">
              <span className="stencil text-4xl">{size.price}</span>
              <span className="ml-1 text-[13px] font-bold">AZN</span>
            </p>
          </div>
        </div>

        <a
          href={waLink(`Salam! ${honey.name}, ${size.grams} qr (${size.price} AZN) sifariş etmək istəyirəm.`)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${honey.name}, ${size.grams} qr sifariş et — WhatsApp`}
          className="plank mt-4 w-full"
        >
          <WhatsappIcon className="w-5 h-5" />
          {size.grams} qr sifariş et
        </a>
      </article>
    </Box>
  );
}

export default function Honeys() {
  return (
    <section id="ballar" className="super" style={{ "--paint": "var(--color-ag)" } as React.CSSProperties}>
      <span className="handhold" aria-hidden="true" />
      <BeePerch className="absolute left-1/2 top-6 -translate-x-1/2 w-20 sm:w-28" yaw={0.5} />
      <div className="mx-auto max-w-[88rem] px-5 sm:px-8 pt-20 sm:pt-28 pb-20 sm:pb-28">
        <div className="grid lg:grid-cols-[1fr_1fr] gap-6 lg:gap-16 items-end mb-12 sm:mb-16">
          <h2 className="stencil text-[clamp(2.25rem,9vw,5.5rem)]">Məhsullarımız</h2>
          <p className="text-lg leading-relaxed text-tar/80 max-w-lg">
            Müxtəlif növ ballar, arı südü, propolis və çiçək tozu — hamısı öz arı ailələrimizdən.
            Çəkini seçin — sifariş birbaşa WhatsApp-a gedir.
          </p>
        </div>

        <div className="-mx-5 px-5 sm:-mx-8 sm:px-8 pt-2 flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-5 sm:scroll-px-8 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0">
          {honeys.map((h) => (
            <div key={h.id} className="w-[85%] shrink-0 snap-start md:w-auto">
              <HoneyCard honey={h} />
            </div>
          ))}
        </div>

        <div className="mt-20 sm:mt-28 grid lg:grid-cols-[1fr_1fr] gap-6 lg:gap-16">
          <div>
            <h3 className="stencil text-[clamp(2.25rem,5vw,4rem)]">Digər arı məhsulları</h3>
            <BeePerch className="hidden lg:block w-52 mt-10 ml-[28%]" yaw={0.9} />
          </div>
          <ul className="border-t-[3px] border-tar">
            {extras.map((e) => (
              <li key={e.id} className="border-b-2 border-tar/15">
                <a
                  href={waLink(`Salam! ${e.name} haqqında məlumat və qiymət öyrənmək istəyirəm.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${e.name} — qiyməti WhatsApp-da soruş`}
                  className="group grid grid-cols-[1fr_auto] items-center gap-4 sm:gap-6 py-5 sm:py-6"
                >
                  <span>
                    <span className="stencil block text-3xl sm:text-4xl">{e.name}</span>
                    <span className="mt-2 block text-[15px] leading-relaxed text-tar/75">{e.note}</span>
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-[3px] border-2 border-tar px-3.5 min-h-11 text-[14px] font-bold transition-[transform,background-color,color] duration-150 ease-(--ease-out) group-hover:bg-tar group-hover:text-sari group-active:scale-[0.97]">
                    <WhatsappIcon className="w-5 h-5" />
                    <span className="hidden sm:inline">Qiyməti soruş</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <Box color="var(--color-mavi)" className="mt-20 sm:mt-28">
          <div className="px-6 sm:px-12 pt-14 pb-10 sm:pb-12 grid lg:grid-cols-[1fr_auto] gap-8 items-end">
            <div>
              <h3 className="stencil text-[clamp(2.25rem,5vw,4rem)]">Restoran, kafe və otellərə</h3>
              <p className="mt-4 text-lg leading-relaxed max-w-2xl">
                Səhər yeməyi süfrəsi, desert, çay yanına — restoran, kafe, otel və digər
                müəssisələrə topdan satış edirik. Qiymət və tədarük şərtləri üçün bizə yazın.
              </p>
            </div>
            <a
              href={waLink("Salam! Müəssisəmiz üçün topdan bal almaq istəyirik. Şərtlər haqqında məlumat verə bilərsiniz?")}
              target="_blank"
              rel="noopener noreferrer"
              className="plank whitespace-nowrap"
            >
              <WhatsappIcon className="w-5 h-5" />
              Topdan sifariş üçün yaz
            </a>
          </div>
        </Box>
      </div>
    </section>
  );
}
