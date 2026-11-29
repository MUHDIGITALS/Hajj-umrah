import { useNavigate, useSearchParams } from "../router";
import { peekPackages, searchPackages } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import PackageCard from "../components/packages/PackageCard";
import Async from "../components/ui/Async";
import Button from "../components/ui/Button";
import PageHero from "../components/ui/PageHero";

export default function Packages() {
  useSeo("Hajj & Umrah Packages", "Compare Hajj and Umrah packages from Wetravels Nusuk Services, with departure dates, inclusions and prices.");
  const params = useSearchParams();
  const navigate = useNavigate();
  const category = params.get("category") ?? "";
  const season = params.get("season") ?? "";
  const pilgrims = Number(params.get("pilgrims") ?? "") || 0;

  const [state, retry] = useLoad(() => searchPackages({ category, season, pilgrims: pilgrims || undefined }), [category, season, pilgrims], () => peekPackages({ category, season, pilgrims: pilgrims || undefined }));

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    const q = next.toString();
    navigate(`/packages${q ? `?${q}` : ""}#results`, { replace: true });
  };

  return (
    <>
      <PageHero title="Hajj & Umrah Packages" text="Choose a package, pick an available departure and reserve your place, or register your interest for Hajj." crumbs={[{ label: "Packages" }]} />
      <section className="section" id="results" aria-label="Package results">
        <div className="container">
          <div className="filter-bar">
            <label>
              <span>Package</span>
              <select value={category} onChange={(e) => set("category", e.target.value)}>
                <option value="">All packages</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
                <option value="vvip">VVIP</option>
                <option value="hajj">Hajj</option>
                <option value="visa_assistance">Visa Assistance</option>
              </select>
            </label>
            <label>
              <span>Travel period</span>
              <select value={season} onChange={(e) => set("season", e.target.value)}>
                <option value="">Any period</option>
                <option value="december">December</option>
                <option value="january">January</option>
                <option value="ramadan">Ramadan</option>
              </select>
            </label>
            <label>
              <span>Travellers</span>
              <input type="number" min={1} max={20} value={pilgrims || ""} placeholder="Any" onChange={(e) => set("pilgrims", e.target.value)} />
            </label>
          </div>

          <Async state={state} retry={retry}>
            {(list) =>
              list.length === 0 ? (
                <div className="empty-state">
                  <h2>No packages match</h2>
                  <p>Try a different period or number of travellers, or ask our team what is planned.</p>
                  <Button to="/contact">Contact Our Team</Button>
                </div>
              ) : (
                <div className="package-grid package-grid--listing">
                  {list.map((p) => (
                    <PackageCard key={p.slug} pkg={p} />
                  ))}
                </div>
              )
            }
          </Async>
        </div>
      </section>
    </>
  );
}
