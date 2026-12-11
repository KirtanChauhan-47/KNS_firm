import { Mail, MapPin, Phone } from "lucide-react";
import {
  Eyebrow,
  PageIntro,
  SectionIntro,
  WhatsAppButton,
} from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import { business } from "../../config/site";
import { ContactForm, SimulationNotice } from "../../features/enquiries/forms";
import { Faq } from "./wholesale";

export default function Contact() {
  return (
    <>
      <Seo
        title="Contact"
        path="/contact"
        description="Get in touch with Krishna Narmada Agro Solutions in Chhota Udepur, Gujarat, by phone, email or WhatsApp."
      />
      <PageIntro eyebrow="Contact" title="Let’s talk.">
        Reach out about mushroom products, wholesale supply or agricultural
        partnerships.
      </PageIntro>
      <section className="section">
        <div className="container enquiry-layout">
          <aside>
            <SectionIntro
              eyebrow="Reach the business"
              title="Contact details"
            />
            <address className="contact-lines">
              <div>
                <MapPin size={20} aria-hidden="true" />
                <span>
                  <strong>Business location</strong>
                  {business.place}
                </span>
              </div>
              {business.contacts.map((person) => (
                <div key={person.name}>
                  <Phone size={19} aria-hidden="true" />
                  <span>
                    <strong>{person.name}</strong>
                    <a href={"tel:" + person.tel}>{person.phone}</a>
                  </span>
                </div>
              ))}
              <div>
                <Mail size={19} aria-hidden="true" />
                <span>
                  <strong>Email</strong>
                  <a href={"mailto:" + business.email}>{business.email}</a>
                </span>
              </div>
            </address>
            <WhatsAppButton />
          </aside>
          <div className="form-panel">
            <Eyebrow>General enquiries</Eyebrow>
            <h2>Send a message</h2>
            <SimulationNotice />
            <ContactForm />
          </div>
        </div>
      </section>
      <section className="section plans-section">
        <div className="container split-text">
          <SectionIntro
            eyebrow="Contact information"
            title="Frequently asked questions."
          />
          <Faq
            items={[
              {
                question: "Where is the company based?",
                answer:
                  business.place +
                  ". Contact the business directly about a visit.",
              },
              {
                question: "How can I request a wholesale quote?",
                answer:
                  "Use the wholesale page to try the enquiry flow, or call, email or message the company directly.",
              },
            ]}
          />
        </div>
      </section>
    </>
  );
}
