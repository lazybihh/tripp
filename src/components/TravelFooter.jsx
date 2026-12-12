// TravelFooter: Application module for components/TravelFooter.jsx.
import {
  FiArrowUpRight,
  FiInstagram,
  FiFacebook,
  FiTwitter,
  FiCompass,
  FiMail,
  FiPhone,
} from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";

import "./TravelFooter.css";
import sharedDefaults from "../services/sharedDefaults";
import { useSiteSettings } from "../hooks/useSiteSettings";

const TravelFooter = () => {
  const t = (key) => sharedDefaults[key] ?? "";
  const { email, phone } = useSiteSettings();
  const contactEmail = email || t("footer.main.text17");
  const phoneHref = `tel:${String(phone || "").replace(/[^\d+]/g, "")}`;
  const navigate = useNavigate();
  return (
    <footer className="travel-footer">

      {/* background decoration */}
      <div className="footer-circle footer-circle-one"></div>
      <div className="footer-circle footer-circle-two"></div>

      <div className="footer-container">

        {/* =====================================================
            TOP CTA
        ===================================================== */}

        <div className="footer-top">

          <div className="footer-heading">

            <div className="footer-mini-title">
              <FiCompass />
              <span>{t("footer.main.text1")}</span>
            </div>

            <h2>
              {t("footer.main.text2")}
              <span>{t("footer.main.text3")}</span>
            </h2>

          </div>


          <div className="footer-cta">

            <p>
              {t("footer.main.text4")}
            </p>

            {t("footer.main.text5") && (<Link
              to={t("footer.main.link1")}
              className="footer-cta-btn"
            >
              <span>{t("footer.main.text5")}</span>

              <i>
                <FiArrowUpRight />
              </i>
            </Link>)}

          </div>

        </div>


        {/* =====================================================
            LINKS
        ===================================================== */}

        <div className="footer-links-area">


          {/* EXPLORE */}

          <div className="footer-links">

            <h4>{t("footer.main.text6")}</h4>

            {t("footer.main.text7") && (<Link to={t("footer.main.link2")}>
              {t("footer.main.text7")}
            </Link>)}

            {t("footer.main.text8") && (<Link to={t("footer.main.link3")}>
              {t("footer.main.text8")}
            </Link>)}

            {t("footer.main.text9") && (<Link to={t("footer.main.link4")}>
              {t("footer.main.text9")}
            </Link>)}

            {t("footer.main.text10") && (<Link to={t("footer.main.link5")}>
              {t("footer.main.text10")}
            </Link>)}

          </div>


          {/* COMPANY */}

          <div className="footer-links">

            <h4>{t("footer.main.text11")}</h4>

            {t("footer.main.text12") && (<Link to={t("footer.main.link6")}>
              {t("footer.main.text12")}
            </Link>)}

            {t("footer.main.text13") && (<Link to={t("footer.main.link7")}>
              {t("footer.main.text13")}
            </Link>)}
            {t("footer.main.text14") && (<Link to={t("footer.main.link8")}>
              {t("footer.main.text14")}
            </Link>)}
            {t("footer.main.text15") && (<Link to={t("footer.main.link9")}>
              {t("footer.main.text15")}
            </Link>)}

          </div>


          {/* LEGAL */}

          <div className="footer-links">

            <h4>{t("footer.main.legalHeading") || "LEGAL"}</h4>

            <Link to={t("footer.main.privacyLink") || "/privacy-policy"}>
              {t("footer.main.privacyLabel") || "Privacy Policy"}
            </Link>

            <Link to={t("footer.main.termsLink") || "/terms-and-conditions"}>
              {t("footer.main.termsLabel") || "Terms & Conditions"}
            </Link>

            <Link to={t("footer.main.refundLink") || "/refund-policy"}>
              {t("footer.main.refundLabel") || "Refund Policy"}
            </Link>

          </div>


          {/* CONNECT */}

          <div className="footer-connect">

            <h4>{t("footer.main.text16")}</h4>

            {contactEmail && (<a
              href={`mailto:${contactEmail}`}
              className="footer-email"
            >
              <FiMail />
              {contactEmail}
            </a>)}

            {phone && (<a
              href={phoneHref}
              className="footer-email"
            >
              <FiPhone />
              {phone}
            </a>)}


            <div className="footer-social">

              <a
                href={t("footer.main.link11")}
                target="_blank"
                rel="noreferrer"
                aria-label={t("footer.main.tip1")}
              >
                <FiInstagram />
              </a>

              <a
                href={t("footer.main.link12")}
                target="_blank"
                rel="noreferrer"
                aria-label={t("footer.main.tip2")}
              >
                <FiFacebook />
              </a>

              <a
                href={t("footer.main.link13")}
                target="_blank"
                rel="noreferrer"
                aria-label={t("footer.main.tip3")}
              >
                <FiTwitter />
              </a>

            </div>

          </div>


          
        </div>


        {/* =====================================================
            BOTTOM
        ===================================================== */}
        {t("footer.main.text18") && (<button
  className="admin-login-footer-btn"
  onClick={() => navigate(t("footer.main.link14"))}
>
  {t("footer.main.text18")}
</button>)}
        <div className="footer-bottom">

          <span>
            {t("footer.main.text19")}
          </span>

          <div className="footer-bottom-center">

            <span className="footer-live-dot"></span>

            {t("footer.main.text20")}

          </div>

          <span>
            {t("footer.main.text21")}
          </span>

        </div>

      </div>

    </footer>
  );
};

export default TravelFooter;