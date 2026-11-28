import { searchPackages } from "../../services/api";
import { useLoad } from "../../hooks/useLoad";
import PackageCard from "../packages/PackageCard";
import Async from "../ui/Async";
import Button from "../ui/Button";
import Reveal from "../ui/Reveal";
import SectionHeading from "../ui/SectionHeading";

export default function FeaturedPackages() {
  const [state, retry] = useLoad(() => searchPackages(), []);
  return (
    <section className="section" id="packages" aria-labelledby="packages-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="packages-title"
            title="Find the Journey That Is Right for You"
            text="Explore our Umrah packages and the arrangements that suit your travel preferences."
          />
        </Reveal>
        <Async state={state} retry={retry}>
          {(list) =>
            list.length === 0 ? (
              <div className="empty-state">
                <h2>Speak with our team</h2>
                <p>Send us a message and we will gladly guide you on Umrah arrangements that suit you.</p>
                <Button to="/contact">Contact Our Team</Button>
              </div>
            ) : (
              <div className="package-grid">
                {list.slice(0, 3).map((p) => (
                  <PackageCard key={p.slug} pkg={p} />
                ))}
              </div>
            )
          }
        </Async>
        <div className="center-row">
          <Button to="/packages" variant="gold" arrow>
            View All Packages
          </Button>
        </div>
      </div>
    </section>
  );
}
