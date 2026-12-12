import { Link } from "react-router";
import {
  PageIntro,
  QuoteBand,
  SectionIntro,
  TextLink,
} from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import { Button } from "../../components/ui/button";
import { business } from "../../config/site";

export function Farm() {
  return (
    <>
      <Seo
        title="Our Farm"
        path="/our-farm"
        description="Learn about our oyster mushroom focus and planned agricultural infrastructure in Gujarat."
      />
      <PageIntro eyebrow="Our farm" title="Starting with oyster mushrooms.">
        Our agricultural focus begins with oyster mushroom cultivation in the
        Chhota Udepur region.
      </PageIntro>
      <section className="section">
        <div className="container farm-grid">
          <figure className="feature-image">
            <img
              src="/images/farm.webp"
              width="1100"
              height="733"
              loading="lazy"
              alt="Illustration of an oyster mushroom growing room"
            />
            <figcaption>
              Illustrative growing room. Facility photography is pending.
            </figcaption>
          </figure>
          <div>
            <SectionIntro
              eyebrow="Cultivation focus"
              title="Growing and handling."
            >
              Oyster mushroom cultivation involves preparing a growing medium
              and maintaining suitable conditions as the mushrooms develop. At
              harvest, careful handling helps protect their delicate caps.
            </SectionIntro>
            <p>
              For wholesale enquiries, we discuss product condition, packaging
              and timing with each buyer before confirming supply.
            </p>
          </div>
        </div>
      </section>
      <section className="section plans-section">
        <div className="container split-text">
          <SectionIntro
            eyebrow="Development plans"
            title="From growing to processing."
          >
            Mushroom cultivation is our core focus. Product availability and
            operating details are confirmed directly.
          </SectionIntro>
          <ul className="simple-list">
            <li>Planned mushroom processing and value addition</li>
            <li>Proposed cold storage and ripening infrastructure</li>
            <li>Proposed fruit and vegetable processing</li>
          </ul>
        </div>
      </section>
      <QuoteBand />
    </>
  );
}

export function About() {
  return (
    <>
      <Seo
        title="About"
        path="/about"
        description="Meet Krishna Narmada Agro Solutions and learn about its agricultural goals in Chhota Udepur, Gujarat."
      />
      <PageIntro eyebrow="About us" title="From the Narmada region.">
        Krishna Narmada Agro Solutions Pvt. Ltd. is an agricultural business
        based in {business.place}, with a focus on oyster mushrooms and
        wholesale supply.
      </PageIntro>
      <section className="section">
        <div className="container split-text">
          <SectionIntro
            eyebrow="Our mission"
            title="A closer farm-to-market connection."
          >
            We aim to help agricultural producers find markets for their crops
            and reduce waste after harvest.
          </SectionIntro>
          <div>
            <h3>{business.founder}</h3>
            <p className="muted">Founder and Managing Director</p>
            <p>
              The company’s development goals include working with local
              producers and creating rural livelihood opportunities, including
              skills development for women.
            </p>
            <TextLink to="/contact">Get in touch</TextLink>
          </div>
        </div>
      </section>
      <section className="section plans-section">
        <div className="container split-text">
          <SectionIntro
            eyebrow="Business verticals"
            title="Mushrooms are our starting point."
          />
          <ul className="simple-list">
            <li>
              Core focus: oyster mushroom cultivation and agricultural supply
            </li>
            <li>Planned: mushroom processing and value-added formats</li>
            <li>Proposed: cold storage, ripening and produce processing</li>
          </ul>
        </div>
      </section>
      <QuoteBand />
    </>
  );
}

export function Legal({ type }: { type: "privacy" | "terms" }) {
  const isPrivacy = type === "privacy";
  const title = isPrivacy ? "Privacy notice" : "Terms of use";
  return (
    <>
      <Seo
        title={title}
        path={"/" + type}
        description={title + " draft for client review."}
        noIndex
      />
      <PageIntro eyebrow="Draft pending client review" title={title} />
      <section className="section">
        <div className="container prose">
          {isPrivacy ? (
            <>
              <h2>Information you share</h2>
              <p>
                Configured enquiry forms store your contact and business
                requirements so the company can respond. Account credentials are
                managed by Supabase Auth. Explicit preview mode uses only local
                simulated records.
              </p>
              <h2>Contact channels</h2>
              <p>
                Phone, email and WhatsApp links open external communication
                channels. Contact the company at{" "}
                <a href={"mailto:" + business.email}>{business.email}</a> for
                questions.
              </p>
              <h2>Before launch</h2>
              <p>
                Optional activity measurement is off by default and can be
                enabled or disabled in the footer when available. It uses a
                random browser-tab session identifier, excludes form contents,
                and initially retains raw events for 90 days. The company must
                confirm contact-data retention, access-request procedures and
                this draft before launch.
              </p>
            </>
          ) : (
            <>
              <h2>Product information</h2>
              <p>
                Catalogue content is provided for discussion. Availability,
                packaging, terms and delivery are confirmed directly with the
                company.
              </p>
              <h2>Enquiry references</h2>
              <p>
                An enquiry reference acknowledges receipt. It does not create an
                order or supply agreement. Explicit preview forms are labelled
                and simulate submission only.
              </p>
              <h2>Business contact</h2>
              <p>
                For a real business discussion, use the published contact
                details on the <Link to="/contact">contact page</Link>.
              </p>
            </>
          )}
        </div>
      </section>
    </>
  );
}

export function NotFound() {
  return (
    <>
      <Seo
        title="Page not found"
        path="/404"
        description="This Krishna Narmada Agro page could not be found."
        noIndex
      />
      <PageIntro eyebrow="Page not found" title="We couldn’t find that page.">
        Use the links below to return to the site or browse the product range.
      </PageIntro>
      <div className="container section button-row">
        <Button asChild>
          <Link to="/">Back to homepage</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/products">Explore Products</Link>
        </Button>
      </div>
    </>
  );
}
