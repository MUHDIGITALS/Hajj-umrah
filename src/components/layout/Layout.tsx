import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "../../router";
import Footer from "./Footer";
import Header from "./Header";
import ChatWidget from "../chat/ChatWidget";

export default function Layout({ children }: { children: ReactNode }) {
  const { path } = useLocation();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  // Move focus to the page content after client-side navigation (not on first load).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.focus({ preventScroll: true });
  }, [path]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" ref={main} tabIndex={-1}>
        {children}
      </main>
      <Footer />
      <ChatWidget />
    </>
  );
}
