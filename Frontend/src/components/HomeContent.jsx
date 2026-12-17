import { Link } from 'react-router-dom';
import FaqList from './FaqList.jsx';
import { STORE_FAQS } from '../content/faqs.js';

const PROMISES = [
  ['01', 'Daam saaf', 'MRP, selling price aur bachat, teeno ek nazar me dikhte hain. Koi chhupa hua kharcha nahi.'],
  ['02', 'Stock sach', 'Jitna page pe likha hai, utna hi hai. Khatam ho gaya to seedha bol dete hain.'],
  ['03', 'Cash on Delivery', 'Cheez haath me aaye tab paisa do. Pehle se paisa phasane ki zaroorat nahi.'],
];

export default function HomeContent() {
  return (
    <>
      <section className="page-shell story" aria-labelledby="story-title">
        <div className="story-word" aria-hidden="true">
          <span>दो</span>
          <span>मियां</span>
        </div>
        <div className="story-copy">
          <span className="story-kicker">हमारी बात</span>
          <h2 id="story-title">Naam thoda filmy hai.<br />Dukaan seedhi hai.</h2>
          <p>
            Chhoti cheez ho ya badi, hum ek hi baat maante hain: photo asli ho, daam saaf ho aur stock sach.
            Baaki sab baad me.
          </p>
          <p>
            Pehle <Link to="/categories">categories</Link> ghoom lo, ya seedha{' '}
            <Link to="/products">saara maal</Link> dekh lo. Humari <Link to="/about">kahani</Link> bhi padh sakte ho.
          </p>
        </div>
        <ol className="promise-list">
          {PROMISES.map(([n, title, text]) => (
            <li key={n}>
              <span className="promise-num">{n}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="page-shell home-section faq-section" aria-labelledby="home-faq-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">सवाल?</span>
            <h2 id="home-faq-title">Jawaab ye rahe</h2>
          </div>
          <Link className="section-link" to="/faq">Saare sawaal</Link>
        </div>
        <FaqList faqs={STORE_FAQS.slice(0, 4)} />
      </section>
    </>
  );
}
