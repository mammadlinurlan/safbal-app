import type { Metadata, Viewport } from "next";
import { Saira_Stencil_One, Commissioner } from "next/font/google";
import "./globals.css";
import { PHONE_TEL } from "@/lib/contact";

// Hər iki şriftdə ə, ğ, ı, İ, ş, ç, ö, ü var — cmap ilə yoxlanılıb.
const stencil = Saira_Stencil_One({
  variable: "--font-saira-stencil",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const commissioner = Commissioner({
  variable: "--font-commissioner",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "Saf Bal",
  url: "https://safbal.az",
  telephone: PHONE_TEL,
  logo: "https://safbal.az/logo.png",
  address: { "@type": "PostalAddress", addressLocality: "Bakı", addressCountry: "AZ" },
  currenciesAccepted: "AZN",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://safbal.az"),
  title: "Saf Bal — Təbii Azərbaycan Balı",
  description:
    "Azərbaycanın dağlarından süfrənizə ən təmiz, ən təbii bal məhsulları. Çiçək balı, dağ balı, may balı və daha çoxu.",
  keywords: [
    "saf bal", "təbii bal", "azərbaycan balı", "dağ balı",
    "çiçək balı", "may balı", "şan balı", "üzvi bal",
  ],
  openGraph: {
    type: "website",
    url: "https://safbal.az",
    siteName: "Saf Bal",
    title: "Saf Bal — Təbii Azərbaycan Balı",
    description:
      "Azərbaycanın dağlarından süfrənizə ən təmiz, ən təbii bal məhsulları. Çiçək balı, dağ balı, may balı.",
    images: [
      {
        url: "/slider-images/slide_6.jpg",
        width: 1200,
        height: 630,
        alt: "Saf Bal — Təbii Azərbaycan Balı",
      },
    ],
    locale: "az_AZ",
  },
  twitter: {
    card: "summary_large_image",
    title: "Saf Bal — Təbii Azərbaycan Balı",
    description:
      "Azərbaycanın dağlarından süfrənizə ən təmiz, ən təbii bal məhsulları.",
    images: ["/slider-images/slide_6.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#9DBFD6",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="az"
      data-scroll-behavior="smooth"
      className={`${stencil.variable} ${commissioner.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen">
        <a
          href="#ballar"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[3px] focus:bg-tar focus:text-sari focus:px-5 focus:py-3 focus:font-semibold"
        >
          Ballara keç
        </a>
        {children}
        {/* Cloudflare Web Analytics: cookieless daily visitor counts. */}
        <script
          defer
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "693de871ba6a4e34b07259a30154706a"}'
        />
      </body>
    </html>
  );
}
