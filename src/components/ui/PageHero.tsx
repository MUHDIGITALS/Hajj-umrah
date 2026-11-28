import type { ReactNode } from "react";
import { Link } from "../../router";
import { GeometricPanel } from "./Art";

interface Props {
  title: string;
  text?: ReactNode;
  crumbs?: { to?: string; label: string }[];
}

export default function PageHero({ title, text, crumbs }: Props) {
  return (
    <section className="page-hero">
      <GeometricPanel className="page-hero-pattern" />
      <div className="container page-hero-inner">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="crumbs">
            <ol>
              <li><Link to="/">Home</Link></li>
              {crumbs.map((c) => (
                <li key={c.label} aria-current={c.to ? undefined : "page"}>
                  {c.to ? <Link to={c.to}>{c.label}</Link> : c.label}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
    </section>
  );
}
