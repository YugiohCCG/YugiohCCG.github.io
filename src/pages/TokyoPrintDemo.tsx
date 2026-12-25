import Link from "../components/SiteLink";
import { asset } from "../utils/assets";
import searchPages from "../data/search-pages.json";
import Home from "./Home";

export default function TokyoPrintDemo() {
  return <>
          <section className="tp-hero">
            <div className="tp-hero-copy"><p className="tp-eyebrow"><span className="tp-red-dot" /> MADE BY DUELISTS. FOR DUELISTS.</p><h1><span>Custom</span><br />Yu-Gi-Oh! Cards</h1><p className="tp-hero-description">{searchPages["/"].description}</p><Link className="tp-primary" to="/cards/">Browse custom cards <span aria-hidden="true">↗</span></Link><p className="mt-4 flex flex-wrap gap-4 text-sm"><Link className="underline" to="/archetypes/">Explore archetypes</Link><Link className="underline" to="/downloads/">Play in YGO Omega</Link></p><div className="tp-hero-foot"><span>NOTHING ORDINARY.<br />EVERYTHING TO PLAY FOR.</span><span className="tp-cross" aria-hidden="true">✳</span></div></div>
            <div className="tp-hero-print"><div className="tp-registration" aria-hidden="true">+<span>+</span></div><div className="tp-feature-art"><img src={asset("/assets/cards/Graydeux_the_Eternal_Grayscale_Entity.png")} alt="Graydeux, the Eternal Grayscale Entity" /><span className="tp-screen" aria-hidden="true" /></div><span className="tp-kanji" lang="ja" aria-hidden="true">決闘</span><span className="tp-print-stamp">NEXT<br />CHAPTER<br /><strong>VEIL</strong></span><div className="tp-print-caption"><span>001 / GRAYDEUX</span><span>VEIL OF ETERNITY — COMING SOON</span></div></div>
          </section>
        <section className="tp-home-original"><Home /></section></>;
}
