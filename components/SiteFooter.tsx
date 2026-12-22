import { INSTAGRAM, PHONE_DISPLAY, PHONE_TEL, waLink } from "@/lib/contact";

// "+994 51 636 16 44" → country code shown small, local number as the headline
const [COUNTRY, ...LOCAL] = PHONE_DISPLAY.split(" ");
import BeePerch from "./BeePerch";
import { InstagramIcon, WhatsappIcon } from "./icons";

const links = [
  { label: "Ballar", href: "#ballar" },
  { label: "Qiymətlər", href: "#qiymetler" },
  { label: "Hekayə", href: "#hekaye" },
  { label: "Harada almalı", href: "#harada" },
];

function Stand() {
  // The hive stand: a tar plank on two legs, standing in the grass line.
  return (
    <div aria-hidden="true" className="relative bg-sema">
      <BeePerch className="absolute left-[34%] md:left-[54%] top-0 w-28 md:w-36 -translate-y-[112%]" yaw={-0.95} rest />
      <div className="h-5 sm:h-6 bg-tar" />
      <div className="mx-auto max-w-[88rem] px-[8%] flex justify-between">
        <span className="block w-6 sm:w-8 h-14 sm:h-20 bg-tar" />
        <span className="block w-6 sm:w-8 h-14 sm:h-20 bg-tar" />
      </div>
      <div className="h-3 bg-yasil" />
    </div>
  );
}

export default function SiteFooter() {
  return (
    <footer id="elaqe" className="relative z-[1] bg-yasil">
      <div className="super" style={{ "--paint": "var(--color-sari)" } as React.CSSProperties}>
        <span className="handhold" aria-hidden="true" />
        <div className="mx-auto max-w-[88rem] px-5 sm:px-8 pt-20 sm:pt-28 pb-24 md:pb-20">
          <p className="text-lg sm:text-xl font-semibold">Sifariş üçün zəng edin və ya yazın</p>

          <a href={`tel:${PHONE_TEL}`} className="group mt-5 block w-fit max-w-full" aria-label={`Zəng edin: ${PHONE_DISPLAY}`}>
            <span className="text-lg sm:text-2xl font-bold">{COUNTRY}</span>
            <span className="stencil block whitespace-nowrap text-[clamp(2.1rem,9vw,9.5rem)] group-hover:text-kehreba transition-colors">
              {LOCAL.join(" ")}
            </span>
          </a>

          <div className="mt-10 flex flex-wrap gap-3">
            <a href={waLink("Salam! Saf Bal sifariş etmək istəyirəm.")} target="_blank" rel="noopener noreferrer" className="plank">
              <WhatsappIcon className="w-5 h-5" />
              WhatsApp-da yazın
            </a>
            <a
              href={INSTAGRAM}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex items-center gap-2.5 min-h-[3.25rem] rounded-[3px] border-2 border-tar px-6 font-bold hover:bg-tar hover:text-sari"
            >
              <InstagramIcon className="w-5 h-5" />
              Instagram
            </a>
          </div>

          <div className="mt-20 pt-6 border-t-[3px] border-tar flex flex-col md:flex-row md:items-center justify-between gap-5">
            <nav aria-label="Alt menyu" className="flex flex-wrap gap-x-6 gap-y-2">
              {links.map((l) => (
                <a key={l.href} href={l.href} className="py-1 font-semibold hover:underline underline-offset-4">
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="text-[14px]">
              <p className="font-semibold">© {new Date().getFullYear()} Saf Bal · Masallı — Bakı</p>
              <p className="mt-1">
                3D arı:{" "}
                <a href="https://sketchfab.com/3d-models/demon-bee-full-texture-80411ec40c9841518f36212be8c9a500" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">endlessvoidmc</a>
                ,{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">CC BY 4.0</a>
                , uyğunlaşdırılıb
              </p>
            </div>
          </div>
        </div>
      </div>
      <Stand />
    </footer>
  );
}
