import { useSeo } from "../hooks/useSeo";
import Notice from "../components/ui/Notice";
import PageHero from "../components/ui/PageHero";

const content = {
  privacy: {
    title: "Privacy Policy",
    seo: "How HajjWay Travel Services handles personal information.",
    points: [
      "What personal information we collect and why (data minimisation).",
      "How long we keep it and how it is protected.",
      "Your rights of access, correction and deletion under the Nigeria Data Protection Act.",
      "How to contact us about your data.",
    ],
  },
  terms: {
    title: "Terms and Conditions",
    seo: "Booking terms and conditions for HajjWay Travel Services.",
    points: [
      "How enquiries become confirmed bookings.",
      "Payment, cancellation and refund terms.",
      "Responsibilities of the company and of pilgrims.",
      "Governing law and complaints.",
    ],
  },
} as const;

export default function Legal({ kind }: { kind: keyof typeof content }) {
  const c = content[kind];
  useSeo(c.title, c.seo);
  return (
    <>
      <PageHero title={c.title} crumbs={[{ label: c.title }]} />
      <section className="section">
        <div className="container prose-block">
          <Notice tone="demo">The full text must be written or approved by HajjWay and reviewed by a legal adviser before launch.</Notice>
          <h2>This page will cover</h2>
          <ul className="plain-list">
            {c.points.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </div>
      </section>
    </>
  );
}
