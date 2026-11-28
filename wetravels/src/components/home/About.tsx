import Photo from "../ui/Photo";
import { Icon } from "../Icons";
import Button from "../ui/Button";
import SectionHeading from "../ui/SectionHeading";
import Reveal from "../ui/Reveal";

export const principles = [
  { title: "Thoughtful travel planning", text: "Every itinerary is set out so you know what to expect." },
  { title: "Clear communication", text: "Plain answers, in writing, whenever you need them." },
  { title: "Organised arrangements", text: "Details are coordinated so you can focus on worship." },
  { title: "Customer assistance", text: "A real person to talk to when you have questions." },
  { title: "Transparent package information", text: "What is included and excluded is stated up front." },
  { title: "Support before departure", text: "Preparation guidance well before you travel." },
];

export default function About() {
  return (
    <section className="section section--mist" id="about" aria-labelledby="about-title">
      <div className="container split">
        <div className="split-media">
          <Photo
            image={{ src: "/hero.jpg", alt: "The Kaaba surrounded by pilgrims at dusk", position: "47% 70%", zoom: 1.25 }}
            width={720}
            height={860}
          />
        </div>
        <Reveal className="split-copy">
          <SectionHeading
            id="about-title"
            title="Every Detail Matters. Every Pilgrim Matters."
            text="Hajj and Umrah are among the most significant journeys of a lifetime. We believe the practical side should be calm, clear and well organised, so that your attention can stay on the purpose of the journey."
          />
          <ul className="principles">
            {principles.map((p) => (
              <li key={p.title}>
                <Icon name="check" size={22} strokeWidth={2.2} />
                <div>
                  <strong>{p.title}</strong>
                  <span>{p.text}</span>
                </div>
              </li>
            ))}
          </ul>
          <Button to="/about" variant="secondary" arrow>
            About Wetravels
          </Button>
        </Reveal>
      </div>
    </section>
  );
}
