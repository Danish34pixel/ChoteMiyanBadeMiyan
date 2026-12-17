export default function FaqList({ faqs }) {
  return (
    <div className="faq-list">
      {faqs.map(({ q, a }) => (
        <details key={q} className="faq-item">
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
