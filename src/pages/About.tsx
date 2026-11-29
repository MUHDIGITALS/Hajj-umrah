import { getSiteContent, peekSiteContent } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import Async from "../components/ui/Async";
import PageHero from "../components/ui/PageHero";
import Button from "../components/ui/Button";
import SectionHeading from "../components/ui/SectionHeading";
import { Icon } from "../components/Icons";
import { principles } from "../components/home/About";

interface AboutC { heading?: string; body?: string[]; profile?: string; vision?: string; mission?: string }

export default function About() {
  useSeo("About Us", "Learn about Wetravels Nusuk Services: clear arrangements, honest pricing and practical guidance for Hajj and Umrah.");
  const [state, retry] = useLoad(() => getSiteContent<AboutC>("about"), [], () => peekSiteContent<AboutC>("about"));
  return (
    <>
      <PageHero title="About Wetravels" text="Making Sacred Journeys Easier." crumbs={[{ label: "About Us" }]} />
      <section className="section">
        <div className="container prose-block">
          <Async state={state} retry={retry}>
            {(c) => (
              <>
                {c?.heading && <SectionHeading title={c.heading} />}
                {c?.body?.map((p) => <p key={p}>{p}</p>)}
                {c?.profile && <p>{c.profile}</p>}
                {c?.mission && <><h2>Our mission</h2><p>{c.mission}</p></>}
                {c?.vision && <><h2>Our vision</h2><p>{c.vision}</p></>}
              </>
            )}
          </Async>
          <ul className="principles">
            {principles.map((p) => (
              <li key={p.title}>
                <i className="p-ico"><Icon name={p.icon} size={20} strokeWidth={1.9} /></i>
                <div><strong>{p.title}</strong><span>{p.text}</span></div>
              </li>
            ))}
          </ul>
          <div className="center-row"><Button to="/contact" arrow>Speak With Our Team</Button></div>
        </div>
      </section>
    </>
  );
}
