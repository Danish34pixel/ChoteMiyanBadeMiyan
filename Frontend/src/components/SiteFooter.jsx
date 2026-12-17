import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-shell footer-grid">
        <div className="footer-brand-block">
          <Brand footer />
          <p>दो मियां, ढेर सारी खुशियां.</p>
        </div>
        <div className="footer-links">
          <h2>Explore</h2>
          <Link to="/categories">Categories</Link>
          <Link to="/products">All products</Link>
          <Link to="/search?q=">Search</Link>
        </div>
        <div className="footer-links">
          <h2>Information</h2>
          <Link to="/about">About us</Link>
          <Link to="/faq">FAQ</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy-policy">Privacy policy</Link>
          <Link to="/terms-and-conditions">Terms &amp; conditions</Link>
        </div>
        <div className="footer-note">
          <span className="eyebrow">A NOTE FROM US</span>
          <p>Chhoti cheez, badi khushi.</p>
          <ArrowUpRight size={19} aria-hidden="true" />
        </div>
      </div>
      <div className="page-shell footer-social-row">
        <span>FIND US ON</span>
        <a
          href="https://www.instagram.com/chotemiya.bademiya/"
          target="_blank"
          rel="noreferrer"
          aria-label="Chote Miyan Bade Miya on Instagram"
        >
          @chotemiya.bademiya <ArrowUpRight size={14} />
        </a>
      </div>
      <div className="page-shell footer-bottom">
        <span>© {new Date().getFullYear()} Chote Miyan Bade Miya</span>
        <span>Dil se banaya hua</span>
      </div>
    </footer>
  );
}
