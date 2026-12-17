import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/Feedback.jsx';
import { useCatalog } from '../hooks/use-catalog.js';
import ProductListingPage from './ProductListingPage.jsx';
import { localImageUrl } from '../admin/admin-utils.js';
import Seo from '../components/Seo.jsx';
import { breadcrumbSchema, graph } from '../lib/schema.js';
import { absoluteUrl, truncate } from '../lib/site.js';

export default function CategoryDetailsPage() {
  const { slug } = useParams();
  const { data, loading, error } = useCatalog(`/categories/${encodeURIComponent(slug)}`);

  if (loading) return <div className="page-shell inner-page"><LoadingState label="Loading collection" /></div>;
  if (error) return <div className="page-shell inner-page"><Seo title="Category unavailable" description="This category could not be loaded." noindex /><ErrorState error={error} /></div>;

  const category = data?.category;
  const catPath = `/categories/${encodeURIComponent(slug)}`;

  return (
    <>
      <Seo
        title={`${category?.name} – Shop Online`}
        description={truncate(category?.description) || `Shop the ${category?.name} collection at Chote Miyan Bade Miya: curated products with clear INR pricing and live stock status.`}
        path={catPath}
        image={category?.image ? localImageUrl(category.image) : undefined}
        jsonLd={graph(
          { '@type': 'CollectionPage', name: category?.name, url: absoluteUrl(catPath) },
          breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Categories', path: '/categories' }, { name: category?.name || slug, path: catPath }]),
        )}
      />
      <div className="page-shell category-detail-intro">
        <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/categories"><ArrowLeft size={14} /> All categories</Link><span>/</span><strong>{category?.name}</strong></nav>
        <div className="category-detail-heading">
          <div className="page-intro page-intro-compact">
            <span className="eyebrow">EXPLORE THE COLLECTION</span>
            <h1>{category?.name}</h1>
            {category?.description && <p>{category.description}</p>}
          </div>
          {category?.image && (
            <img
              className="category-detail-image"
              src={localImageUrl(category.image)}
              alt={category.name}
            />
          )}
        </div>
      </div>
      <ProductListingPage categorySlug={slug} categoryName={category?.name} />
    </>
  );
}
