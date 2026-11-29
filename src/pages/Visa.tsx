import { getSiteContent, peekSiteContent } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import EnquiryForm from "../components/booking/EnquiryForm";
import Async from "../components/ui/Async";
import PageHero from "../components/ui/PageHero";

interface VisaPage { intro?: string; steps?: string[]; who_for?: string; documents?: string[]; speed_claim_approved?: boolean }

export default function Visa() {
  useSeo("Umrah Visa Assistance", "Umrah visa application assistance from Wetravels Nusuk Services.");
  const [state, retry] = useLoad(() => getSiteContent<VisaPage>("visa_page"), [], () => peekSiteContent<VisaPage>("visa_page"));
  return (
    <>
      <PageHero title="Umrah Visa Assistance" text="Help with your application, step by step." crumbs={[{ label: "Visa Assistance" }]} />
      <section className="section">
        <div className="container prose-block">
          <Async state={state} retry={retry}>
            {(c) => (
              <>
                {/* The seeded intro makes a speed claim that management has not approved. Show it only once approved. */}
                <p>{c?.speed_claim_approved && c.intro ? c.intro : "Umrah visa application assistance. Processing and approval remain subject to the relevant authorities."}</p>
                {c?.who_for && <p>{c.who_for}</p>}
                {c?.steps && c.steps.length > 0 && (
                  <>
                    <h2>How it works</h2>
                    <ol className="plain-list">{c.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                  </>
                )}
                {c?.documents && c.documents.length > 0 && (<><h2>Documents</h2><ul className="plain-list">{c.documents.map((d) => <li key={d}>{d}</li>)}</ul></>)}
              </>
            )}
          </Async>
          <h2>Start a visa enquiry</h2>
          <EnquiryForm
            kind="visa_assistance"
            subject="Visa assistance"
            detailFields={[
              { name: "travel_date", label: "Intended travel date", type: "date", hint: "Optional" },
              { name: "travellers", label: "Number of travellers", hint: "Optional" },
            ]}
          />
        </div>
      </section>
    </>
  );
}
