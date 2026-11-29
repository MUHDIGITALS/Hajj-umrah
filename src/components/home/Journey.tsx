import { useState } from "react";
import SectionHeading from "../ui/SectionHeading";
import Button from "../ui/Button";

type Step = { title: string; text: string };

/** Based on the Saudi Ministry of Hajj and Umrah's Umrah and Visit Guide. Full detail is in /guide. */
export const umrahSteps: Step[] = [
  { title: "Prepare your entry", text: "Secure your visa, complete the required meningitis vaccination and register your trip on the official Nusuk platform." },
  { title: "Ihram and intention", text: "Enter ihram at the miqat, make the intention for Umrah and begin reciting the talbiyah." },
  { title: "Tawaf", text: "Circle the Kaaba seven times, beginning and ending at the Black Stone." },
  { title: "Two rak'ahs and Zamzam", text: "Pray two rak'ahs, ideally near Maqam Ibrahim, then drink Zamzam water." },
  { title: "Sa'i", text: "Walk seven laps between Safa and Marwah, starting at Safa and finishing at Marwah." },
  { title: "Halq or taqsir", text: "Men shave or trim the hair, and women trim a little from the ends. This completes Umrah." },
];

export const hajjSteps: Step[] = [
  { title: "Ihram for Hajj", text: "Enter ihram with the intention for your type of Hajj: Tamattu, Qiran or Ifrad." },
  { title: "8th Dhul Hijjah: Mina", text: "Travel to Mina and spend the day and night in prayer and remembrance." },
  { title: "9th: Arafah and Muzdalifah", text: "Stand at Arafah from midday to sunset, the heart of Hajj, then spend the night at Muzdalifah." },
  { title: "10th: Eid day", text: "Stone Jamrat al-Aqabah, offer the sacrifice, shave or trim, then perform Tawaf al-Ifadah and Sa'i in Makkah." },
  { title: "11th to 13th: Tashreeq", text: "Return to Mina and stone the three Jamarat each day after midday." },
  { title: "Farewell Tawaf", text: "Perform the farewell Tawaf before you leave Makkah." },
];

export default function Journey() {
  const [tab, setTab] = useState<"umrah" | "hajj">("umrah");
  const steps = tab === "umrah" ? umrahSteps : hajjSteps;
  return (
    <section className="section" aria-labelledby="journey-title">
      <div className="container">
        <SectionHeading
          id="journey-title"
          title="Your Pilgrimage, Step by Step"
          text="The rites in order, drawn from the guidance of the Saudi Ministry of Hajj and Umrah."
          align="center"
        />
        <div className="steps-tabs" role="tablist" aria-label="Choose a pilgrimage">
          {(["umrah", "hajj"] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={`steps-tab${tab === t ? " is-on" : ""}`} onClick={() => setTab(t)}>
              {t === "umrah" ? "Umrah" : "Hajj"}
            </button>
          ))}
        </div>
        <ol className="steps-grid" role="tabpanel">
          {steps.map((s, i) => (
            <li key={s.title}>
              <span className="timeline-marker" aria-hidden="true">{i + 1}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="center-row">
          <Button to={tab === "umrah" ? "/guide/umrah-step-by-step" : "/guide/hajj-step-by-step"} variant="gold" arrow>
            Read the full {tab === "umrah" ? "Umrah" : "Hajj"} guide
          </Button>
        </div>
      </div>
    </section>
  );
}
