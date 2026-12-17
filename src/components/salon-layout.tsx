import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Menu, Scissors, X } from 'lucide-react';
import { useCustomer } from './reservation';
export function SalonHeader({ onBook }: { onBook: () => void }) {
  const [menu, setMenu] = useState(false); const { ready } = useCustomer();
  return <header className="site-header"><Link to="/" className="brand" aria-label="BookIt home"><Scissors size={25} strokeWidth={1.4}/><span>BookIt<span className="brand-subtitle">HAIR STUDIO</span></span></Link><nav aria-label="Main navigation" className={menu ? 'main-nav is-open' : 'main-nav'}><Link to="/" onClick={() => setMenu(false)} activeProps={{ className: 'active' }}>Home</Link><Link to="/services" onClick={() => setMenu(false)}>Our services</Link><Link to="/about" onClick={() => setMenu(false)}>The studio</Link><Link to="/account" onClick={() => setMenu(false)}>My appointments</Link></nav><div className="header-actions">{ready && <button className="button primary-button" onClick={onBook}>Book an appointment<ArrowUpRight size={17}/></button>}<button className="mobile-toggle" aria-label={menu ? 'Close navigation' : 'Open navigation'} onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button></div></header>;
}
export function SalonFooter() { return <footer className="site-footer"><Link to="/" className="footer-brand">BookIt<span>HAIR STUDIO</span></Link><p>A little self-care. A lot of confidence.</p><div><Link to="/services">Services</Link><Link to="/about">The studio</Link><Link to="/account">My appointments</Link></div><span className="copyright">© {new Date().getFullYear()} BookIt Hair Studio</span></footer>; }
