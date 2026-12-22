import BeeStage from "@/components/BeeStage";
import MobileMenu from "@/components/MobileMenu";
import Hero from "@/components/Hero";
import Honeys from "@/components/Honeys";
import Prices from "@/components/Prices";
import Story from "@/components/Story";
import Landscape from "@/components/Landscape";
import WhereToBuy from "@/components/WhereToBuy";
import SiteFooter from "@/components/SiteFooter";

export default function Home() {
  return (
    <>
      <BeeStage />
      <MobileMenu />
      <main>
        <Hero />
        <Honeys />
        <Prices />
        <Landscape />
        <Story />
        <WhereToBuy />
      </main>
      <SiteFooter />
    </>
  );
}

