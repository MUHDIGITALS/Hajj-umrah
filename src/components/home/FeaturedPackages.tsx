import { packagesByType } from "../../data/packages";
import PackageCard from "../packages/PackageCard";
import Button from "../ui/Button";
import Notice from "../ui/Notice";
import Reveal from "../ui/Reveal";
import SectionHeading from "../ui/SectionHeading";
import { Link } from "../../router";

export default function FeaturedPackages() {
  return (
    <section className="section" id="packages" aria-labelledby="packages-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="packages-title"
            title="Find the Journey That Is Right for You"
            text="Explore our pilgrimage options and discover the arrangements that suit your travel preferences."
          />
          <Notice tone="demo">
            The packages below are demonstration content. Final details are confirmed in writing by our team.
          </Notice>
        </Reveal>

        {(["hajj", "umrah"] as const).map((type) => (
          <div className="package-group" key={type}>
            <div className="package-group-head">
              <h3>{type === "hajj" ? "Hajj" : "Umrah"}</h3>
              <Link to={`/${type}-packages`} className="text-link">
                View {type === "hajj" ? "Hajj" : "Umrah"} packages
              </Link>
            </div>
            <div className="package-grid">
              {packagesByType(type).map((p) => (
                <PackageCard key={p.slug} pkg={p} />
              ))}
            </div>
          </div>
        ))}

        <div className="center-row">
          <Button to="/hajj-packages" variant="secondary" arrow>
            View All Packages
          </Button>
        </div>
      </div>
    </section>
  );
}
