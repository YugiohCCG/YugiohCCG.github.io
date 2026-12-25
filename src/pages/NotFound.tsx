import Link from "../components/SiteLink";
import usePageMeta from "../hooks/usePageMeta";

export default function NotFound() {
  usePageMeta({ title: "Page not found | Yu-Gi-Oh! CCG", description: "Browse the custom card database or return home.", index: false });
  return <section className="card text-center"><div className="font-display text-7xl">404</div><h1 className="mt-2 font-display text-4xl">Page not found</h1><p className="mt-2 text-slate-600">That route does not exist or has moved.</p><Link className="btn btn-primary mt-5" to="/">Return home</Link></section>;
}
