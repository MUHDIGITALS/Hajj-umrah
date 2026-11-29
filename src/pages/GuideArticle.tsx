import { getGuide, guides } from "../data/guides";
import { useSeo } from "../hooks/useSeo";
import { Link } from "../router";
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
            {guide.sections.map((s) => (
              <section key={s.heading}>
                <h2>{s.heading}</h2>
                {s.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </section>
            ))}
            {guide.sources && guide.sources.length > 0 && (
              <section className="article-sources" aria-labelledby="sources-title">
                <h2 id="sources-title">Sources and official links</h2>
                <ul>
                  {guide.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>
                    </li>
                  ))}
                </ul>
                {guide.updated && <p className="article-updated">Last checked against these sources: {guide.updated}.</p>}
              </section>
            )}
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
