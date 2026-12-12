import {
  ArrowUpRight,
  Mail,
  MapPin,
  Menu,
  Phone,
  UserRound,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { business, navigation } from "../../config/site";
import { Button } from "../ui/button";

import { AnalyticsPreferences } from "../../features/analytics/preferences";

function Wordmark() {
  return (
    <Link to="/" className="wordmark">
      <img src="/mark.svg" width="40" height="40" alt="" />
      <span>
        <b>Krishna Narmada</b>
        <small>AGRO SOLUTIONS</small>
      </span>
      <span className="sr-only">Home</span>
    </Link>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const primaryPhone = business.contacts[0];
  return (
    <header className="site-header">
      <div className="utility">
        <div className="container utility-inner">
          <span>
            <MapPin size={13} aria-hidden="true" /> Chhota Udepur, Gujarat
          </span>
          <a href={"tel:" + primaryPhone.tel}>
            <Phone size={13} aria-hidden="true" /> {primaryPhone.phone}
          </a>
        </div>
      </div>
      <div className="container nav-row">
        <Wordmark />
        <button
          type="button"
          className="icon-button menu-toggle"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="main-navigation"
          className={"main-nav" + (open ? " is-open" : "")}
          aria-label="Main navigation"
        >
          {navigation.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
            >
              {label}
            </NavLink>
          ))}
          <div className="mobile-actions">
            <NavLink to="/account" onClick={() => setOpen(false)}>
              Account
            </NavLink>
            <Button asChild>
              <Link to="/wholesale#enquiry" onClick={() => setOpen(false)}>
                Request a Quote <ArrowUpRight size={16} />
              </Link>
            </Button>
          </div>
        </nav>
        <div className="nav-actions">
          <Link to="/account" className="icon-button" aria-label="Account">
            <UserRound size={19} />
          </Link>
          <Button asChild>
            <Link to="/wholesale#enquiry">
              Request a Quote <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Wordmark />
            <p>
              Mushroom cultivation and agricultural supply in Chhota Udepur,
              Gujarat.
            </p>
          </div>
          <nav aria-label="Explore">
            <h2>Explore</h2>
            <Link to="/products">Products</Link>
            <Link to="/wholesale">Wholesale</Link>
            <Link to="/our-farm">Our Farm</Link>
          </nav>
          <nav aria-label="Company">
            <h2>Company</h2>
            <Link to="/about">About Us</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/account">Customer Account</Link>
          </nav>
          <div className="footer-contact">
            <h2>Get in touch</h2>
            <a href={"tel:" + business.contacts[0].tel}>
              <Phone size={15} aria-hidden="true" />
              {business.contacts[0].phone}
            </a>
            <a href={"mailto:" + business.email}>
              <Mail size={15} aria-hidden="true" />
              {business.email}
            </a>
            <a href={business.whatsapp} target="_blank" rel="noreferrer">
              WhatsApp <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        </div>
        <AnalyticsPreferences />
        <div className="footer-bottom">
          <small>
            © {new Date().getFullYear()} {business.name}
          </small>
          <div>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function PublicLayout() {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Header />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
