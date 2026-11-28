import { supabase } from "../../lib/supabase";
import { useLoad } from "../../hooks/useLoad";
import SectionHeading from "../ui/SectionHeading";

interface T { id: string; display_name: string; journey: string | null; quote: string }

export default function Testimonials() {
  const [state] = useLoad<T[]>(async () => {
    const { data, error } = await supabase.from("testimonials").select("id,display_name,journey,quote").eq("approved", true).limit(6);
    if (error) throw error;
    return data ?? [];
  }, []);
  if (state.status !== "ok" || state.data.length === 0) return null;
  return (
    <section className="section section--mist" aria-labelledby="testi-title">
      <div className="container">
        <SectionHeading id="testi-title" title="Words From Our Pilgrims" align="center" />
        <div className="testimonials">
          {state.data.map((t) => (
            <figure key={t.id} className="testimonial">
              <blockquote>{t.quote}</blockquote>
              <figcaption>
                <span>
                  <strong>{t.display_name}</strong>
                  {t.journey && <small>{t.journey}</small>}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
