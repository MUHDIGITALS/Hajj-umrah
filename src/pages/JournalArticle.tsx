import { supabase } from "../lib/supabase";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import Async from "../components/ui/Async";
import PageHero from "../components/ui/PageHero";
import NotFound from "./NotFound";
import type { Article } from "./Journal";

export default function JournalArticle({ slug }: { slug: string }) {
  const [state, retry] = useLoad<Article | null>(async () => {
    await supabase.rpc("publish_due_articles"); // releases posts scheduled for now or earlier
    const { data, error } = await supabase.from("articles").select("*").eq("slug", slug).eq("status", "published").maybeSingle();
    if (error) throw error;
    return data;
  }, [slug]);
  useSeo(state.status === "ok" && state.data ? state.data.title : "Article", state.status === "ok" && state.data?.excerpt ? state.data.excerpt : "Travel Journal article.");
  return (
    <Async state={state} retry={retry}>
      {(a) => !a ? <NotFound /> : (
        <>
          <PageHero title={a.title} crumbs={[{ to: "/journal", label: "Travel Journal" }, { label: a.title }]} />
          <section className="section">
            <div className="container prose-block">
              {/* Plain text body: paragraphs split on blank lines. Never injected as HTML. */}
              {(a.body ?? "").split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
              {a.author_name && <p className="small-note">By {a.author_name}</p>}
            </div>
          </section>
        </>
      )}
    </Async>
  );
}
