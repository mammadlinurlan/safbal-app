"use client";

import Image from "next/image";
import BeePerch from "./BeePerch";
import dynamic from "next/dynamic";

const StoreMap = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => <div className="h-[420px] lg:h-[540px] bg-ag" />,
});

const stores = [
  { name: "Araz", logo: "/stores/araz.png" },
  { name: "Bazarstore", logo: "/stores/bazarstore.png" },
  { name: "Bolmart", logo: "/stores/bolmart-logo.png" },
  { name: "Bravo", logo: "/stores/bravo-logo.png" },
  { name: "Grandmart", logo: "/stores/grandmart.jpg" },
  { name: "Neptun", logo: "/stores/neptun.png" },
  { name: "Rahat", logo: "/stores/rahat.jpg" },
  { name: "Сыроварня", logo: "/stores/syrovarnya_logo.png.webp" },
  { name: "Tamstore", logo: "/stores/tamstore.png" },
];

const delivery = [
  { term: "Bakı daxili", detail: "Pulsuz çatdırırıq." },
  { term: "Bölgələr", detail: "Sifarişin həcmindən asılı olaraq pulsuz və ya ödənişli." },
  { term: "Müddət", detail: "Şəhər daxilində sifarişdən sonra ən gec 2 gün." },
];

export default function WhereToBuy() {
  return (
    <section id="harada" className="super" style={{ "--paint": "var(--color-cehrayi)" } as React.CSSProperties}>
      <span className="handhold" aria-hidden="true" />
      <div className="mx-auto max-w-[88rem] px-5 sm:px-8 pt-20 sm:pt-28 pb-20 sm:pb-28">
        <h2 className="stencil text-[clamp(2.75rem,6.5vw,5.25rem)] max-w-4xl">
          Rəfdə tapın
          <br />
          və ya qapınıza gətirək
        </h2>

        <div className="mt-14 grid lg:grid-cols-[7fr_5fr] gap-12 lg:gap-20">
          <div>
            <h3 className="text-[15px] font-bold mb-4">Satıldığı marketlər</h3>
            <ul className="grid grid-cols-3 gap-2 sm:gap-3">
              {stores.map((s) => (
                <li key={s.name} className="plate aspect-[3/2] flex items-center justify-center p-4 sm:p-6">
                  <Image
                    src={s.logo}
                    alt={s.name}
                    width={160}
                    height={80}
                    className="max-h-[70%] max-w-[80%] w-auto h-auto object-contain mix-blend-multiply"
                  />
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[15px] font-bold mb-4">Çatdırılma</h3>
            <dl className="border-t-[3px] border-tar">
              {delivery.map((d) => (
                <div key={d.term} className="grid grid-cols-[7.5rem_1fr] sm:grid-cols-[9rem_1fr] gap-4 py-5 border-b-2 border-tar/15">
                  <dt className="stencil text-2xl">{d.term}</dt>
                  <dd className="text-tar/85 leading-relaxed">{d.detail}</dd>
                </div>
              ))}
            </dl>
            <BeePerch className="hidden lg:block w-48 mt-12 mx-auto" yaw={-0.8} />
          </div>
        </div>

        <div className="mt-14 overflow-hidden rounded-[3px] border-[3px] border-tar">
          <StoreMap />
        </div>
      </div>
    </section>
  );
}
