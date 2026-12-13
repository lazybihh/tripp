import { FiArrowUp, FiArrowUpRight, FiCompass, FiFacebook, FiInstagram, FiMail, FiPhone, FiTwitter } from "react-icons/fi";
import { Link } from "react-router-dom";
import defaults from "../services/sharedDefaults";
import { useSiteSettings } from "../hooks/useSiteSettings";
import "./TravelFooter.css";

const copy = key => defaults["footer.main." + key] || "";
const text = n => copy("text" + n);
const link = n => copy("link" + n);
const socialIcons = [FiInstagram, FiFacebook, FiTwitter];

function FooterLinks({ title, items }) {
  return (
    <nav aria-label={title}>
      <h3>{title}</h3>
      {items.map(([label, path]) => label && path && <Link key={path} to={path}>{label}</Link>)}
    </nav>
  );
}

export default function TravelFooter() {
  const { siteName, email, phone } = useSiteSettings();
  const brand = siteName || text(11);
  const address = email || text(17);
  return (
    <footer className="travel-footer">
      <div className="tf-inner">
        <div className="tf-lead">
          <div>
            <h2>{text(2)} {text(3)}</h2>
            <p>{text(4)}</p>
          </div>
          {text(5) && <Link className="tf-plan" to={link(1)}>{text(5)} <FiArrowUpRight aria-hidden="true" /></Link>}
        </div>
        <div className="tf-columns">
          <section className="tf-contact" aria-label="Contact">
            <Link className="tf-brand" to="/"><FiCompass aria-hidden="true" />{brand}</Link>
            {address && <a href={"mailto:" + address}><FiMail aria-hidden="true" />{address}</a>}
            {phone && <a href={"tel:" + String(phone).replace(/[^\d+]/g, "")}><FiPhone aria-hidden="true" />{phone}</a>}
            <div className="tf-social">
              {socialIcons.map((Icon, i) => link(i + 11) && (
                <a key={i} href={link(i + 11)} target="_blank" rel="noreferrer" aria-label={copy("tip" + (i + 1))}>
                  <Icon aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
          <FooterLinks title="Explore" items={[2, 3, 4, 5].map(n => [text(n + 5), link(n)])} />
          <FooterLinks title="Company" items={[6, 7, 9].map(n => [text(n + 6), link(n)])} />
          <FooterLinks title="Policies" items={["privacy", "terms", "refund"].map(key => [copy(key + "Label"), copy(key + "Link")])} />
        </div>
        <div className="tf-base">
          <span>© {new Date().getFullYear()} {brand}</span>
          {text(18) && <Link to={link(14)}>{text(18)}</Link>}
          <a href="#root" onClick={event => {
            event.preventDefault();
            window.scrollTo(0, 0);
            document.querySelector("header a, main a, main button")?.focus({ preventScroll: true });
          }}>Back to top <FiArrowUp aria-hidden="true" /></a>
        </div>
      </div>
    </footer>
  );
}
