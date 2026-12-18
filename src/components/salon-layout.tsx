import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Menu, Scissors, Sparkles, X } from "lucide-react";
import { useCustomer } from "./reservation";

export function SalonHeader({ onBook }: { onBook: () => void }) {
  const [menu, setMenu] = useState(false);
  const { ready, user } = useCustomer();

  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <Link to="/" className="brand" aria-label="BookIt home">
        <Scissors size={25} strokeWidth={1.4} />
        <span>
          BookIt<span className="brand-subtitle">HAIR STUDIO</span>
        </span>
      </Link>

      <nav aria-label="Main navigation" className={menu ? "main-nav is-open" : "main-nav"}>
        <Link
          to="/"
          onClick={() => setMenu(false)}
          activeProps={{ className: "active" }}
          activeOptions={{ exact: true }}
        >
          Home
        </Link>
        <Link to="/services" onClick={() => setMenu(false)} activeProps={{ className: "active" }}>
          Our services
        </Link>
        <Link to="/about" onClick={() => setMenu(false)} activeProps={{ className: "active" }}>
          The studio
        </Link>
        <Link
          to="/account"
          onClick={() => setMenu(false)}
          activeProps={{ className: "active" }}
          className="nav-account-link"
        >
          My appointments
          {user && <span className="nav-user-dot" aria-label="Signed in" />}
        </Link>
      </nav>

      <div className="header-actions">
        {ready && (
          <button type="button" className="button primary-button" onClick={onBook}>
            Book an appointment
            <ArrowUpRight size={17} />
          </button>
        )}
        <button
          type="button"
          className="mobile-toggle"
          aria-label={menu ? "Close navigation" : "Open navigation"}
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

export function SalonFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-identity">
        <Link to="/" className="footer-brand">
          BookIt<span>HAIR STUDIO</span>
        </Link>
        <p className="footer-tagline">A little self-care. A lot of confidence.</p>
      </div>

      <div className="footer-columns">
        <div>
          <span className="footer-col-label">Studio</span>
          <Link to="/services">Services &amp; menu</Link>
          <Link to="/about">The studio</Link>
          <Link to="/account">My appointments</Link>
        </div>
        <div>
          <span className="footer-col-label">Categories</span>
          <Link to="/services" search={{ category: "Cut & Style" }}>
            Cut &amp; Style
          </Link>
          <Link to="/services" search={{ category: "Color" }}>
            Color
          </Link>
          <Link to="/services" search={{ category: "Treatments" }}>
            Treatments
          </Link>
        </div>
        <div className="footer-assurance">
          <span className="footer-col-label">Reservations</span>
          <p>
            <Sparkles size={13} />
            Online booking open 24/7 with instant overlap protection and email confirmation.
          </p>
        </div>
      </div>

      <span className="copyright">
        © {new Date().getFullYear()} BookIt Hair Studio · Crafted for calm, unhurried hair care.
      </span>
    </footer>
  );
}
