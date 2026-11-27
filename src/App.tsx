import { lazy, Suspense, type ReactElement } from "react";
import Layout from "./components/layout/Layout";
import { matchPath, Router, useLocation } from "./router";
import Home from "./pages/Home";

const About = lazy(() => import("./pages/About"));
const PackageListing = lazy(() => import("./pages/PackageListing"));
const PackageDetails = lazy(() => import("./pages/PackageDetails"));
const Guide = lazy(() => import("./pages/Guide"));
const GuideArticle = lazy(() => import("./pages/GuideArticle"));
const Gallery = lazy(() => import("./pages/Gallery"));
const Contact = lazy(() => import("./pages/Contact"));
const Faq = lazy(() => import("./pages/Faq"));
const Auth = lazy(() => import("./pages/Auth"));
const MyBooking = lazy(() => import("./pages/MyBooking"));
const Legal = lazy(() => import("./pages/Legal"));
const NotFound = lazy(() => import("./pages/NotFound"));

type Params = Record<string, string>;
const routes: { pattern: string; render: (p: Params) => ReactElement }[] = [
  { pattern: "/", render: () => <Home /> },
  { pattern: "/about", render: () => <About /> },
  { pattern: "/hajj-packages", render: () => <PackageListing type="hajj" /> },
  { pattern: "/umrah-packages", render: () => <PackageListing type="umrah" /> },
  { pattern: "/packages/:slug", render: (p) => <PackageDetails slug={p.slug} /> },
  { pattern: "/guide", render: () => <Guide /> },
  { pattern: "/guide/:slug", render: (p) => <GuideArticle slug={p.slug} /> },
  { pattern: "/gallery", render: () => <Gallery /> },
  { pattern: "/contact", render: () => <Contact /> },
  { pattern: "/faq", render: () => <Faq /> },
  { pattern: "/login", render: () => <Auth mode="login" /> },
  { pattern: "/register", render: () => <Auth mode="register" /> },
  { pattern: "/my-booking", render: () => <MyBooking /> },
  { pattern: "/privacy", render: () => <Legal kind="privacy" /> },
  { pattern: "/terms", render: () => <Legal kind="terms" /> },
];

function Routes() {
  const { path } = useLocation();
  for (const r of routes) {
    const params = matchPath(r.pattern, path);
    if (params) return r.render(params);
  }
  return <NotFound />;
}

export default function App() {
  return (
    <Router>
      <Layout>
        <Suspense fallback={<div className="route-loading" role="status">Loading…</div>}>
          <Routes />
        </Suspense>
      </Layout>
    </Router>
  );
}
