import { getSiteContent } from "../services/api";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import Async from "../components/ui/Async";
import Notice from "../components/ui/Notice";
import PageHero from "../components/ui/PageHero";

interface Doc { title: string; draft?: boolean; pending?: string; sections?: { heading?: string; body: string }[] }
const KEYS = { privacy: "legal_privacy", terms: "legal_terms", refund: "legal_refund", cookies: "legal_cookies" } as const;

export default function Legal({ kind }: { kind: keyof typeof KEYS }) {
  const [state, retry] = useLoad(() => getSiteContent<Doc>(KEYS[kind]), [kind]);
  useSeo(state.status === "ok" && state.data ? state.data.title : "Legal", "Legal information from Wetravels Nusuk Services.");
  return (
    <Async state={state} retry={retry}>
      {(d) => (
        <>
          <PageHero title={d?.title ?? "Legal"} crumbs={[{ label: d?.title ?? "Legal" }]} />
          <section className="section">
            <div className="container prose-block">
              {d?.pending && <Notice tone="demo">{d.pending}</Notice>}
              {d?.sections?.map((s, i) => (
                <div key={i}>
                  {s.heading && <h2>{s.heading}</h2>}
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </Async>
  );
}
