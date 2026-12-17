import { Link } from 'react-router-dom';
import Seo from './Seo.jsx';
import { breadcrumbSchema, graph } from '../lib/schema.js';

export default function InfoPage({ title, eyebrow, description, path, children, extraSchema }) {
  return (
    <div className="page-shell inner-page info-page">
      <Seo
        title={title}
        description={description}
        path={path}
        jsonLd={graph(
          breadcrumbSchema([{ name: 'Home', path: '/' }, { name: title, path }]),
          extraSchema,
        )}
      />
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span>/</span><strong>{title}</strong>
      </nav>
      <div className="page-intro page-intro-compact">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
      </div>
      <div className="info-body">{children}</div>
    </div>
  );
}
