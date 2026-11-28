import { supabase, mediaUrl } from "../lib/supabase";
import { useLoad } from "../hooks/useLoad";
import { useSeo } from "../hooks/useSeo";
import { Link } from "../router";
import { formatDate } from "../services/api";
import Async from "../components/ui/Async";
import PageHero from "../components/ui/PageHero";

export interface Article { id: string; slug: string; title: string; excerpt: string | null; category: string; cover_path: string | null; cover_alt: string | null; author_name: string | null; published_at: string | null; body?: string }

export default function Journal() {
  useSeo("Travel Journal", "Travel updates, preparation notes and guidance from Wetravels Nusuk Services.");
  const [state, retry] = useLoad<Article[]>(async () => {
    await supabase.rpc("publish_due_articles"); // releases posts scheduled for now or earlier
    const { data, error } = await supabase.from("articles").select("id,slug,title,excerpt,category,cover_path,cover_alt,author_name,published_at").eq("status", "published").order("published_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  }, []);
  return (
    <>
      <PageHero title="Travel Journal" text="Preparation notes, travel updates and guidance." crumbs={[{ label: "Travel Journal" }]} />
      <section className="section">
        <div className="container">
          <Async state={state} retry={retry}>
            {(list) => list.length === 0 ? (
              <div className="empty-state"><h2>No articles yet</h2><p>Check back soon, or read our <Link to="/guide">Pilgrim’s Guide</Link>.</p></div>
            ) : (
              <div className="package-grid">
                {list.map((a) => (
                  <article className="package-card" key={a.id}>
                    {a.cover_path && <div className="photo" style={{ aspectRatio: "4 / 3" }}><img src={mediaUrl(a.cover_path)!} alt={a.cover_alt ?? ""} loading="lazy" /></div>}
                    <div className="package-card-body">
                      <small>{a.category.replace(/_/g, " ")}{a.published_at ? ` · ${formatDate(a.published_at.slice(0, 10))}` : ""}</small>
                      <h3><Link to={`/journal/${a.slug}`}>{a.title}</Link></h3>
                      {a.excerpt && <p>{a.excerpt}</p>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Async>
        </div>
      </section>
    </>
  );
}
