import { testimonials } from "../../data/testimonials";
import SectionHeading from "../ui/SectionHeading";

export default function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <section className="section section--sage" aria-labelledby="testi-title">
      <div className="container">
        <SectionHeading id="testi-title" title="Words From Our Pilgrims" align="center" />
        <div className="testimonials">
          {testimonials.map((t, i) => (
            <figure key={i} className="testimonial">
              {t.isDemo && <span className="chip chip--demo">Demonstration content, not a real review</span>}
              <blockquote>{t.quote}</blockquote>
              <figcaption>
                {t.photo && <img src={t.photo} alt="" width={48} height={48} loading="lazy" />}
                <span>
                  <strong>{t.name}</strong>
                  <small>{t.journey}</small>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
