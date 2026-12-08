import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import searchPages from "../data/search-pages.json";

const site = "https://yugiohccg.github.io";
const defaultImage = "/assets/branding/ccg-tokyo-print.png";

type PageMeta = {
  title: string;
  description: string;
  path?: string;
  image?: string;
  index?: boolean;
};

const pages: Record<string, PageMeta> = searchPages;

export default function usePageMeta(override?: PageMeta) {
  const { pathname } = useLocation();
  const path = pathname.replace(/^\/legacy(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  const section = path.toLowerCase();
  const meta = override ?? pages[section] ?? pages["/"];
  const { title, description, image, index = true } = meta;
  const canonical = site + ((meta.path ?? (pages[section] ? section : path)).replace(/\/+$/, "") + "/");
  const socialImage = new URL(image || defaultImage, site).href;

  useEffect(() => {
    document.title = title;
    const setContent = (selector: string, value: string) => {
      document.querySelector<HTMLMetaElement>(selector)?.setAttribute("content", value);
    };
    setContent('meta[name="description"]', description);
    setContent('meta[property="og:title"]', title);
    setContent('meta[property="og:description"]', description);
    setContent('meta[property="og:image"]', socialImage);

    const head = document.head;
    let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    let socialUrl = head.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    const robots = head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (index) {
      robots?.remove();
      if (!link) {
        link = document.createElement("link");
        link.rel = "canonical";
        head.append(link);
      }
      link.href = canonical;
      if (!socialUrl) {
        socialUrl = document.createElement("meta");
        socialUrl.setAttribute("property", "og:url");
        head.append(socialUrl);
      }
      socialUrl.content = canonical;
    } else {
      link?.remove();
      socialUrl?.remove();
      const directive = robots ?? document.createElement("meta");
      directive.name = "robots";
      directive.content = "noindex";
      if (!robots) head.append(directive);
    }

    const siteData = head.querySelector<HTMLScriptElement>('script[type="application/ld+json"][data-site-name]');
    if (canonical === site + "/" && index && !siteData) {
      const schema = document.createElement("script");
      schema.type = "application/ld+json";
      schema.setAttribute("data-site-name", "");
      schema.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Yu-Gi-Oh! Custom Card Game",
        alternateName: "Yu-Gi-Oh! CCG",
        url: site + "/",
      });
      head.append(schema);
    } else if (canonical !== site + "/" || !index) {
      siteData?.remove();
    }
  }, [canonical, description, index, socialImage, title]);
}
