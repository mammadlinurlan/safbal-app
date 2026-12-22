import Image from "next/image";
import { PHONE_DISPLAY, PHONE_TEL, waLink } from "@/lib/contact";
import { PhoneIcon, WhatsappIcon } from "./icons";

const nav = [
  { label: "Ballar", href: "#ballar" },
  { label: "Qiymətlər", href: "#qiymetler" },
  { label: "Hekayə", href: "#hekaye" },
  { label: "Harada almalı", href: "#harada" },
];

/* The hive's travel stencil: where the colonies are carried each season. */
const route = ["Masallı", "Astara", "Yardımlı", "Lerik"];

function Arrow({ className = "" }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M4 12h15M13 6l6 6-6 6" strokeLinecap="square" />
    </svg>
  );
}

function TravelPlate({ className = "" }: Readonly<{ className?: string }>) {
  return (
    <div className={`plate px-5 py-4 sm:px-7 sm:py-6 ${className}`}>
      <p className="text-[13px] font-semibold">Arılarımızın yolu</p>
      <ol className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1" aria-label="Masallı, Astara, Yardımlı, Lerik">
        {route.map((stop, i) => (
          <li key={stop} className="paint-in flex items-center gap-2" style={{ "--d": `${200 + i * 60}ms` } as React.CSSProperties}>
            {i > 0 && <Arrow className="w-4 h-4 sm:w-5 sm:h-5 text-kehreba" />}
            <span className="stencil text-2xl sm:text-3xl">{stop}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/*
  The opening film. The scene itself is drawn by BeeStage behind this markup;
  here are only the titles, so they stay real, selectable text.
*/
export default function Hero() {
  return (
    <header id="top" className="relative z-[1]">
      <div id="film" className="film">
        <div className="film-frame">
          <div className="film-vignette" data-vignette aria-hidden="true" />

          <div className="film-title film-title-first" data-title="1">
            <div className="film-haze" aria-hidden="true" />
            {/* Brand and navigation */}
            <div className="relative mx-auto w-full max-w-[88rem] px-5 sm:px-8 pt-4 sm:pt-6 flex items-center justify-between gap-6">
              <a href="#top" aria-label="Saf Bal — əvvələ qayıt" className="shrink-0 press">
                <Image src="/logo.png" alt="Saf Bal" width={1948} height={508} className="h-9 sm:h-11 w-auto" preload />
              </a>
              <nav aria-label="Bölmələr" className="hidden lg:flex items-center gap-8">
                {nav.map((item) => (
                  <a key={item.href} href={item.href} className="text-[15px] font-semibold underline-offset-[6px] decoration-2 hover:underline">
                    {item.label}
                  </a>
                ))}
              </nav>
              <a href={`tel:${PHONE_TEL}`} className="plank hidden sm:inline-flex max-lg:mr-14 min-h-11 px-4 text-[14px]">
                <PhoneIcon className="w-4 h-4" />
                {PHONE_DISPLAY}
              </a>
            </div>

            <div className="relative mx-auto w-full max-w-[88rem] px-5 sm:px-8 pt-8 sm:pt-[8svh]">
              <h1 className="stencil text-[clamp(2.75rem,min(8.6vw,15svh),8rem)]">
                <span className="spray block">Dağdan</span>
                <span className="spray block" style={{ "--d": "140ms" } as React.CSSProperties}>süfrənizə.</span>
              </h1>
              <p className="mt-4 sm:mt-6 max-w-[34rem] text-[17px] sm:text-xl leading-relaxed font-medium">
                Təbii, qatqısız bal — Masallıdakı ailə təsərrüfatımızdan, Lerik, Yardımlı
                və Astara dağlarından birbaşa sizə.
              </p>
              <div className="mt-5 sm:mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <a href={waLink("Salam! Saf Bal sifariş etmək istəyirəm.")} target="_blank" rel="noopener noreferrer" className="plank">
                  <WhatsappIcon className="w-5 h-5" />
                  WhatsApp-da sifariş et
                </a>
                <a href="#ballar" className="py-2 font-semibold underline underline-offset-[6px] decoration-2 hover:decoration-[3px]">
                  Ballara bax
                </a>
              </div>
            </div>
          </div>

          <div className="film-title film-title-later film-title-right" data-title="2">
            <div className="film-haze" aria-hidden="true" />
            <div className="film-copy">
              <h2 className="stencil text-[clamp(2.4rem,min(5.6vw,11svh),5.5rem)]">Arılar çiçəyin ardınca gedir</h2>
              <p className="mt-4 sm:mt-6 max-w-[30rem] text-[17px] sm:text-xl leading-relaxed font-medium">
                Hər mövsüm arı ailələrimizi Masallıdan dağlara aparırıq.
              </p>
              <TravelPlate className="mt-5 sm:mt-8 w-fit max-w-full" />
            </div>
          </div>

          <div className="film-title film-title-later" data-title="3">
            <div className="film-haze" aria-hidden="true" />
            <div className="film-copy">
              <h2 className="stencil text-[clamp(2.4rem,min(5.6vw,11svh),5.5rem)]">Qapağın altında bal var</h2>
              <p className="mt-4 sm:mt-6 max-w-[27rem] text-[17px] sm:text-xl leading-relaxed font-medium">
                Öz arılarımız yığır, özümüz qablaşdırırıq. İçinə heç nə qatmırıq.
              </p>
            </div>
          </div>
          <div className="film-title film-title-later" data-title="4">
            <div className="film-haze" aria-hidden="true" />
            <div className="film-copy">
              <h2 className="stencil text-[clamp(2.4rem,min(5.6vw,11svh),5.5rem)]">Şandan bankaya</h2>
              <p className="mt-4 sm:mt-6 max-w-[27rem] text-[17px] sm:text-xl leading-relaxed font-medium">
                Bal ramkadan süzülür, bankaya dolur və süfrənizə gəlir.
              </p>
            </div>
          </div>

          <a href="#ballar" data-skip className="film-skip press">
            Birbaşa ballara keç
          </a>
          <span className="film-bar top-0 origin-top" data-bar aria-hidden="true" />
          <span className="film-bar bottom-0 origin-bottom" data-bar aria-hidden="true" />
        </div>
      </div>
    </header>
  );
}

