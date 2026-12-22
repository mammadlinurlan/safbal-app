// Saytdakı bütün əlaqə məlumatları buradan idarə olunur.
export const PHONE_DISPLAY = "+994 51 636 16 44";
export const PHONE_TEL = "+994516361644";
export const WHATSAPP = "994516361644";
export const INSTAGRAM = "https://www.instagram.com/saf_bal_";

export function waLink(text?: string) {
  return text
    ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${WHATSAPP}`;
}
