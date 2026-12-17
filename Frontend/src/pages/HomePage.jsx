import { ArrowDownRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import CategoryTile from '../components/CategoryTile.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/Feedback.jsx';
import ProductGrid from '../components/ProductGrid.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { useCatalog } from '../hooks/use-catalog.js';
import { queryString } from '../lib/api.js';
import HomeContent from '../components/HomeContent.jsx';
import Seo from '../components/Seo.jsx';
import { STORE_FAQS } from '../content/faqs.js';
import { faqSchema, graph } from '../lib/schema.js';

const categoryPath = `/categories${queryString({ limit: 100 })}`;
const featuredPath = `/products${queryString({ featured: true, limit: 4, sort: 'newest' })}`;
const latestPath = `/products${queryString({ limit: 4, sort: 'newest' })}`;

const TICKER = [
  'दो मियां, ढेर सारी खुशियां',
  'Cash on Delivery',
  'Roz ki cheezein, thodi extra khushi',
  'Daam saaf, stock sach',
  'छोटे मियां बड़े मियां',
];

function Ticker() {
  const row = TICKER.flatMap((text) => [text, '✳']);
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        {[0, 1].map((n) => (
          <span key={n}>{row.map((t, i) => <i key={i} className={t === '✳' ? 'ticker-star' : ''}>{t}</i>)}</span>
        ))}
      </div>
    </div>
  );
}

function ProductSection({ title, eyebrow, to, result, error, loading }) {
  return (
    <section className="page-shell home-section">
      <SectionHeading eyebrow={eyebrow} title={title} action="Sab dekho" to={to} />
      {loading ? (
        <LoadingState label={`Loading ${title.toLowerCase()}`} />
      ) : error ? (
        <ErrorState error={error} />
      ) : (
        <ProductGrid products={result?.products || []} />
      )}
    </section>
  );
}

export default function HomePage() {
  const categories = useCatalog(categoryPath);
  const featured = useCatalog(featuredPath);
  const latest = useCatalog(latestPath);
  const featuredIds = new Set((featured.data?.products || []).map((p) => p._id || p.slug));
  const latestFresh = latest.data
    ? { ...latest.data, products: (latest.data.products || []).filter((p) => !featuredIds.has(p._id || p.slug)) }
    : latest.data;
  const showLatest = latest.loading || latest.error || (latestFresh?.products?.length ?? 0) > 0;

  return (
    <>
      <Seo
        title="Chote Miyan Bade Miya | छोटे मियां बड़े मियां – The Good Finds Store"
        description="Shop everyday finds at Chote Miyan Bade Miya (छोटे मियां बड़े मियां): curated multi-category collections, clear INR pricing with real discounts and live stock status."
        path="/"
        jsonLd={graph(faqSchema(STORE_FAQS.slice(0, 4)))}
      />
      <section className="brand-hero">
        <div className="brand-hero-grain" aria-hidden="true" />
        <span className="brand-hero-orbit brand-hero-orbit-one" aria-hidden="true" />
        <span className="brand-hero-orbit brand-hero-orbit-two" aria-hidden="true" />
        <div className="page-shell hero-content">
          <motion.div
            className="hero-copy"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="hero-kicker"><Sparkles size={14} /> छोटे मियां बड़े मियां <i>·</i> THE GOOD FINDS STORE</span>
            <h1>Everyday finds.<br /><span>A little extra magic.</span></h1>
            <p>Roz ki kaam ki cheezein, thodi extra khushi ke saath. Aao, ghoom ke dekho.</p>
            <div className="hero-actions">
              <Link className="button button-copper" to="/products">
                Shop the collection <ArrowUpRight size={17} />
              </Link>
              <Link className="hero-text-link" to="/categories">
                Browse categories <ArrowDownRight size={16} />
              </Link>
            </div>
            <div className="hero-trust-note"><span /> A little something for everyone</div>
          </motion.div>
          <div className="hero-logo-stage">
            <div className="hero-logo-frame">
              <img
                src="/brand-logo.png"
                alt="छोटे मियां बड़े मियां — Chote Miyan Bade Miya"
                width="663"
                height="875"
                fetchPriority="high"
              />
            </div>
            <span className="hero-logo-caption">दो मियां, ढेर सारी खुशियां <i>·</i> Two Miyan, endless finds</span>
            <span className="hero-logo-star hero-logo-star-one" aria-hidden="true">✳</span>
            <span className="hero-logo-star hero-logo-star-two" aria-hidden="true">✦</span>
          </div>
          <div className="hero-index"><span>01</span> <i>/</i> DISCOVER</div>
        </div>
        <div className="hero-bottom-line"><span /></div>
      </section>

      <Ticker />

      <section className="page-shell home-section category-section">
        <SectionHeading eyebrow="अपना कोना" title="Category se dhoondo" action="Saari categories" to="/categories" />
        {categories.loading ? (
          <LoadingState label="Finding categories" />
        ) : categories.error ? (
          <ErrorState error={categories.error} />
        ) : categories.data?.categories?.length ? (
          <div className="category-grid">
            {categories.data.categories.slice(0, 8).map((category, index) => (
              <CategoryTile key={category._id || category.slug} category={category} index={index} />
            ))}
          </div>
        ) : (
          <EmptyState title="Categories aa rahi hain" description="Thodi der baad wapas aana." />
        )}
      </section>

      <ProductSection
        eyebrow="हमारी पसंद"
        title="Humari pasand"
        to="/products?featured=true"
        result={featured.data}
        error={featured.error}
        loading={featured.loading}
      />

      {showLatest && (
        <ProductSection
          eyebrow="नया माल"
          title="Abhi abhi aaya"
          to="/products?sort=newest"
          result={latestFresh}
          error={latest.error}
          loading={latest.loading}
        />
      )}

      <HomeContent />

      <section className="closing-note page-shell">
        <span className="eyebrow">CHOTE MIYAN BADE MIYA</span>
        <p>Kuch chhota mil jaye, to din ban jaata hai.</p>
        <Link to="/products">Dekh ke aao <ArrowUpRight size={16} /></Link>
      </section>
    </>
  );
}
