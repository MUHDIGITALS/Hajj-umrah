import Photo from "../ui/Photo";
import { Icon, type IconName } from "../Icons";
import Button from "../ui/Button";
import SectionHeading from "../ui/SectionHeading";
import Reveal from "../ui/Reveal";

export const principles: { title: string; text: string; icon: IconName }[] = [
  { icon: "pin", title: "Thoughtful travel planning", text: "Every itinerary is set out so you know what to expect." },
  { icon: "mail", title: "Clear communication", text: "Plain answers, in writing, whenever you need them." },
  { icon: "calendar", title: "Organised arrangements", text: "Details are coordinated so you can focus on worship." },
  { icon: "headset", title: "Customer assistance", text: "A real person to talk to when you have questions." },
  { icon: "clipboard", title: "Transparent package information", text: "What is included and excluded is stated up front." },
  { icon: "lifebuoy", title: "Support before departure", text: "Preparation guidance well before you travel." },
  { icon: "suitcase", title: "Umrah packages", text: "Packages arranged around your group, dates and needs." },
  { icon: "file", title: "Visa assistance", text: "Guidance through each step of your Umrah visa application." },
];

export default function About() {
  return (
    <section className="section section--mist section--about" id="about" aria-labelledby="about-title">
      <div className="container">
        <Reveal>
          <SectionHeading
            id="about-title"
            title="Every Detail Matters. Every Pilgrim Matters."
            text="Hajj and Umrah are among the most significant journeys of a lifetime. We believe the practical side should be calm, clear and well organised, so that your attention can stay on the purpose of the journey."
          />
        </Reveal>
        <div className="split split--about">
          <div className="split-media">
            <Photo
              image={{ src: "/hero.jpg", alt: "The Kaaba surrounded by pilgrims at dusk", position: "47% 70%", zoom: 1.25 }}
              width={720}
              height={860}
            />
          </div>
          <Reveal className="split-copy">
            <ul className="principles">
              {principles.map((p) => (
                <li key={p.title}>
                  <i className="p-ico"><Icon name={p.icon} size={20} strokeWidth={1.9} /></i>
                  <div>
                    <strong>{p.title}</strong>
                    <span>{p.text}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="btn-row">
              <Button to="/packages" variant="gold" arrow>
                View Packages
              </Button>
              <Button to="/about" variant="secondary" arrow>
                About Wetravels
              </Button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
