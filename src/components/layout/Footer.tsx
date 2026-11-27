import { Link } from "../../router";
import { Icon, Logo } from "../Icons";
import { hasContactDetails, site } from "../../data/site";

const columns = [
  {
    title: "Company",
    links: [
      { to: "/about", label: "About Us" },
      { to: "/about#services", label: "Our Services" },
      { to: "/contact", label: "Contact" },
      { to: "/faq", label: "Frequently Asked Questions" },
    ],
  },
  {
    title: "Travel",
    links: [
      { to: "/hajj-packages", label: "Hajj Packages" },
      { to: "/umrah-packages", label: "Umrah Packages" },
      { to: "/guide", label: "Pilgrim’s Guide" },
      { to: "/guide/essential-travel-documents", label: "Travel Preparation" },
    ],
  },
  {
    title: "Support",
    links: [
      { to: "/my-booking", label: "Manage My Booking" },
      { to: "/contact", label: "Booking Enquiries" },
      { to: "/contact#message", label: "Customer Support" },
    ],
  },
  {
    title: "Legal",
    links: [
      { to: "/privacy", label: "Privacy Policy" },
      { to: "/terms", label: "Terms and Conditions" },
    ],
  },
];

export default function Footer() {
  const { phone, email, whatsapp, address } = site.contact;
  const social = Object.entries(site.social).filter(([, url]) => url) as [string, string][];

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" className="logo logo--light" aria-label="HajjWay Travel Services home">
              <Logo size={48} />
              <span className="logo-text">
                <span className="logo-name">HajjWay</span>
                <span className="logo-sub">TRAVEL SERVICES</span>
              </span>
            </Link>
            <p>Hajj and Umrah travel services, with clear information and dedicated assistance.</p>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="footer-contact">
            <h2>Contact</h2>
            <ul>
              {phone && (
                <li>
                  <Icon name="phone" size={18} />
                  <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>
                </li>
              )}
              {email && (
                <li>
                  <Icon name="mail" size={18} />
                  <a href={`mailto:${email}`}>{email}</a>
                </li>
              )}
              {whatsapp && (
                <li>
                  <Icon name="phone" size={18} />
                  <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                </li>
              )}
              {address && (
                <li>
                  <Icon name="pin" size={18} />
                  <span>{address}</span>
                </li>
              )}
              {!hasContactDetails && (
                <li>
                  <Icon name="mail" size={18} />
                  <Link to="/contact">Send us a message</Link>
                </li>
              )}
            </ul>
            {social.length > 0 && (
              <ul className="footer-social" aria-label="Social media">
                {social.map(([name, url]) => (
                  <li key={name}>
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {name === "x" ? "X" : name[0].toUpperCase() + name.slice(1)}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="footer-base">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
