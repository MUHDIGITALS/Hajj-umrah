import { getGuide, guides } from "../data/guides";
import { useSeo } from "../hooks/useSeo";
import { Link } from "../router";
import Notice from "../components/ui/Notice";
import PageHero from "../components/ui/PageHero";
import NotFound from "./NotFound";

export default function GuideArticle({ slug }: { slug: string }) {
  const guide = getGuide(slug);
  useSeo(guide ? guide.title : "Guide not found", guide ? guide.summary : "This guide could not be found.");
  if (!guide) return <NotFound />;
  const others = guides.filter((g) => g.slug !== slug).slice(0, 4);

  return (
    <>
      <PageHero title={guide.title} text={guide.summary} crumbs={[{ to: "/guide", label: "Pilgrim’s Guide" }, { label: guide.title }]} />
      <section className="section">
        <div className="container article-layout">
          <article className="prose-block">
            {guide.religious && (
              <Notice tone="demo">
                Draft content. Religious guidance on this page must be reviewed by a qualified scholar before it is
                published as authoritative.
              </Notice>
            )}
            {guide.sections.map((s) => (
              <section key={s.heading}>
                <h2>{s.heading}</h2>
                {s.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </section>
            ))}
          </article>
          <aside className="article-aside" aria-label="More guides">
            <h2>More guides</h2>
            <ul>
              {others.map((g) => (
                <li key={g.slug}><Link to={`/guide/${g.slug}`}>{g.title}</Link></li>
              ))}
              <li><Link to="/faq">Frequently asked questions</Link></li>
            </ul>
          </aside>
        </div>
      </section>
    </>
  );
}
