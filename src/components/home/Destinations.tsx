import Photo from "../ui/Photo";
import { MadinahArt } from "../ui/Art";
import Button from "../ui/Button";
import Notice from "../ui/Notice";

export default function Destinations() {
  return (
    <section className="section section--deep" aria-labelledby="dest-title">
      <div className="container">
        <h2 id="dest-title" className="visually-hidden">Makkah and Madinah</h2>

        <article className="destination">
          <div className="destination-media">
            <Photo
              image={{ src: "/hero.jpg", alt: "The Kaaba and Masjid al-Haram in Makkah", position: "46% 60%", zoom: 1.15 }}
              width={800}
              height={600}
            />
          </div>
          <div className="destination-copy">
            <h3>Makkah</h3>
            <p>
              Home to the Kaaba and Masjid al-Haram, the direction of prayer for Muslims everywhere and the heart of
              both Hajj and Umrah.
            </p>
            <Button to="/guide/preparing-for-umrah" variant="ghost-light" arrow>
              Prepare for your visit
            </Button>
          </div>
        </article>

        <article className="destination destination--reverse">
          <div className="destination-media">
            <MadinahArt />
          </div>
          <div className="destination-copy">
            <h3>Madinah</h3>
            <p>
              The city of the Prophet ﷺ, with Al-Masjid an-Nabawi and its Green Dome, a place of calm and reflection
              for many pilgrims.
            </p>
            <Notice tone="demo">A photograph of Madinah will replace this illustration once supplied.</Notice>
          </div>
        </article>
      </div>
    </section>
  );
}
