import { useState } from "react";
import { useSeo } from "../hooks/useSeo";
import { Link } from "../router";
import { Icon, type IconName } from "../components/Icons";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";

type TabId = "overview" | "booking" | "itinerary" | "documents" | "checklist" | "support";

const tabs: { id: TabId; label: string; icon: IconName }[] = [
  { id: "overview", label: "Dashboard", icon: "home" },
  { id: "booking", label: "My Package", icon: "suitcase" },
  { id: "itinerary", label: "Itinerary", icon: "calendar" },
  { id: "documents", label: "Documents", icon: "folder" },
  { id: "checklist", label: "Checklist", icon: "clipboard" },
  { id: "support", label: "Support", icon: "lifebuoy" },
];

const checklistItems = [
  "Read the Pilgrim’s Guide for your journey",
  "Check passport validity and entry requirements",
  "Speak to your doctor about health and medication",
  "Share your details securely with our team",
  "Review your confirmed itinerary",
  "Pack using the packing checklist",
  "Save your group leader’s contact details",
];

const empties: Record<Exclude<TabId, "overview" | "checklist">, { title: string; text: string }> = {
  booking: { title: "No package linked yet", text: "Your selected package, booking status and payment status will appear here once your booking is confirmed." },
  itinerary: { title: "No itinerary yet", text: "Your day-by-day itinerary and departure information will appear here after confirmation." },
  documents: { title: "Document centre", text: "Upload and review of documents requires a secure, access-controlled backend. It is not available yet." },
  support: { title: "Support requests", text: "Until accounts are live, please use the contact page to reach our team." },
};

function Ring({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <svg width="68" height="68" viewBox="0 0 68 68" role="img" aria-label={`${Math.round(value * 100)} percent of checklist complete`}>
      <circle cx="34" cy="34" r={r} fill="none" stroke="#EFE7D2" strokeWidth="6" />
      <circle
        cx="34" cy="34" r={r} fill="none" stroke="#C99A36" strokeWidth="6" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 34 34)"
        style={{ transition: "stroke-dashoffset .4s ease" }}
      />
      <text x="34" y="39" textAnchor="middle" fontSize="15" fontWeight="600" fill="#101D2B">{Math.round(value * 100)}%</text>
    </svg>
  );
}

function Checklist() {
  const [done, setDone] = useState<boolean[]>(() => checklistItems.map(() => false));
  const count = done.filter(Boolean).length;
  return (
    <section className="portal-card" aria-labelledby="chk-title">
      <div className="portal-card-head">
        <div>
          <h2 id="chk-title">Preparation checklist</h2>
          <p>{count} of {checklistItems.length} complete. Ticks are for your own use and are not saved.</p>
        </div>
        <Ring value={count / checklistItems.length} />
      </div>
      <ul className="checklist">
        {checklistItems.map((item, i) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={done[i]} onChange={() => setDone((d) => d.map((x, j) => (j === i ? !x : x)))} />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Empty({ id }: { id: keyof typeof empties }) {
  const e = empties[id];
  return (
    <section className="portal-card empty-state">
      <h2>{e.title}</h2>
      <p>{e.text}</p>
      {id === "support" && <Button to="/contact">Contact Our Team</Button>}
    </section>
  );
}

export default function MyBooking() {
  useSeo("My Sacred Journey", "The Wetravels pilgrim portal: booking status, itinerary, documents and preparation checklist.", { noindex: true });
  const [tab, setTab] = useState<TabId>("overview");

  return (
    <section className="section portal-section">
      <div className="container">
        <Notice tone="demo">
          Preview layout. Sign-in and live booking data are not connected yet, so no personal information is shown or saved.
        </Notice>

        <div className="portal">
          <nav className="portal-nav" aria-label="My Sacred Journey">
            <ul>
              {tabs.map((t) => (
                <li key={t.id}>
                  <button type="button" className={tab === t.id ? "is-active" : ""} aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>
                    <Icon name={t.icon} size={20} />
                    <span>{t.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="portal-main">
            <div className="portal-banner">
              <h1>My Sacred Journey</h1>
              <p>Your package, itinerary, documents and preparation in one organised place.</p>
              <div className="cta-row">
                <Link to="/login" className="btn btn--gold btn--sm"><span>Log in</span></Link>
                <Link to="/register" className="btn btn--ghost-light btn--sm"><span>Create account</span></Link>
              </div>
            </div>

            {tab === "overview" && (
              <>
                <Checklist />
                <section className="portal-card" aria-labelledby="bk-title">
                  <div className="portal-card-head">
                    <h2 id="bk-title">Your booking</h2>
                    <button type="button" className="text-link" onClick={() => setTab("booking")}>View details</button>
                  </div>
                  <dl className="status-list">
                    <div><dt>Selected package</dt><dd><span className="status status--idle">Not linked yet</span></dd></div>
                    <div><dt>Booking status</dt><dd><span className="status status--idle">Not available</span></dd></div>
                    <div><dt>Payment status</dt><dd><span className="status status--idle">Not available</span></dd></div>
                    <div><dt>Departure</dt><dd><span className="status status--idle">To be confirmed</span></dd></div>
                  </dl>
                </section>
              </>
            )}
            {tab === "checklist" && <Checklist />}
            {tab !== "overview" && tab !== "checklist" && <Empty id={tab} />}
          </div>

          <aside className="portal-side" aria-label="Profile and announcements">
            <div className="portal-profile">
              <span className="avatar" aria-hidden="true"><Icon name="user" size={36} strokeWidth={1.4} /></span>
              <strong>Welcome, pilgrim</strong>
              <span className="small-note">Log in to see your profile</span>
            </div>
            <div className="portal-announce">
              <h2><Icon name="bell" size={18} /> Announcements</h2>
              <p>No announcements yet. Important updates from our team will appear here.</p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
