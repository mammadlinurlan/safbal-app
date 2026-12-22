export type Size = { grams: number; price: string; image: string };

export type Honey = {
  id: string;
  name: string;
  origin: string;
  description: string;
  sizes: Size[];
  defaultIndex: number;
};

/** Rəflərdəki bal — şəkillər public/jars-dadır (ağ fonu kəsilmiş PNG). */
export const honeys: Honey[] = [
  {
    id: "cicek",
    name: "Çiçək balı",
    origin: "Masallı · aran çəmənlikləri",
    description: "Aranın çöl çiçəklərindən toplanır. Ətirli, yumşaq dadlı — gündəlik süfrə üçün.",
    defaultIndex: 1,
    sizes: [
      { grams: 300, price: "11.50", image: "/jars/cicek-300.png" },
      { grams: 470, price: "16.90", image: "/jars/cicek-470.png" },
      { grams: 900, price: "28.50", image: "/jars/cicek-900.png" },
    ],
  },
  {
    id: "dag",
    name: "Dağ balı",
    origin: "Lerik · Yardımlı · cökə",
    description: "Dağ rayonlarında, cökə ağacları və dağ çiçəkləri açanda toplanır.",
    defaultIndex: 1,
    sizes: [
      { grams: 300, price: "11.50", image: "/jars/dag-300.png" },
      { grams: 470, price: "16.90", image: "/jars/dag-470.png" },
      { grams: 900, price: "28.50", image: "/jars/dag-900.png" },
    ],
  },
  {
    id: "san",
    name: "Şan balı",
    origin: "Dağ · pətəyi ilə",
    description: "Arının mumla bağladığı pətəkdə, olduğu kimi. Mənşəyi: cökə və dağ çiçəkləri.",
    defaultIndex: 0,
    sizes: [{ grams: 470, price: "18.50", image: "/jars/san-470.png" }],
  },
];

/** Çəkiyə görə qiymət — çiçək, dağ və may balı üçün eynidir. */
export const priceTypes = ["Çiçək balı", "Dağ balı", "May balı"] as const;

export const priceRows = [
  { grams: 140, price: "5.40" },
  { grams: 300, price: "11.50" },
  { grams: 470, price: "16.90" },
  { grams: 730, price: "24.90" },
  { grams: 900, price: "28.50" },
];

export const SAN_PRICE = { grams: 470, price: "18.50" };

export type Extra = { id: string; name: string; note: string };

/** Baldan başqa arı məhsulları — qiymət hələ yoxdur, WhatsApp-da soruşulur. */
export const extras: Extra[] = [
  { id: "ari-sudu", name: "Arı südü", note: "Təzə toplanır, soyuducuda saxlanılır." },
  { id: "propolis", name: "Propolis", note: "Arıların pətəkdə topladığı təbii qatran." },
  { id: "cicek-tozu", name: "Çiçək tozu", note: "Arıların çiçəklərdən gətirdiyi tozcuq dənələri." },
  { id: "diger-ballar", name: "Digər ballar", note: "May balı və mövsümə görə başqa növlər." },
];
