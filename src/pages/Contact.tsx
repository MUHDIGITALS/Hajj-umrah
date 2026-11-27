import { hasContactDetails, site } from "../data/site";
import { useSeo } from "../hooks/useSeo";
import EnquiryForm from "../components/booking/EnquiryForm";
import { Icon } from "../components/Icons";
import PageHero from "../components/ui/PageHero";
import Notice from "../components/ui/Notice";

export default function Contact() {
  useSeo("Contact Us", "Contact HajjWay Travel Services about Hajj and Umrah packages, booking enquiries and pilgrim support.");
  const { phone, email, whatsapp, address } = site.contact;
  return (
    <>
      <PageHero title="Contact Us" text="Tell us what you are planning and our team will reply." crumbs={[{ label: "Contact" }]} />
      <section className="section">
        <div className="container contact-layout">
          <div>
            <h2>Talk to our team</h2>
            {hasContactDetails ? (
              <ul className="contact-list">
                {phone && <li><Icon name="phone" size={22} /><a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a></li>}
                {email && <li><Icon name="mail" size={22} /><a href={`mailto:${email}`}>{email}</a></li>}
                {whatsapp && <li><Icon name="phone" size={22} /><a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>}
                {address && <li><Icon name="pin" size={22} /><span>{address}</span></li>}
              </ul>
            ) : (
              <Notice tone="demo">Telephone, email, WhatsApp and address will appear here once HajjWay supplies them. For now, use the form.</Notice>
            )}
            <p>We reply using the email address or phone number you give us.</p>
          </div>
          <div id="message" className="contact-form">
            <h2>Send an enquiry</h2>
            <EnquiryForm />
          </div>
        </div>
      </section>
    </>
  );
}
