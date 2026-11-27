import Button from "../ui/Button";
import { GeometricPanel } from "../ui/Art";

export default function FinalCta() {
  return (
    <section className="final-cta" aria-labelledby="cta-title">
      <GeometricPanel className="final-cta-pattern" />
      <div className="container final-cta-inner">
        <h2 id="cta-title">Your Journey to the Holy Lands Begins With One Step.</h2>
        <p>Explore your options and let us help you prepare for a meaningful pilgrimage.</p>
        <div className="cta-row cta-row--center">
          <Button to="/hajj-packages" variant="gold" arrow>
            Explore Packages
          </Button>
          <Button to="/contact" variant="ghost-light">
            Contact Our Team
          </Button>
        </div>
      </div>
    </section>
  );
}
