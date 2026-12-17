import { Link } from 'react-router-dom';
import FaqList from '../components/FaqList.jsx';
import InfoPage from '../components/InfoPage.jsx';
import { STORE_FAQS } from '../content/faqs.js';
import { faqSchema } from '../lib/schema.js';
import { INSTAGRAM_URL } from '../lib/site.js';

export function AboutPage() {
  return (
    <InfoPage
      title="About Us"
      eyebrow="हमारी बात"
      path="/about"
      description="Chote Miyan Bade Miya (छोटे मियां बड़े मियां) ek online dukaan hai: saaf daam, sach stock, Cash on Delivery. Jaaniye humare baare me."
    >
      <p>
        <strong>छोटे मियां बड़े मियां</strong>. Naam sunke hi picture yaad aa jaati hai, aur humein wahi mazaa
        chahiye tha: kuch halka, kuch apna. Dukaan ka matlab bhi yahi hai. Chhoti cheez ho ya badi, uska
        poora haq hai ki uski photo asli ho, daam saaf ho aur stock sach.
      </p>
      <h2>Hum kaise kaam karte hain</h2>
      <ul>
        <li>Har product pe MRP, selling price aur bachat teeno dikhte hain.</li>
        <li>Stock jaisa hai waisa hi dikhta hai. Khatam hua to khatam likha hota hai.</li>
        <li>Payment Cash on Delivery hai. Cheez haath me aaye tab paisa do.</li>
      </ul>
      <h2>Ghoomna shuru karo</h2>
      <p>
        <Link to="/categories">Categories</Link> se shuru karo, ya <Link to="/products">saara catalog</Link>{' '}
        dekh lo. Kuch samajh na aaye to <Link to="/faq">sawaal-jawaab</Link> padh lo, ya{' '}
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a> pe DM kar do.
      </p>
    </InfoPage>
  );
}

export function FaqPage() {
  return (
    <InfoPage
      title="Sawaal-Jawaab"
      eyebrow="सवाल?"
      path="/faq"
      description="Chote Miyan Bade Miya ke common sawaal: kya milta hai, daam, stock, order kaise karein aur contact kaise karein."
      extraSchema={faqSchema(STORE_FAQS)}
    >
      <FaqList faqs={STORE_FAQS} />
    </InfoPage>
  );
}

export function ContactPage() {
  return (
    <InfoPage
      title="Contact Us"
      eyebrow="नमस्ते"
      path="/contact"
      description="Get in touch with Chote Miyan Bade Miya. The quickest way to reach us is a direct message on Instagram at @chotemiya.bademiya."
    >
      <p>
        Sabse tez tareeka Instagram DM hai. Product ke baare me, stock ke baare me, ya kuch bhi, poochh lo.
      </p>
      <p>
        <a className="button button-dark" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
          DM karo @chotemiya.bademiya
        </a>
      </p>
      <p>Likhne se pehle <Link to="/faq">sawaal-jawaab</Link> ek baar dekh lo, shayad jawaab wahin mil jaye.</p>
    </InfoPage>
  );
}

export function PrivacyPage() {
  return (
    <InfoPage
      title="Privacy Policy"
      eyebrow="LEGAL"
      path="/privacy-policy"
      description="How Chote Miyan Bade Miya handles personal information such as your phone number and account details."
    >
      <p><em>Summary policy. Last updated: December 2026.</em></p>
      <h2>Information we collect</h2>
      <p>When you create an account or sign in we collect the details you provide, such as your name and phone number (used to send one-time passwords). We may also record basic technical data needed to keep the site secure and working.</p>
      <h2>How we use it</h2>
      <p>We use your information to create and secure your account, verify your identity and operate the store. We do not sell your personal information.</p>
      <h2>Service providers</h2>
      <p>We rely on third-party services to host the site, store images and deliver one-time passwords. They process data only to provide those services.</p>
      <h2>Your choices</h2>
      <p>You can contact us through <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a> to ask about, correct or delete your account information.</p>
    </InfoPage>
  );
}

export function TermsPage() {
  return (
    <InfoPage
      title="Terms & Conditions"
      eyebrow="LEGAL"
      path="/terms-and-conditions"
      description="The terms that apply when you browse and use the Chote Miyan Bade Miya website."
    >
      <p><em>Summary terms. Last updated: December 2026.</em></p>
      <h2>Using the site</h2>
      <p>By using this website you agree to use it lawfully and not to interfere with its operation or attempt to access areas you are not authorised to use.</p>
      <h2>Products and pricing</h2>
      <p>We work to keep product details, prices (in INR) and availability accurate, but errors can occur. We may correct information or update prices and stock at any time.</p>
      <h2>Accounts</h2>
      <p>You are responsible for activity on your account and for keeping your sign-in details secure.</p>
      <h2>Changes</h2>
      <p>We may update these terms as the store evolves. Continued use of the site means you accept the updated terms.</p>
    </InfoPage>
  );
}
