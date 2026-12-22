# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

All four groups are confirmed primary visitors:

- **Shoppers who saw Saf Bal on a supermarket shelf** and open the site to check the brand before or after buying.
- **Families in Baku** ordering honey for home, usually from a phone, by WhatsApp or a call.
- **Restaurants, cafes and hotels** looking for wholesale and regular supply.
- **Gift buyers** for holidays and visits.

## Product Purpose

A one-page site for Saf Bal, a family beekeeping business from Masallı. It has to make the honey trustworthy and easy to order. Success means a visitor understands where the honey comes from, sees the range and prices, and starts an order on WhatsApp or by phone within seconds.

## Positioning

Saf Bal is a family apiary that has kept bees since the 1950s and run its own farm since 1972. Each season the family moves its bee colonies from Masallı up into the Astara, Yardımlı and Lerik mountains to follow the bloom. A shelf brand that buys honey in cannot honestly copy this migratory, single-family origin.

## Operating Context

- Ordering happens off-site: WhatsApp (prefilled messages) and phone calls. The site has no cart and no payment.
- The products are sold in supermarket chains: Araz, Bazarstore, Bolmart, Bravo, Grandmart, Neptun, Rahat, Сыроварня and Tamstore.
- Delivery: free within Baku, at most 2 days in the city; free or paid to the regions depending on order size.

## Capabilities and Constraints

- Products with confirmed prices are in `lib/products.ts`:
  - **Çiçək balı and dağ balı** come in 300, 470 and 900 qr.
  - **Price by weight**, the same for çiçək, dağ and may balı: 140 qr 5.40, 300 qr 11.50, 470 qr 16.90, 730 qr 24.90, 900 qr 28.50 AZN.
  - **Şan balı:** 470 qr, 18.50 AZN.
- **Other products, no prices yet:** arı südü, propolis, çiçək tozu, and other seasonal honeys. These are asked about on WhatsApp.
- **Wholesale** for restaurants, cafes and hotels; terms are given on request.
- **Contacts** are in `lib/contact.ts`: phone, WhatsApp and Instagram.
- **Store map:** Leaflet, in `components/Map.tsx`.
- **Language:** Azerbaijani (`lang="az"`). Every face must cover ə, ğ, ı, İ, ş, ç, ö, ü.
- **Stack:** Next.js 16 (App Router), Tailwind v4, framer-motion, and three.js with GSAP ScrollTrigger for the 3D layer.

## Brand Commitments

- The name is Saf Bal, and there is an existing logo at `public/logo.png`. The owner said nothing visual is binding: the logo, colours and the mountain-route graphic may all change.
- The owner finds the current jar and label photography unattractive. A new label is not confirmed. Jar photos stay on the product cards for now.

## Evidence on Hand

- **Real family history**, in `components/Story.tsx`:
  - first hives around 1955–56;
  - 1972: Gəncəli müəllim starts the farm with five bee colonies;
  - 2002: certified, and on market shelves as Saf Bal;
  - today: migratory beekeeping in the Astara, Lerik and Yardımlı mountains.
- **Product cut-outs:** jars in `public/jars/`.
- **Generated honeycomb image:** `public/golden-honeycomb.png`, made with AI.
- **Supermarket logos:** `public/stores/`.
- **No real photographs** of the apiary, the hives, the mountains or the family. The owner chose a design without photographs.
- **No testimonials, certifications, awards, lab results or customer counts** on hand. Do not invent any.

## Product Principles

1. Origin is the proof: the place, the family and the migration carry trust, not adjectives.
2. Ordering is one tap away everywhere, and WhatsApp is the main channel.
3. Prices are shown plainly. Nothing is hidden behind "ask us" except products whose prices are unknown.
4. Phone first: most visitors come from a shelf or a chat, on a phone.

## Accessibility & Inclusion

No standard has been stated. Default to WCAG 2.1 AA: contrast, keyboard access, reduced motion, and tap targets of at least 44px.
