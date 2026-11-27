import { faqs } from "../data/faqs";
import { useSeo } from "../hooks/useSeo";
import Accordion from "../components/ui/Accordion";
import PageHero from "../components/ui/PageHero";
import Button from "../components/ui/Button";

export default function Faq() {
  useSeo("Frequently Asked Questions", "Answers to common questions about Hajj and Umrah enquiries, documents and support at HajjWay.");
  return (
    <>
      <PageHero title="Frequently Asked Questions" text="Quick answers to common questions." crumbs={[{ label: "FAQ" }]} />
      <section className="section">
        <div className="container prose-block">
          <Accordion items={faqs} />
          <div className="center-row">
            <Button to="/contact" variant="secondary">Still have a question? Contact us</Button>
          </div>
        </div>
      </section>
    </>
  );
}
