import { useEffect, useState } from "react";
import { Link, useLocation } from "../../router";
import { Icon, Logo } from "../Icons";
import { safeLink, useSiteContent } from "../../hooks/useSiteContent";

const defaultNav = [
  { to: "/", label: "Home" },
  { to: "/packages", label: "Packages" },
  { to: "/about", label: "About Us" },
  { to: "/guide", label: "Pilgrim’s Guide" },
  { to: "/journal", label: "Travel Journal" },
  { to: "/gallery", label: "Gallery" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const cms = useSiteContent<{ items?: { to: string; label: string }[] }>("nav");
  const navLinks = cms?.items?.length ? cms.items.filter((i) => i.label).map((i) => ({ to: safeLink(i.to, "/"), label: i.label })) : defaultNav;
  const { path } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Transparent-over-hero header only on desktop; on mobile it stays solid.
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 1041px)").matches);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1041px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Close menus on navigation.
  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
            setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const is = (to: string) => (to === "/" ? path === "/" : path === to || path.startsWith(to + "/"));
  const overHero = path === "/" && !scrolled && !open && wide;

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}${overHero ? " is-over-hero" : ""}`}>
      <div className="container header-inner">
        {path !== "/" && (
          <Link className="back-home" to="/" aria-label="Back to home">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
        )}
        <Link className="logo" to="/" aria-label="Wetravels Nusuk Services home">
          <Logo height={overHero ? 52 : 46} variant="light" />
        </Link>

        <nav className="nav" aria-label="Main">
          {navLinks.map((l) => (
            <Link key={l.to} to={l.to} className={`nav-link${is(l.to) ? " active" : ""}`} aria-current={is(l.to) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>

        <Link className="header-cta" to="/umrah-booking">
          Book Umrah
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name={open ? "close" : "menu"} size={26} strokeWidth={2} />
        </button>
      </div>

      <div id="mobile-menu" className={`mobile-menu${open ? " is-open" : ""}`} hidden={!open}>
        <nav aria-label="Mobile">
          {navLinks.map((l) => (
            <Link key={l.to} to={l.to} aria-current={is(l.to) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
          <div className="mobile-menu-account">
            <Link to="/umrah-booking" className="btn btn--primary btn--block">
              <span>Book Umrah</span>
            </Link>
            <a href="https://wa.me/2348032066837" className="btn btn--secondary btn--block" rel="noopener">
              <span>WhatsApp Us</span>
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
