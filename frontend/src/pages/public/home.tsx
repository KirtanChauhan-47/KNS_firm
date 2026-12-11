import {
  ArrowDown,
  ArrowRight,
  Building2,
  ChefHat,
  Leaf,
  MapPin,
  PackageCheck,
  Sprout,
  Store,
  Truck,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { Link } from "react-router";
import {
  Eyebrow,
  ErrorState,
  Loading,
  QuoteBand,
  QuoteButton,
  Reveal,
  SectionIntro,
  TextLink,
} from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import { Button } from "../../components/ui/button";
import { ProductCard, useProducts } from "../../features/products/products";

const buyers = [
  {
    name: "Restaurants & Hotels",
    text: "Source for menus and recurring kitchen needs.",
    Icon: ChefHat,
  },
  {
    name: "Distributors & Wholesalers",
    text: "Discuss quantities and supply frequency.",
    Icon: Truck,
  },
  {
    name: "Retail & Supermarkets",
    text: "Explore formats for your produce shelves.",
    Icon: Store,
  },
  {
    name: "Processors & Institutions",
    text: "Share your ingredient and purchasing needs.",
    Icon: Building2,
  },
];

export default function Home() {
  const products = useProducts();
  const reduced = useReducedMotion();
  return (
    <>
      <Seo
        title="Mushrooms & Wholesale"
        path="/"
        description="Explore mushroom formats and start a wholesale conversation with Krishna Narmada Agro in Chhota Udepur, Gujarat."
      />
      <section className="home-hero">
        <div className="hero-copy">
          <m.div
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.55 }}
          >
            <Eyebrow>From the Narmada region</Eyebrow>
            <h1>
              Rooted in Gujarat.
              <br />
              <em>Grown with care.</em>
            </h1>
            <p>
              We focus on oyster mushroom cultivation and agricultural supply
              for wholesale buyers, food businesses and retailers.
            </p>
            <div className="hero-actions">
              <QuoteButton light />
              <Button asChild variant="dark-outline">
                <Link to="/products">
                  Explore Products <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </m.div>
          <a className="hero-location" href="#mushroom-range">
            <span>
              <ArrowDown size={15} aria-hidden="true" />
            </span>{" "}
            Explore our range
          </a>
        </div>
        <figure className="hero-image">
          <picture>
            <source
              media="(max-width: 760px)"
              srcSet="/images/hero-mobile.webp"
            />
            <img
              src="/images/hero.webp"
              width="1400"
              height="933"
              alt="A cluster of fresh, cream-coloured oyster mushrooms"
              fetchPriority="high"
            />
          </picture>
          <figcaption>
            <span aria-hidden="true" /> Oyster mushrooms{" "}
            <small>Illustrative photography</small>
          </figcaption>
        </figure>
      </section>
      <div className="origin-strip">
        <div className="container origin-inner">
          <span>
            <MapPin aria-hidden="true" /> Based in Chhota Udepur
          </span>
          <span>
            <Sprout aria-hidden="true" /> Mushroom cultivation
          </span>
          <span>
            <PackageCheck aria-hidden="true" /> Wholesale enquiries
          </span>
        </div>
      </div>
      <section className="section product-section" id="mushroom-range">
        <div className="container">
          <Reveal className="section-heading">
            <SectionIntro
              eyebrow="The mushroom range"
              title="Meet our mushrooms."
            >
              Explore fresh oyster mushrooms and the formats we’re developing.
            </SectionIntro>
            <TextLink to="/products">View all products</TextLink>
          </Reveal>
          {products.isPending ? (
            <Loading label="Loading products…" />
          ) : products.isError ? (
            <ErrorState
              error={products.error}
              retry={() => void products.refetch()}
            />
          ) : (
            <div className="product-grid">
              {products.data.slice(0, 3).map((item) => (
                <ProductCard key={item.slug} item={item} />
              ))}
            </div>
          )}
          <p className="image-note">Illustrative product photography</p>
        </div>
      </section>
      <section className="section farm-section">
        <div className="container farm-grid">
          <figure className="feature-image">
            <img
              src="/images/farm.webp"
              alt="Illustrative oyster mushroom growing room with racks of grow bags"
              width="1100"
              height="733"
              loading="lazy"
            />
            <figcaption>Illustration of a mushroom growing room</figcaption>
          </figure>
          <Reveal>
            <SectionIntro
              eyebrow="Our farm story"
              title="From cultivation to wholesale."
            >
              Krishna Narmada Agro Solutions is based in Chhota Udepur, Gujarat.
              Our focus is oyster mushrooms and a closer connection between
              growing, handling and the people who buy.
            </SectionIntro>
            <div className="story-approach">
              <Leaf size={22} aria-hidden="true" />
              <p>
                We discuss product format, handling, packaging and supply timing
                with buyers before confirming an order.
              </p>
            </div>
            <TextLink to="/our-farm">Learn about our farm</TextLink>
          </Reveal>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <Reveal>
            <SectionIntro
              eyebrow="Who we work with"
              title="For food businesses of all kinds."
            />
          </Reveal>
          <div className="buyer-grid">
            {buyers.map(({ name, text, Icon }) => (
              <article key={name}>
                <Icon size={24} aria-hidden="true" />
                <h3>{name}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section plans-section">
        <div className="container split-text">
          <SectionIntro
            eyebrow="Planned expansion"
            title="Beyond the growing room."
          >
            We are exploring infrastructure that can help growers preserve more
            of their harvest and develop new markets for local produce.
          </SectionIntro>
          <ul className="simple-list">
            <li>Mushroom processing and value-added products</li>
            <li>Cold storage and ripening infrastructure</li>
            <li>Fruit and vegetable processing</li>
          </ul>
        </div>
      </section>
      <QuoteBand />
    </>
  );
}
