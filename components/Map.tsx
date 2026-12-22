"use client";

import { useEffect, useRef } from "react";
import { PHONE_DISPLAY, PHONE_TEL } from "@/lib/contact";

/* Map pin in the hive world: a small painted box with its tar lid, on a post. */
const PIN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 64" width="44" height="58">
  <ellipse cx="24" cy="61" rx="7" ry="2.2" fill="#221B1633"/>
  <rect x="22" y="36" width="4" height="24" fill="#221B16"/>
  <rect x="6" y="12" width="36" height="26" fill="#E7B548" stroke="#221B16" stroke-width="2.5"/>
  <rect x="3" y="6" width="42" height="7" rx="1" fill="#221B16"/>
  <rect x="17" y="19" width="14" height="4" rx="2" fill="#221B16" opacity="0.6"/>
</svg>
`;

export default function Map() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<unknown>(null);

  useEffect(() => {
    if (mapInstanceRef.current || !mapRef.current) return;

    const initMap = async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");

      if (!mapRef.current) return;
      // Leaflet adds _leaflet_id to the container after init — skip if already present
      if ((mapRef.current as unknown as Record<string, unknown>)._leaflet_id) return;

      const lat = 40.395395;
      const lng = 49.841036;

      const map = L.map(mapRef.current as HTMLElement, {
        center: [lat, lng],
        zoom: 16,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        subdomains: "abc",
        maxZoom: 19,
      }).addTo(map);

      const pinIcon = L.divIcon({
        html: PIN_SVG,
        className: "",
        iconSize: [44, 58],
        iconAnchor: [22, 58],
        popupAnchor: [0, -56],
      });

      L.marker([lat, lng], { icon: pinIcon })
        .addTo(map)
        .bindPopup(
          `<div style="font-family:var(--font-commissioner),sans-serif;padding:4px 2px;min-width:150px">
            <strong style="color:#221B16;font-size:14px">Saf Bal</strong><br/>
            <span style="color:#5a4d43;font-size:12px">Bakı, Azərbaycan</span><br/>
            <a href="tel:${PHONE_TEL}" style="color:#221B16;font-weight:600;font-size:12px;text-decoration:none;margin-top:4px;display:block">${PHONE_DISPLAY}</a>
          </div>`,
          { maxWidth: 200 }
        )
        .openPopup();

      mapInstanceRef.current = map;
    };

    initMap();

    return () => {
      if (mapInstanceRef.current) {
        (mapInstanceRef.current as { remove: () => void }).remove();
        mapInstanceRef.current = null;
      }
      if (mapRef.current) {
        delete (mapRef.current as unknown as Record<string, unknown>)._leaflet_id;
      }
    };
  }, []);

  return <div ref={mapRef} className="w-full h-[420px] lg:h-[540px] z-0" />;
}
