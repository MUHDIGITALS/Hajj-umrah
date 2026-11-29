import { hasContactDetails, site } from "../data/site";
import { useSeo } from "../hooks/useSeo";
import EnquiryForm from "../components/booking/EnquiryForm";
import { Icon, type IconName } from "../components/Icons";
import PageHero from "../components/ui/PageHero";
import Reveal from "../components/ui/Reveal";

export default function Contact() {
  useSeo("Contact Us", "Contact Wetravels Nusuk Services about Umrah packages, visa assistance and pilgrim support.");
  const { phone, email, whatsapp, address, hours } = site.contact;
  const cards: { key: string; icon: IconName; label: string; value: string; href?: string; external?: boolean }[] = [
    phone && { key: "phone", icon: "phone", label: "Call us", value: phone, href: `tel:${phone.replace(/\s/g, "")}` },
    whatsapp && { key: "wa", icon: "headset", label: "WhatsApp", value: "Chat with our team", href: `https://wa.me/${whatsapp}`, external: true },
    email && { key: "mail", icon: "mail", label: "Email", value: email, href: `mailto:${email}` },
    address && { key: "pin", icon: "pin", label: "Visit our office", value: address },
    hours && { key: "hours", icon: "calendar", label: "Opening hours", value: hours },
  ].filter(Boolean) as never;

  return (
    <>
      <PageHero title="Contact Us" text="Tell us what you are planning and our team will reply." crumbs={[{ label: "Contact" }]} />
      <section className="section contact-section">
        <div className="container contact-layout">
          <Reveal>
            <div className="contact-info">
              <p className="contact-eyebrow">Get in touch</p>
              <h2>Talk to our team</h2>
              <p className="contact-lead">Questions about Umrah packages, visa assistance or Hajj registration? Reach us the way that suits you best.</p>
              {hasContactDetails && (
                <ul className="contact-cards">
                  {cards.map((c) => {
                    const body = (
                      <>
                        <span className="contact-card-icon"><Icon name={c.icon} size={22} /></span>
                        <span className="contact-card-text">
                          <small>{c.label}</small>
                          <strong>{c.value}</strong>
                        </span>
                      </>
                    );
                    return (
                      <li key={c.key}>
                        {c.href ? (
                          <a className="contact-card" href={c.href} {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{body}</a>
                        ) : (
                          <div className="contact-card contact-card--static">{body}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="contact-note">We reply using the email address or phone number you give us.</p>
            </div>
          </Reveal>
          <Reveal>
            <div id="message" className="contact-form">
              <h2>Send an enquiry</h2>
              <p className="contact-form-sub">Share a few details and we will get back to you.</p>
              <EnquiryForm kind="contact" detailFields={[{ name: "subject_topic", label: "Topic", hint: "Optional", placeholder: "e.g. Umrah package" }]} />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
