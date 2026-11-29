import { getFaqs, peekFaqs } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import Accordion from "../components/ui/Accordion";
import Async from "../components/ui/Async";
import Button from "../components/ui/Button";
import PageHero from "../components/ui/PageHero";

export default function Faq() {
  useSeo("Frequently Asked Questions", "Answers to common questions about Umrah bookings, documents and support at Wetravels Nusuk Services.");
  const [state, retry] = useLoad(getFaqs, [], peekFaqs);
  return (
    <>
      <PageHero title="Frequently Asked Questions" text="Quick answers to common questions." crumbs={[{ label: "FAQ" }]} />
      <section className="section">
        <div className="container prose-block">
          <Async state={state} retry={retry}>
            {(list) => {
              const sections = [...new Set(list.map((f) => f.section))];
              return sections.map((s) => (
                <div key={s}>
                  {sections.length > 1 && <h2>{s}</h2>}
                  <Accordion items={list.filter((f) => f.section === s).map((f) => ({ question: f.question, answer: f.answer }))} />
                </div>
              ));
            }}
          </Async>
          <div className="center-row">
            <Button to="/contact" variant="secondary">Still have a question? Contact us</Button>
          </div>
        </div>
      </section>
    </>
  );
}
