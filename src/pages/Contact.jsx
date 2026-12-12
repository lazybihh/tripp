// Contact: Application module for pages/Contact.jsx.

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiAlertCircle,
  FiArrowUpRight,
  FiCheck,
  FiClock,
  FiCompass,
  FiMail,
  FiMap,
  FiMapPin,
  FiMessageCircle,
  FiPhone,
  FiSend,
  FiUsers,
} from "react-icons/fi";

import "./Contact.css";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/contactService";
import { messagesService } from "../services/contactService";
import { useSiteSettings } from "../hooks/useSiteSettings";

const PHONE_DISPLAY = "+91 98765 43210";
const PHONE_LINK = "tel:+919876543210";

// Quick subjects: one tap fills the subject field.
const TOPICS = ["Plan a trip", "Booking help", "Feedback", "Partnerships"];

const EMPTY_FORM = { name: "", email: "", subject: "", message: "" };

// Admin text saved in ALL CAPS reads better as a sentence ("GET IN TOUCH" -> "Get in touch").
const soft = (value) => {
  const text = String(value ?? "");
  return text && /[A-Z]/.test(text) && text === text.toUpperCase()
    ? text.charAt(0) + text.slice(1).toLowerCase()
    : text;
};

const HELP_ICONS = [FiMap, FiCompass, FiUsers];

const Contact = () => {
  const { t, on } = useContent(pageContentService);
  const { email: siteEmail, phone: sitePhone } = useSiteSettings();
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [status, setStatus] = useState("idle"); // idle | sending | sent
  const [error, setError] = useState("");
  const resetTimer = useRef(null);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === "sending") return;

    setError("");
    setStatus("sending");

    try {
      await messagesService.submit(formData);
    } catch (err) {
      setError(err.message || "Your message could not be sent. Please try again.");
      setStatus("idle");
      return;
    }

    setFormData(EMPTY_FORM);
    setStatus("sent");
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setStatus("idle"), 5000);
  };

  const city = t("contact.page.text20") || "your next trip";
  const stampText = `HELLO FROM ${city.toUpperCase()} ✦`;
  const email = siteEmail || t("contact.page.text24") || t("contact.page.text6");
  const phone = sitePhone || PHONE_DISPLAY;
  const phoneLink = `tel:${phone.replace(/[^\d+]/g, "")}`;

  const helpCards = [
    { title: "text39", body: "text40", cta: "text41", link: "link1" },
    { title: "text42", body: "text43", cta: "text44", link: "link2" },
    { title: "text45", body: "text46", cta: "text47", link: "link3" },
  ];

  return (
    <main className="contact-page">

      {/* =================================================
          HERO
      ================================================= */}

      {on("contact.page.sec1") && (<section className="contact-hero">

        {/* dashed flight path, purely decorative */}
        <svg
          className="contact-flightpath"
          viewBox="0 0 1200 600"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M40 565 C 380 625, 700 650, 800 160" />
          <circle cx="40" cy="565" r="5" />
        </svg>

        <div className="contact-hero-content">

          <span className="contact-eyebrow">
            <FiMessageCircle />
            {soft(t("contact.page.text1"))}
          </span>

          <h1>
            {t("contact.page.text2")}
            <br />
            <em>{t("contact.page.text3")} {t("contact.page.text4")}</em>
          </h1>

          <p>
            {t("contact.page.text5")}
          </p>

          <div className="contact-hero-info">

            <a href={`mailto:${email}`}>
              <span className="contact-hero-icon"><FiMail /></span>
              {email}
            </a>

            <a href={phoneLink}>
              <span className="contact-hero-icon"><FiPhone /></span>
              {phone}
            </a>

          </div>

        </div>

        <div className="contact-hero-visual">

          <div className="contact-hero-image">

            <img
              src={t("contact.page.img1")}
              alt={t("contact.page.alt1")}
            />

            <div className="contact-image-note">
              <span>{soft(t("contact.page.text7"))}</span>
              <strong>{t("contact.page.text8")}</strong>
            </div>

          </div>

          {/* passport-style stamp */}
          <svg
            className="contact-stamp"
            viewBox="0 0 120 120"
            role="img"
            aria-label={`Hello from ${city}`}
          >
            <defs>
              <path
                id="contact-stamp-path"
                d="M60 60 m-40 0 a40 40 0 1 1 80 0 a40 40 0 1 1 -80 0"
              />
            </defs>
            <circle className="stamp-bg" cx="60" cy="60" r="58" />
            <circle className="stamp-ring" cx="60" cy="60" r="55" />
            <circle className="stamp-ring" cx="60" cy="60" r="28" />
            <text className="stamp-text">
              <textPath
                href="#contact-stamp-path"
                textLength="244"
                lengthAdjust="spacing"
              >
                {stampText}
              </textPath>
            </text>
            <path className="stamp-plane" d="M43 61 L79 45 L62 80 L55 64 Z" />
            <path className="stamp-fold" d="M79 45 L55 64" />
          </svg>

        </div>

      </section>)}


      {/* =================================================
          CONTACT AREA
      ================================================= */}

      {on("contact.page.sec2") && (<section className="contact-main">

        <div className="contact-section-heading">

          <span>{soft(t("contact.page.text9"))}</span>

          <h2>
            {t("contact.page.text10")}
            <br />
            <em>{t("contact.page.text11")}</em>
          </h2>

          <p>
            {t("contact.page.text12")}
          </p>

        </div>

        <div className="contact-grid">

          <form
            className="contact-form"
            onSubmit={handleSubmit}
          >

            <div className="contact-form-row">

              <div className="contact-field">
                <label htmlFor="contact-name">{t("contact.page.text13")}</label>

                <input
                  id="contact-name"
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder={t("contact.page.ph1")}
                  required
                />
              </div>


              <div className="contact-field">
                <label htmlFor="contact-email">{t("contact.page.text14")}</label>

                <input
                  id="contact-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder={t("contact.page.ph2")}
                  required
                />
              </div>

            </div>


            <div className="contact-field">

              <label htmlFor="contact-subject">{t("contact.page.text15")}</label>

              <input
                id="contact-subject"
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder={t("contact.page.ph3")}
                required
              />

              <div className="contact-topics" role="group" aria-label="Quick topics">
                {TOPICS.map((topic) => (
                  <button
                    type="button"
                    key={topic}
                    className={formData.subject === topic ? "active" : ""}
                    aria-pressed={formData.subject === topic}
                    onClick={() => setFormData((prev) => ({ ...prev, subject: topic }))}
                  >
                    {topic}
                  </button>
                ))}
              </div>

            </div>


            <div className="contact-field">

              <label htmlFor="contact-message">{t("contact.page.text16")}</label>

              <textarea
                id="contact-message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder={t("contact.page.ph4")}
                rows="6"
                required
              />

            </div>


            {status === "sent" && (
              <div className="contact-success" role="status">
                <FiCheck />
                <span>{String(t("contact.page.text17")).replace(/^✓\s*/, "")}</span>
              </div>
            )}

            {error && (
              <div className="contact-alert" role="alert">
                <FiAlertCircle />
                <span>{error}</span>
              </div>
            )}


            {t("contact.page.text18") && (<button
              type="submit"
              className="contact-submit"
              disabled={status === "sending"}
            >
              {status === "sending" ? "Sending…" : t("contact.page.text18")}
              <FiSend />
            </button>)}

          </form>


          {/* =================================================
              CONTACT DETAILS
          ================================================= */}

          <aside className="contact-details">

          <div className="contact-detail-card">

            <div className="contact-detail-icon">
              <FiMapPin />
            </div>

            <div>
              <span>{soft(t("contact.page.text19"))}</span>
              <h3>{t("contact.page.text20")}</h3>
              <p>
                {t("contact.page.text21")}
                <br />
                {t("contact.page.text22")}
              </p>
            </div>

          </div>


          <div className="contact-detail-card">

            <div className="contact-detail-icon">
              <FiMail />
            </div>

            <div>
              <span>{soft(t("contact.page.text23"))}</span>
              <h3><a href={`mailto:${email}`}>{email}</a></h3>
              <p>
                {t("contact.page.text25")}
              </p>
            </div>

          </div>


          <div className="contact-detail-card">

            <div className="contact-detail-icon">
              <FiPhone />
            </div>

            <div>
              <span>{soft(t("contact.page.text26"))}</span>
              <h3><a href={phoneLink}>{phone}</a></h3>
              <p>
                {t("contact.page.text27")}
                <br />
                {t("contact.page.text28")}
              </p>
            </div>

          </div>


          <div className="contact-hours">

            <div className="contact-detail-icon">
              <FiClock />
            </div>

            <div>
              <strong>{t("contact.page.text29")}</strong>
              <span>{t("contact.page.text30")}</span>
              <small>{t("contact.page.text31")}</small>
            </div>

          </div>

        </aside>

        </div>

      </section>)}


      {/* =================================================
          MAP / DISCOVER SECTION
      ================================================= */}

      {on("contact.page.sec3") && (<section className="contact-map">

        <img
          src={t("contact.page.img2")}
          alt={t("contact.page.alt2")}
          loading="lazy"
        />

        <div className="contact-map-overlay">

          <span>
            <FiMapPin />
            {soft(t("contact.page.text32"))}
          </span>

          <h2>
            {t("contact.page.text33")}
            <br />
            <em>{t("contact.page.text34")}</em>
          </h2>

          <p>
            {t("contact.page.text35")}
          </p>

        </div>

      </section>)}


      {/* =================================================
          QUICK HELP
      ================================================= */}

      {on("contact.page.sec4") && (<section className="contact-help">

        <div className="contact-help-heading">

          <span>{soft(t("contact.page.text36"))}</span>

          <h2>
            {t("contact.page.text37")}
            <br />
            <em>{t("contact.page.text38")}</em>
          </h2>

        </div>


        <div className="contact-help-grid">

          {helpCards.map((card, index) => {
            const Icon = HELP_ICONS[index];
            const ctaKey = `contact.page.${card.cta}`;

            return (
              <div className="contact-help-card" key={card.title}>

                <span className="contact-help-icon"><Icon /></span>

                <h3>{t(`contact.page.${card.title}`)}</h3>

                <p>
                  {t(`contact.page.${card.body}`)}
                </p>

                {t(ctaKey) && (<Link to={t(`contact.page.${card.link}`)}>
                  {t(ctaKey)}
                  <FiArrowUpRight />
                </Link>)}

              </div>
            );
          })}

        </div>

      </section>)}


      {/* =================================================
          FINAL CTA
      ================================================= */}

      {on("contact.page.sec5") && (<section className="contact-cta">

        <div>

          <span>{soft(t("contact.page.text48"))}</span>

          <h2>
            {t("contact.page.text49")}
            <br />
            <em>{t("contact.page.text50")}</em>
          </h2>

          {t("contact.page.text51") && (<Link
            to={t("contact.page.link4")}
            className="contact-cta-btn"
          >
            {t("contact.page.text51")}
            <FiArrowUpRight />
          </Link>)}

        </div>

      </section>)}

    </main>
  );
};

export default Contact;