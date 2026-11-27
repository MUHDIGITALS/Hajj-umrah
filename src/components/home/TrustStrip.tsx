import { Icon, type IconName } from "../Icons";

const items: { icon: IconName; title: string; text: string }[] = [
  { icon: "shield", title: "Secure Booking", text: "A clear enquiry process with written confirmation." },
  { icon: "headset", title: "Dedicated Assistance", text: "A team to answer your questions before you travel." },
  { icon: "plane", title: "Organised Travel Arrangements", text: "Itineraries set out clearly, step by step." },
  { icon: "handshake", title: "Pilgrim Support", text: "Guidance and preparation for every stage." },
];

export default function TrustStrip() {
  return (
    <div className="container">
      <ul className="trust">
        {items.map((item) => (
          <li key={item.title}>
            <span className="trust-icon">
              <Icon name={item.icon} size={40} strokeWidth={1.2} />
            </span>
            <div>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
