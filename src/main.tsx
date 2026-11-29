import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { searchPackages } from "./services/api";
import { prefetchSiteContent } from "./hooks/useSiteContent";

// Start the data requests now, in parallel with the page code, so the first screen is not waiting on them.
if (!window.location.pathname.startsWith("/admin")) {
  searchPackages().catch(() => undefined);
  prefetchSiteContent();
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
