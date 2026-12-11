import { ArrowRight, MessageCircle } from "lucide-react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { whatsappLink } from "../../config/site";
import { errorMessage } from "../../lib/query";
import { Button } from "../ui/button";

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="eyebrow">
      <span aria-hidden="true" />
      {children}
    </p>
  );
}
export function SectionIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="section-intro">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2>{title}</h2>
      {children && <p className="lead">{children}</p>}
    </div>
  );
}
export function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <section className="page-intro">
      <div className="container">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1>{title}</h1>
        {children && <p className="lead">{children}</p>}
      </div>
    </section>
  );
}
export function TextLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link className="text-link" to={to}>
      {children}
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}
export function QuoteButton({
  to = "/wholesale#enquiry",
  light = false,
}: {
  to?: string;
  light?: boolean;
}) {
  return (
    <Button asChild variant={light ? "light" : "primary"}>
      <Link to={to}>
        Request Wholesale Quote <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </Button>
  );
}
export function WhatsAppButton({
  message = "Hello, I would like to enquire about your products.",
}: {
  message?: string;
}) {
  return (
    <Button asChild variant="outline">
      <a href={whatsappLink(message)} target="_blank" rel="noreferrer">
        <MessageCircle size={17} aria-hidden="true" /> Chat on WhatsApp
      </a>
    </Button>
  );
}
export function Reveal({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <m.div
      className={className}
      initial={false}
      whileInView={reduced ? undefined : { y: [8, 0] }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45 }}
    >
      {children}
    </m.div>
  );
}
export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="loading-box" role="status">
      <span className="skeleton" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}
export function ErrorState({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  return (
    <div className="notice error" role="alert">
      <p>{errorMessage(error)}</p>
      {retry && (
        <Button variant="outline" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  );
}
export function QuoteBand() {
  return (
    <section className="quote-band">
      <div className="container quote-band-inner">
        <div>
          <Eyebrow>Wholesale enquiries</Eyebrow>
          <h2>Let’s talk about your supply needs.</h2>
          <p>
            Tell us what you’re looking for, in what quantity and how often.
          </p>
        </div>
        <QuoteButton light />
      </div>
    </section>
  );
}
