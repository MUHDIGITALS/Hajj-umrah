import { useSeo } from "../hooks/useSeo";
import PageHero from "../components/ui/PageHero";
import Photo from "../components/ui/Photo";
import Notice from "../components/ui/Notice";
import type { PackageImage } from "../types";

const base = { src: "/hero.jpg" } as const;
const shots: (PackageImage & { w: number; h: number })[] = [
  { ...base, alt: "The Kaaba and Masjid al-Haram at sunset", position: "46% 60%", zoom: 1, w: 892, h: 636 },
  { ...base, alt: "Makkah Royal Clock Tower", position: "60% 15%", zoom: 1.8, w: 600, h: 800 },
  { ...base, alt: "Minarets of Masjid al-Haram", position: "8% 45%", zoom: 1.8, w: 800, h: 600 },
  { ...base, alt: "Pilgrims around the Kaaba", position: "50% 96%", zoom: 1.7, w: 800, h: 600 },
  { ...base, alt: "The Kaaba draped in the Kiswah", position: "46% 62%", zoom: 2.2, w: 600, h: 800 },
  { ...base, alt: "Arcades of the Haram courtyard", position: "90% 85%", zoom: 1.8, w: 800, h: 600 },
];

export default function Gallery() {
  useSeo("Gallery", "Photographs of Makkah and Madinah.");
  return (
    <>
      <PageHero title="Gallery" text="Views of the Holy Cities." crumbs={[{ label: "Gallery" }]} />
      <section className="section">
        <div className="container">
          <Notice tone="demo">This gallery currently shows crops of a single photograph. Licensed Makkah, Madinah and client photography will be added here.</Notice>
          <ul className="gallery">
            {shots.map((s, i) => (
              <li key={i} className={`gallery-item gallery-item--${i}`}>
                <Photo image={s} width={s.w} height={s.h} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
