import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "../../router";
import { Icon, Logo } from "../Icons";

const packageLinks = [
  { to: "/hajj-packages", label: "Hajj Packages" },
  { to: "/umrah-packages", label: "Umrah Packages" },
];

const mainLinks = [
  { to: "/about", label: "About Us" },
  { to: "/guide", label: "Pilgrim’s Guide" },
  { to: "/gallery", label: "Gallery" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const { path } = useLocation();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  // Close menus on navigation.
  useEffect(() => {
    setOpen(false);
    setMenu(false);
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
        setMenu(false);
        setOpen(false);
      }
    };
    const onDown = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, []);

  const is = (to: string) => (to === "/" ? path === "/" : path === to || path.startsWith(to + "/"));
  const packagesActive = is("/hajj-packages") || is("/umrah-packages") || is("/packages");

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="container header-inner">
        <Link className="logo" to="/" aria-label="HajjWay Travel Services home">
          <Logo size={56} />
          <span className="logo-text">
            <span className="logo-name">HajjWay</span>
            <span className="logo-sub">TRAVEL SERVICES</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Main">
          <Link to="/" className={`nav-link${is("/") ? " active" : ""}`} aria-current={is("/") ? "page" : undefined}>
            Home
          </Link>

          <div className="nav-drop" ref={dropRef}>
            <button
              type="button"
              className={`nav-link nav-drop-toggle${packagesActive ? " active" : ""}`}
              aria-expanded={menu}
              aria-haspopup="true"
              onClick={() => setMenu((v) => !v)}
            >
              Packages <Icon name="chevron" size={14} strokeWidth={2.4} />
            </button>
            {menu && (
              <div className="nav-drop-panel">
                {packageLinks.map((l) => (
                  <Link key={l.to} to={l.to} aria-current={is(l.to) ? "page" : undefined}>
                    {l.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {mainLinks.map((l) => (
            <Link key={l.to} to={l.to} className={`nav-link${is(l.to) ? " active" : ""}`} aria-current={is(l.to) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>

        <Link className="account-btn" to="/my-booking">
          <Icon name="user" size={20} strokeWidth={2} />
          <span>My Booking</span>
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
          <Link to="/">Home</Link>
          {packageLinks.map((l) => (
            <Link key={l.to} to={l.to}>
              {l.label}
            </Link>
          ))}
          {mainLinks.map((l) => (
            <Link key={l.to} to={l.to}>
              {l.label}
            </Link>
          ))}
          <div className="mobile-menu-account">
            <Link to="/my-booking" className="btn btn--primary btn--block">
              <span>My Booking</span>
            </Link>
            <Link to="/login" className="btn btn--secondary btn--block">
              <span>Log in</span>
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
