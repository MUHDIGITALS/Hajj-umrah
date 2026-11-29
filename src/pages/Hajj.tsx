import { getSiteContent, peekSiteContent } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import EnquiryForm from "../components/booking/EnquiryForm";
import Async from "../components/ui/Async";
import Notice from "../components/ui/Notice";
import PageHero from "../components/ui/PageHero";

interface HajjPage { intro?: string; notice?: string }

export default function Hajj() {
  useSeo("Hajj", "Register your interest in Hajj with Wetravels Nusuk Services.");
  const [state, retry] = useLoad(() => getSiteContent<HajjPage>("hajj_page"), [], () => peekSiteContent<HajjPage>("hajj_page"));
  return (
    <>
      <PageHero title="Hajj" text="Register your interest and we will contact you when arrangements are confirmed." crumbs={[{ label: "Hajj" }]} />
      <section className="section">
        <div className="container prose-block">
          <Async state={state} retry={retry}>
            {(c) => (
              <>
                {c?.intro && <p>{c.intro}</p>}
                {c?.notice && <Notice>{c.notice}</Notice>}
              </>
            )}
          </Async>
          <h2>Register your interest</h2>
          <EnquiryForm kind="hajj_interest" subject="Hajj interest" submitLabel="Register Interest" successTitle="Interest registered" />
        </div>
      </section>
    </>
  );
}
