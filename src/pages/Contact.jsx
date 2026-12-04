// Contact: Application module for pages/Contact.jsx.

import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiClock,
  FiMail,
  FiMapPin,
  FiMessageCircle,
  FiPhone,
  FiSend,
} from "react-icons/fi";

import "./Contact.css";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/contactService";
import { messagesService } from "../services/contactService";

const Contact = () => {
  const { t, on } = useContent(pageContentService);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [sent, setSent] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await messagesService.submit(formData);
    } catch (err) {
      alert(err.message);
      return;
    }

    setSent(true);

    setFormData({
      name: "",
      email: "",
      subject: "",
      message: "",
    });

    setTimeout(() => {
      setSent(false);
    }, 4000);
  };

  return (
    <main className="contact-page">

      {/* =================================================
          HERO
      ================================================= */}

      {on("contact.page.sec1") && (<section className="contact-hero">

        <div className="contact-hero-content">

          <span className="contact-eyebrow">
            <FiMessageCircle />
            {t("contact.page.text1")}
          </span>

          <h1>
            {t("contact.page.text2")}
            <br />
            {t("contact.page.text3")} <em>{t("contact.page.text4")}</em>
          </h1>

          <p>
            {t("contact.page.text5")}
          </p>

          <div className="contact-hero-info">

            <div>
              <FiMail />
              <span>{t("contact.page.text6")}</span>
            </div>

            <div>
              <FiPhone />
              <span>+91 98765 43210</span>
            </div>

          </div>

        </div>

        <div className="contact-hero-image">

          <img
            src={t("contact.page.img1")}
            alt={t("contact.page.alt1")}
          />

          <div className="contact-image-note">
            <span>{t("contact.page.text7")}</span>
            <strong>{t("contact.page.text8")}</strong>
          </div>

        </div>

      </section>)}


      {/* =================================================
          CONTACT AREA
      ================================================= */}

      {on("contact.page.sec2") && (<section className="contact-main">

        <div className="contact-form-wrapper">

          <div className="contact-section-heading">

            <span>{t("contact.page.text9")}</span>

            <h2>
              {t("contact.page.text10")}
              <br />
              <em>{t("contact.page.text11")}</em>
            </h2>

            <p>
              {t("contact.page.text12")}
            </p>

          </div>


          <form
            className="contact-form"
            onSubmit={handleSubmit}
          >

            <div className="contact-form-row">

              <div className="contact-field">
                <label>{t("contact.page.text13")}</label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder={t("contact.page.ph1")}
                  required
                />
              </div>


              <div className="contact-field">
                <label>{t("contact.page.text14")}</label>

                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder={t("contact.page.ph2")}
                  required
                />
              </div>

            </div>


            <div className="contact-field">

              <label>{t("contact.page.text15")}</label>

              <input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder={t("contact.page.ph3")}
                required
              />

            </div>


            <div className="contact-field">

              <label>{t("contact.page.text16")}</label>

              <textarea
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder={t("contact.page.ph4")}
                rows="6"
                required
              />

            </div>


            {sent && (
              <div className="contact-success">
                {t("contact.page.text17")}
              </div>
            )}


            {t("contact.page.text18") && (<button
              type="submit"
              className="contact-submit"
            >
              {t("contact.page.text18")}
              <FiSend />
            </button>)}

          </form>

        </div>


        {/* =================================================
            CONTACT DETAILS
        ================================================= */}

        <aside className="contact-details">

          <div className="contact-detail-card">

            <div className="contact-detail-icon">
              <FiMapPin />
            </div>

            <div>
              <span>{t("contact.page.text19")}</span>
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
              <span>{t("contact.page.text23")}</span>
              <h3>{t("contact.page.text24")}</h3>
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
              <span>{t("contact.page.text26")}</span>
              <h3>+91 98765 43210</h3>
              <p>
                {t("contact.page.text27")}
                <br />
                {t("contact.page.text28")}
              </p>
            </div>

          </div>


          <div className="contact-hours">

            <FiClock />

            <div>
              <strong>{t("contact.page.text29")}</strong>
              <span>{t("contact.page.text30")}</span>
              <small>{t("contact.page.text31")}</small>
            </div>

          </div>

        </aside>

      </section>)}


      {/* =================================================
          MAP / DISCOVER SECTION
      ================================================= */}

      {on("contact.page.sec3") && (<section className="contact-map">

        <img
          src={t("contact.page.img2")}
          alt={t("contact.page.alt2")}
        />

        <div className="contact-map-overlay">

          <span>
            <FiMapPin />
            {t("contact.page.text32")}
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

          <span>{t("contact.page.text36")}</span>

          <h2>
            {t("contact.page.text37")}
            <br />
            <em>{t("contact.page.text38")}</em>
          </h2>

        </div>


        <div className="contact-help-grid">

          <div className="contact-help-card">
            <span>01</span>
            <h3>{t("contact.page.text39")}</h3>
            <p>
              {t("contact.page.text40")}
            </p>

            {t("contact.page.text41") && (<Link to={t("contact.page.link1")}>
              {t("contact.page.text41")}
              <FiArrowUpRight />
            </Link>)}
          </div>


          <div className="contact-help-card">
            <span>02</span>
            <h3>{t("contact.page.text42")}</h3>
            <p>
              {t("contact.page.text43")}
            </p>

            {t("contact.page.text44") && (<Link to={t("contact.page.link2")}>
              {t("contact.page.text44")}
              <FiArrowUpRight />
            </Link>)}
          </div>


          <div className="contact-help-card">
            <span>03</span>
            <h3>{t("contact.page.text45")}</h3>
            <p>
              {t("contact.page.text46")}
            </p>

            {t("contact.page.text47") && (<Link to={t("contact.page.link3")}>
              {t("contact.page.text47")}
              <FiArrowUpRight />
            </Link>)}
          </div>

        </div>

      </section>)}


      {/* =================================================
          FINAL CTA
      ================================================= */}

      {on("contact.page.sec5") && (<section className="contact-cta">

        <div>

          <span>{t("contact.page.text48")}</span>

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
