import { lazy, Suspense, useEffect, type ReactElement } from "react";
import Layout from "./components/layout/Layout";
import { matchPath, Router, useLocation } from "./router";
import Home from "./pages/Home";

const About = lazy(() => import("./pages/About"));
const Packages = lazy(() => import("./pages/Packages"));
const UmrahBooking = lazy(() => import("./pages/UmrahBooking"));
const Hajj = lazy(() => import("./pages/Hajj"));
const Visa = lazy(() => import("./pages/Visa"));
const Journal = lazy(() => import("./pages/Journal"));
const JournalArticle = lazy(() => import("./pages/JournalArticle"));
const Auth = lazy(() => import("./pages/Auth"));
const MyBooking = lazy(() => import("./pages/MyBooking"));
const AdminApp = lazy(() => import("./pages/admin/AdminApp"));
const PackageDetails = lazy(() => import("./pages/PackageDetails"));
const Guide = lazy(() => import("./pages/Guide"));
const GuideArticle = lazy(() => import("./pages/GuideArticle"));
const Gallery = lazy(() => import("./pages/Gallery"));
const Contact = lazy(() => import("./pages/Contact"));
const Faq = lazy(() => import("./pages/Faq"));
const Legal = lazy(() => import("./pages/Legal"));
const NotFound = lazy(() => import("./pages/NotFound"));

type Params = Record<string, string>;
const routes: { pattern: string; render: (p: Params) => ReactElement }[] = [
  { pattern: "/", render: () => <Home /> },
  { pattern: "/about", render: () => <About /> },
  { pattern: "/packages", render: () => <Packages /> },
  { pattern: "/umrah-packages", render: () => <Packages /> },
  { pattern: "/umrah-booking", render: () => <UmrahBooking /> },
  { pattern: "/hajj", render: () => <Hajj /> },
  { pattern: "/hajj-packages", render: () => <Hajj /> },
  { pattern: "/visa-assistance", render: () => <Visa /> },
  { pattern: "/journal", render: () => <Journal /> },
  { pattern: "/journal/:slug", render: (p) => <JournalArticle slug={p.slug} /> },
  { pattern: "/packages/:slug", render: (p) => <PackageDetails slug={p.slug} /> },
  { pattern: "/guide", render: () => <Guide /> },
  { pattern: "/guide/:slug", render: (p) => <GuideArticle slug={p.slug} /> },
  { pattern: "/gallery", render: () => <Gallery /> },
  { pattern: "/contact", render: () => <Contact /> },
  { pattern: "/faq", render: () => <Faq /> },
  { pattern: "/privacy", render: () => <Legal kind="privacy" /> },
  { pattern: "/terms", render: () => <Legal kind="terms" /> },
  { pattern: "/login", render: () => <Auth mode="login" /> },
  { pattern: "/register", render: () => <Auth mode="register" /> },
  { pattern: "/my-booking", render: () => <MyBooking /> },
  { pattern: "/refund-policy", render: () => <Legal kind="refund" /> },
  { pattern: "/cookies", render: () => <Legal kind="cookies" /> },
];

function isAdmin(path: string) {
  return path === "/admin" || path.startsWith("/admin/");
}

function Routes() {
  const { path } = useLocation();
  for (const r of routes) {
    const params = matchPath(r.pattern, path);
    if (params) return r.render(params);
  }
  return <NotFound />;
}

function Site() {
  const { path } = useLocation();
  const fallback = <div className="route-loading" role="status">Loading…</div>;
  // The admin area is a standalone application: no public header, footer or page chrome.
  if (isAdmin(path)) return <Suspense fallback={fallback}><AdminApp /></Suspense>;
  return (
    <Layout>
      <Suspense fallback={fallback}>
        <Routes />
      </Suspense>
    </Layout>
  );
}

/** After the first screen is up, quietly download the other public pages so every click is instant. */
function usePrefetchPages() {
  useEffect(() => {
    const run = () => {
      [
        () => import("./pages/Packages"), () => import("./pages/PackageDetails"), () => import("./pages/Hajj"),
        () => import("./pages/Visa"), () => import("./pages/Guide"), () => import("./pages/GuideArticle"),
        () => import("./pages/About"), () => import("./pages/Contact"), () => import("./pages/Faq"),
        () => import("./pages/Journal"), () => import("./pages/JournalArticle"), () => import("./pages/Gallery"),
        () => import("./pages/UmrahBooking"), () => import("./pages/Legal"),
      ].forEach((load) => load().catch(() => undefined));
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(run, 1200);
    return () => window.clearTimeout(t);
  }, []);
}

export default function App() {
  usePrefetchPages();
  return (
    <Router>
      <Site />
    </Router>
  );
}
