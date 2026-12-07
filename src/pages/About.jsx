// About: the public About Us page (route /about-us). All text, links and images come from services/aboutService.js.

import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiCompass,
  FiHeart,
  FiMapPin,
  FiUsers,
  FiEdit3,
  FiMap,
  FiCheckCircle,
} from "react-icons/fi";

import "./About.css";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/aboutService";

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

const AboutUs = () => {
  const { t, on } = useContent(pageContentService);

  const stats = [
    [t("about.page.stat1"), t("about.page.text17")],
    [t("about.page.text18"), t("about.page.text19")],
    [t("about.page.stat3"), t("about.page.text20")],
    [t("about.page.stat4"), t("about.page.text21")],
  ].filter(([value, label]) => value && label);

  const values = [
    [FiHeart, "text26", "text27"],
    [FiCompass, "text28", "text29"],
    [FiUsers, "text30", "text31"],
  ];

  const steps = [FiEdit3, FiMap, FiCheckCircle].map((Icon, i) => ({
    Icon,
    title: t(`about.page.step${i + 1}_title`),
    text: t(`about.page.step${i + 1}_text`),
  }));

  const members = [1, 2, 3, 4]
    .map((i) => ({
      img: t(`about.page.m${i}_img`),
      name: t(`about.page.m${i}_name`),
      role: t(`about.page.m${i}_role`),
      bio: t(`about.page.m${i}_bio`),
    }))
    .filter((member) => member.name);

  const quotes = [1, 2, 3]
    .map((i) => ({
      text: t(`about.page.q${i}_text`),
      name: t(`about.page.q${i}_name`),
      trip: t(`about.page.q${i}_trip`),
    }))
    .filter((quote) => quote.text);

  return (
    <main className="about-page">
      {/* ================= HERO ================= */}
      {on("about.page.sec1") && (
        <section className="about-hero" aria-labelledby="about-hero-title">
          <div className="about-hero-content">
            <span className="about-eyebrow">
              <FiCompass aria-hidden="true" />
              {t("about.page.text1")}
            </span>

            <h1 id="about-hero-title">
              <span>{t("about.page.text2")}</span>{" "}
              <em>{t("about.page.text3")}</em>
              {t("about.page.text4") && (
                <>
                  {" "}
                  <span className="about-title-break">{t("about.page.text4")}</span>
                </>
              )}
            </h1>

            <p>{t("about.page.text5")}</p>

            <div className="about-hero-actions">
              {t("about.page.text6") && (
                <Link to={t("about.page.link1")} className="about-btn about-btn-primary">
                  {t("about.page.text6")}
                  <FiArrowUpRight aria-hidden="true" />
                </Link>
              )}
              {t("about.page.text7") && (
                <Link to={t("about.page.link2")} className="about-btn about-btn-ghost">
                  {t("about.page.text7")}
                </Link>
              )}
            </div>
          </div>

          <div className="about-hero-image">
            <img
              src={t("about.page.img1")}
              alt={t("about.page.alt1")}
              width="1400"
              height="933"
            />
            {(t("about.page.text8") || t("about.page.text9")) && (
              <div className="about-image-card">
                <strong>{t("about.page.text8")}</strong>
                <small>{t("about.page.text9")}</small>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================= STATS ================= */}
      {on("about.page.sec3") && stats.length > 0 && (
        <section className="about-stats" aria-label="Our numbers">
          <ul>
            {stats.map(([value, label]) => (
              <li key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ================= STORY ================= */}
      {on("about.page.sec2") && (
        <section className="about-story" aria-labelledby="about-story-title">
          <div className="about-container about-story-grid">
            <div>
              <span className="about-label">{t("about.page.text10")}</span>
              <h2 id="about-story-title">
                <span>{t("about.page.text11")}</span>{" "}
                <span>{t("about.page.text12")}</span>{" "}
                <em>{t("about.page.text13")}</em>
              </h2>
            </div>

            <div className="about-story-text">
              <p className="about-lead">{t("about.page.text14")}</p>
              <p>{t("about.page.text15")}</p>
              <p>{t("about.page.text16")}</p>
            </div>
          </div>
        </section>
      )}

      {/* ================= HOW IT WORKS ================= */}
      {on("about.page.sec8") && (
        <section className="about-process" aria-labelledby="about-process-title">
          <div className="about-container">
            <div className="about-heading about-heading-center">
              <span className="about-label">{t("about.page.proc_label")}</span>
              <h2 id="about-process-title">
                <span>{t("about.page.proc_title1")}</span>{" "}
                <em>{t("about.page.proc_title2")}</em>
              </h2>
              <p>{t("about.page.proc_intro")}</p>
            </div>

            <ol className="about-steps">
              {steps.map(({ Icon, title, text }, i) => (
                <li className="about-step" key={i}>
                  <span className="about-step-icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="about-step-count">Step {i + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ================= VALUES ================= */}
      {on("about.page.sec4") && (
        <section className="about-values" aria-labelledby="about-values-title">
          <div className="about-container">
            <div className="about-heading">
              <span className="about-label">{t("about.page.text22")}</span>
              <h2 id="about-values-title">
                <span>{t("about.page.text23")}</span>{" "}
                <em>{t("about.page.text24")}</em>
              </h2>
              <p>{t("about.page.text25")}</p>
            </div>

            <div className="about-values-grid">
              {values.map(([Icon, title, text]) => (
                <article className="about-value-card" key={title}>
                  <span className="about-value-icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <h3>{t(`about.page.${title}`)}</h3>
                  <p>{t(`about.page.${text}`)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= IMAGE BREAK ================= */}
      {on("about.page.sec5") && (
        <section className="about-banner">
          <img
            src={t("about.page.img2")}
            alt={t("about.page.alt2")}
            width="1800"
            height="1200"
            loading="lazy"
          />
          <div className="about-banner-overlay">
            <span>
              <FiMapPin aria-hidden="true" />
              {t("about.page.text32")}
            </span>
            <h2>
              <span>{t("about.page.text33")}</span>{" "}
              <em>{t("about.page.text34")}</em>
            </h2>
          </div>
        </section>
      )}

      {/* ================= TEAM ================= */}
      {on("about.page.sec6") && (
        <section className="about-team" aria-labelledby="about-team-title">
          <div className="about-container">
            <div className="about-heading about-heading-split">
              <div>
                <span className="about-label">{t("about.page.text35")}</span>
                <h2 id="about-team-title">
                  <span>{t("about.page.text36")}</span>{" "}
                  <em>{t("about.page.text37")}</em>
                </h2>
              </div>
              <p>{t("about.page.text38")}</p>
            </div>

            {members.length > 0 && (
              <ul className="about-members">
                {members.map((member, i) => (
                  <li className="about-member" key={i}>
                    <div className="about-member-photo">
                      {member.img ? (
                        <img
                          src={member.img}
                          alt={member.name}
                          width="400"
                          height="400"
                          loading="lazy"
                        />
                      ) : (
                        <span aria-hidden="true">{initials(member.name)}</span>
                      )}
                    </div>
                    <h3>{member.name}</h3>
                    {member.role && <strong>{member.role}</strong>}
                    {member.bio && <p>{member.bio}</p>}
                  </li>
                ))}
              </ul>
            )}

            {t("about.page.img3") && (
              <div className="about-team-image">
                <img
                  src={t("about.page.img3")}
                  alt={t("about.page.alt3")}
                  width="1600"
                  height="900"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================= TRAVELLER STORIES (hidden until real quotes are added) ================= */}
      {on("about.page.sec9") && quotes.length > 0 && (
        <section className="about-quotes" aria-labelledby="about-quotes-title">
          <div className="about-container">
            <div className="about-heading about-heading-center">
              <span className="about-label">{t("about.page.story_label")}</span>
              <h2 id="about-quotes-title">{t("about.page.story_title")}</h2>
            </div>

            <div className="about-quotes-grid">
              {quotes.map((quote, i) => (
                <figure className="about-quote" key={i}>
                  <blockquote>{quote.text}</blockquote>
                  <figcaption>
                    {quote.name && <strong>{quote.name}</strong>}
                    {quote.trip && <span>{quote.trip}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= CTA ================= */}
      {on("about.page.sec7") && (
        <section className="about-cta" aria-labelledby="about-cta-title">
          <div className="about-cta-content">
            <span className="about-label">{t("about.page.text39")}</span>
            <h2 id="about-cta-title">
              <span>{t("about.page.text40")}</span>{" "}
              <em>{t("about.page.text41")}</em>
            </h2>
            <p>{t("about.page.text42")}</p>

            <div className="about-hero-actions about-cta-actions">
              {t("about.page.text43") && (
                <Link to={t("about.page.link3")} className="about-btn about-btn-primary">
                  {t("about.page.text43")}
                  <FiArrowUpRight aria-hidden="true" />
                </Link>
              )}
              {t("about.page.cta2_text") && (
                <Link to={t("about.page.cta2_link")} className="about-btn about-btn-light">
                  {t("about.page.cta2_text")}
                </Link>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
};

export default AboutUs;
