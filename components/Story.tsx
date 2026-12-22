import BeePerch from "./BeePerch";
/* A real chronology — order carries meaning, so the years lead each entry. */
const timeline = [
  {
    year: "1950-ci illər",
    text: "Ailəmizdə ilk arı pətəkləri ötən əsrin 55–56-cı illərində saxlanılmağa başlayır.",
  },
  {
    year: "1972",
    text: "Kənd müəllimi Gəncəli müəllim beş arı ailəsi ilə öz təsərrüfatını qurur. Sonra qardaşları və oğulları da işə qoşulur.",
  },
  {
    year: "2002",
    text: "Bütün normativ sənədlər alınır və bal Saf Bal adı ilə, markalanmış bankalarda marketlərə çıxır.",
  },
  {
    year: "Bu gün",
    text: "Kiçik təsərrüfat böyük ailə işinə çevrilib. Arı ailələrini Masallı ilə yanaşı Astara, Lerik və Yardımlı dağlarına aparır, balı müasir avadanlıqla qablaşdırırıq.",
  },
];

export default function Story() {
  return (
    <section id="hekaye" className="super on-dark text-ag" style={{ "--paint": "var(--color-yasil)" } as React.CSSProperties}>
      <span className="handhold" aria-hidden="true" />
      <div className="mx-auto max-w-[88rem] px-5 sm:px-8 pt-20 sm:pt-28 pb-20 sm:pb-28 grid lg:grid-cols-[5fr_7fr] gap-12 lg:gap-20">
        <div className="lg:sticky lg:top-10 self-start">
          <h2 className="stencil text-[clamp(2.75rem,6.5vw,5.25rem)] text-sari">
            Beş arı
            <br />
            ailəsindən
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-ag/80 max-w-md">
            Saf Bal bir ailənin yarım əsrdən çox davam edən işidir. Arıçılığı nəsildən-nəslə
            öyrənmişik və hələ də özümüz edirik.
          </p>
        </div>

        <ol className="border-l-[3px] border-ag/25">
          {timeline.map((item, i) => (
            <li key={item.year} className="relative pl-8 sm:pl-12 pb-12 last:pb-0">
              <span className="absolute -left-[10px] top-2.5 h-4 w-4 rounded-[2px] bg-sari ring-4 ring-yasil" />
              <BeePerch className={`${i === 0 ? "hidden sm:block " : ""}absolute right-0 lg:right-6 top-0 w-20 -translate-y-4 sm:w-28 lg:w-36`} yaw={i % 2 ? 0.7 : -0.7} />
              <p className="stencil text-4xl sm:text-5xl text-sari">{item.year}</p>
              <p className="mt-3 text-lg leading-relaxed text-ag/85 max-w-xl lg:max-w-lg">{item.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
