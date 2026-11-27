import { useSeo } from "../hooks/useSeo";
import Button from "../components/ui/Button";

export default function NotFound() {
  useSeo("Page not found", "The page you are looking for could not be found.", { noindex: true });
  return (
    <section className="section">
      <div className="container empty-state">
        <h1>We could not find that page</h1>
        <p>The link may be out of date. Try one of these instead.</p>
        <div className="cta-row cta-row--center">
          <Button to="/">Go to Home</Button>
          <Button to="/hajj-packages" variant="secondary">Browse Packages</Button>
        </div>
      </div>
    </section>
  );
}
