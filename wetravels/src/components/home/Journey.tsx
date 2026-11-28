import SectionHeading from "../ui/SectionHeading";

export const journeySteps = [
  { title: "Explore Packages", text: "Browse Hajj and Umrah options and compare what each includes." },
  { title: "Select Your Journey", text: "Choose the programme, travel date and number of pilgrims." },
  { title: "Complete Registration", text: "Send your enquiry and register your details with our team." },
  { title: "Confirm Your Booking", text: "Receive written confirmation of your arrangements and payment steps." },
  { title: "Prepare for Departure", text: "Use our guides and checklists, and ask us anything before you travel." },
];

export default function Journey() {
  return (
    <section className="section" aria-labelledby="journey-title">
      <div className="container">
        <SectionHeading
          id="journey-title"
          title="Your Pilgrimage, Step by Step"
          text="A simple path from first question to departure day, especially for first-time pilgrims."
          align="center"
        />
        <ol className="timeline">
          {journeySteps.map((s, i) => (
            <li key={s.title}>
              <span className="timeline-marker" aria-hidden="true">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
