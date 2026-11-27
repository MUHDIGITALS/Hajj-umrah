import { useSeo } from "../hooks/useSeo";
import PageHero from "../components/ui/PageHero";
import Notice from "../components/ui/Notice";
import Button from "../components/ui/Button";
import SectionHeading from "../components/ui/SectionHeading";
import { Icon, type IconName } from "../components/Icons";
import { principles } from "../components/home/About";

const services: { icon: IconName; title: string; text: string }[] = [
  { icon: "suitcase", title: "Hajj and Umrah packages", text: "Structured itineraries with the inclusions and exclusions set out clearly." },
  { icon: "book", title: "Preparation guidance", text: "Guides and checklists for first-time and returning pilgrims." },
  { icon: "headset", title: "Pilgrim assistance", text: "A team to answer questions before and during your journey." },
];

export default function About() {
  useSeo("About Us", "Learn how HajjWay approaches Hajj and Umrah travel services: clear communication, organised arrangements and support before departure.");
  return (
    <>
      <PageHero
        title="About HajjWay"
        text="Hajj and Umrah travel services built around clarity, care and dependable arrangements."
        crumbs={[{ label: "About Us" }]}
      />

      <section className="section">
        <div className="container prose-block">
          <SectionHeading title="Every Detail Matters. Every Pilgrim Matters." />
          <p>
            We believe the practical side of pilgrimage should be calm and well organised, so that your attention can
            stay on the purpose of the journey. That means giving you honest information about what each package
            includes, answering questions plainly, and supporting you well before you depart.
          </p>
          <ul className="principles">
            {principles.map((p) => (
              <li key={p.title}>
                <Icon name="check" size={22} strokeWidth={2.2} />
                <div>
                  <strong>{p.title}</strong>
                  <span>{p.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--sage" id="services" aria-labelledby="services-title">
        <div className="container">
          <SectionHeading id="services-title" title="Our services" />
          <ul className="service-list">
            {services.map((s) => (
              <li key={s.title}>
                <Icon name={s.icon} size={34} strokeWidth={1.3} />
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container prose-block">
          <Notice tone="demo">
            Company history, leadership, licences and partnerships will be published here once HajjWay supplies
            approved information.
          </Notice>
          <div className="center-row">
            <Button to="/contact" arrow>Speak With Our Team</Button>
          </div>
        </div>
      </section>
    </>
  );
}
