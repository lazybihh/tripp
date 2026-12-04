// AboutUs: Application module for pages/AboutUs.jsx.

import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiCompass,
  FiHeart,
  FiMapPin,
  FiUsers,
} from "react-icons/fi";

import "./About.css";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/aboutService";

const AboutUs = () => {
  const { t, on } = useContent(pageContentService);
  return (
    <main className="about-page">

      {/* ================= HERO ================= */}
      {on("about.page.sec1") && (<section className="about-hero">
        <div className="about-hero-content">
          <span className="about-eyebrow">
            <FiCompass />
            {t("about.page.text1")}
          </span>

          <h1>
            {t("about.page.text2")}
            <br />
            <em>{t("about.page.text3")}</em>
            <br />
            {t("about.page.text4")}
          </h1>

          <p>
            {t("about.page.text5")}
          </p>

          <div className="about-hero-actions">
            {t("about.page.text6") && (<Link to={t("about.page.link1")} className="about-primary-btn">
              {t("about.page.text6")}
              <FiArrowUpRight />
            </Link>)}

            {t("about.page.text7") && (<Link to={t("about.page.link2")} className="about-secondary-btn">
              {t("about.page.text7")}
            </Link>)}
          </div>
        </div>

        <div className="about-hero-image">
          <img
            src={t("about.page.img1")}
            alt={t("about.page.alt1")}
          />

          <div className="about-image-card">
            <span>01</span>
            <div>
              <strong>{t("about.page.text8")}</strong>
              <small>{t("about.page.text9")}</small>
            </div>
          </div>
        </div>
      </section>)}

      {/* ================= STORY ================= */}
      {on("about.page.sec2") && (<section className="about-story">
        <div className="about-section-label">
          <span>{t("about.page.text10")}</span>
          <div />
        </div>

        <div className="about-story-grid">
          <div className="about-story-title">
            <h2>
              {t("about.page.text11")}
              <br />
              {t("about.page.text12")}
              <br />
              <em>{t("about.page.text13")}</em>
            </h2>
          </div>

          <div className="about-story-text">
            <p>
              {t("about.page.text14")}
            </p>

            <p>
              {t("about.page.text15")}
            </p>

            <p>
              {t("about.page.text16")}
            </p>
          </div>
        </div>
      </section>)}

      {/* ================= STATS ================= */}
      {on("about.page.sec3") && (<section className="about-stats">
        <div className="about-stat">
          <strong>50+</strong>
          <span>{t("about.page.text17")}</span>
        </div>

        <div className="about-stat">
          <strong>{t("about.page.text18")}</strong>
          <span>{t("about.page.text19")}</span>
        </div>

        <div className="about-stat">
          <strong>100+</strong>
          <span>{t("about.page.text20")}</span>
        </div>

        <div className="about-stat">
          <strong>4.9</strong>
          <span>{t("about.page.text21")}</span>
        </div>
      </section>)}

      {/* ================= VALUES ================= */}
      {on("about.page.sec4") && (<section className="about-values">
        <div className="about-values-heading">
          <span>{t("about.page.text22")}</span>

          <h2>
            {t("about.page.text23")}
            <br />
            <em>{t("about.page.text24")}</em>
          </h2>

          <p>
            {t("about.page.text25")}
          </p>
        </div>

        <div className="about-values-grid">

          <div className="about-value-card">
            <div className="value-icon">
              <FiHeart />
            </div>

            <span>01</span>

            <h3>{t("about.page.text26")}</h3>

            <p>
              {t("about.page.text27")}
            </p>
          </div>

          <div className="about-value-card">
            <div className="value-icon">
              <FiCompass />
            </div>

            <span>02</span>

            <h3>{t("about.page.text28")}</h3>

            <p>
              {t("about.page.text29")}
            </p>
          </div>

          <div className="about-value-card">
            <div className="value-icon">
              <FiUsers />
            </div>

            <span>03</span>

            <h3>{t("about.page.text30")}</h3>

            <p>
              {t("about.page.text31")}
            </p>
          </div>

        </div>
      </section>)}

      {/* ================= IMAGE BREAK ================= */}
      {on("about.page.sec5") && (<section className="about-banner">
        <img
          src={t("about.page.img2")}
          alt={t("about.page.alt2")}
        />

        <div className="about-banner-overlay">
          <span>
            <FiMapPin />
            {t("about.page.text32")}
          </span>

          <h2>
            {t("about.page.text33")}
            <br />
            <em>{t("about.page.text34")}</em>
          </h2>
        </div>
      </section>)}

      {/* ================= TEAM ================= */}
      {on("about.page.sec6") && (<section className="about-team">
        <div className="about-team-heading">
          <div>
            <span>{t("about.page.text35")}</span>

            <h2>
              {t("about.page.text36")}
              <br />
              <em>{t("about.page.text37")}</em>
            </h2>
          </div>

          <p>
            {t("about.page.text38")}
          </p>
        </div>

        <div className="about-team-image">
          <img
            src={t("about.page.img3")}
            alt={t("about.page.alt3")}
          />
        </div>
      </section>)}

      {/* ================= CTA ================= */}
      {on("about.page.sec7") && (<section className="about-cta">
        <div className="about-cta-content">
          <span>{t("about.page.text39")}</span>

          <h2>
            {t("about.page.text40")}
            <br />
            <em>{t("about.page.text41")}</em>
          </h2>

          <p>
            {t("about.page.text42")}
          </p>

          {t("about.page.text43") && (<Link to={t("about.page.link3")} className="about-cta-btn">
            {t("about.page.text43")}
            <FiArrowUpRight />
          </Link>)}
        </div>
      </section>)}

    </main>
  );
};

export default AboutUs;
