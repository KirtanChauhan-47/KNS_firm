import { Plus } from "lucide-react";
import { useSearchParams } from "react-router";
import {
  ErrorState,
  Eyebrow,
  Loading,
  PageIntro,
  SectionIntro,
  WhatsAppButton,
} from "../../components/common/common";
import { Seo } from "../../components/common/seo";
import {
  SimulationNotice,
  WholesaleForm,
} from "../../features/enquiries/forms";
import { useProducts } from "../../features/products/products";

export function Faq({
  items,
}: {
  items: { question: string; answer: string }[];
}) {
  return (
    <div className="faq">
      {items.map(({ question, answer }) => (
        <details key={question}>
          <summary>
            {question}
            <Plus size={17} aria-hidden="true" />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}

const questions = [
  {
    question: "Do I need an account to enquire?",
    answer:
      "No. You can browse products and open an enquiry without registering.",
  },
  {
    question: "What are the minimum order quantities?",
    answer:
      "Share your expected quantity and order frequency. The company can discuss terms and availability with you directly.",
  },
  {
    question: "Can I ask about more than one product?",
    answer:
      "Yes. Add a separate line for each product, including your preferred unit and order frequency.",
  },
  {
    question: "How can I reach the business now?",
    answer:
      "Use the published phone, email or WhatsApp details to speak with the business.",
  },
];

export default function Wholesale() {
  const [params] = useSearchParams();
  const products = useProducts();
  const selectedProduct = products.data?.find(
    (item) => item.slug === params.get("product"),
  );
  const selected = selectedProduct?.id ?? selectedProduct?.name ?? "";
  return (
    <>
      <Seo
        title="Wholesale enquiries"
        path="/wholesale"
        description="Discuss your mushroom sourcing requirements in Gujarat, including product, quantity and frequency."
      />
      <PageIntro
        eyebrow="Business to business"
        title="Mushrooms for your business."
      >
        Tell us what you need, where you need it and how often. We welcome
        wholesale discussions from restaurants, distributors, retailers and
        processors.
      </PageIntro>
      <section className="section">
        <div className="container enquiry-layout">
          <aside>
            <SectionIntro
              eyebrow="How it works"
              title="Start with your requirements."
            />
            <ol className="process">
              <li>
                <strong>Share the essentials</strong>
                <p>List the products, quantities, frequency and location.</p>
              </li>
              <li>
                <strong>Discuss your needs</strong>
                <p>Talk through formats and intended uses with the business.</p>
              </li>
              <li>
                <strong>Confirm supply terms</strong>
                <p>
                  Agree on availability, packaging, timing and quotation
                  directly.
                </p>
              </li>
            </ol>
            <WhatsAppButton message="Hello, I would like to discuss a wholesale mushroom enquiry." />
          </aside>
          <div id="enquiry" className="form-panel">
            <Eyebrow>Wholesale enquiry</Eyebrow>
            <h2>Request a quote</h2>
            <SimulationNotice />
            {products.isPending ? (
              <Loading />
            ) : products.isError ? (
              <ErrorState
                error={products.error}
                retry={() => void products.refetch()}
              />
            ) : (
              <WholesaleForm
                key={selected}
                selected={selected}
                products={products.data}
              />
            )}
          </div>
        </div>
      </section>
      <section className="section plans-section">
        <div className="container split-text">
          <SectionIntro
            eyebrow="Buyer information"
            title="Frequently asked questions."
          />
          <Faq items={questions} />
        </div>
      </section>
    </>
  );
}
