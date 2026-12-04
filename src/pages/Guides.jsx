// Guides: Application module for pages/Guides.jsx.

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiBookOpen,
  FiClock,
  FiMapPin,
  FiSearch,
} from "react-icons/fi";

import "./Guides.css";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/guidesService";



const Guides = () => {
  const { t, list, on } = useContent(pageContentService);
  const guides = list("guides.page.guides");
  const categories = list("guides.page.categories");
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const filteredGuides = useMemo(() => {
    return guides.filter((guide) => {
      const categoryMatch =
        activeCategory === "All" ||
        guide.category === activeCategory;

      const searchText = search.toLowerCase();

      const searchMatch =
        guide.title.toLowerCase().includes(searchText) ||
        guide.location.toLowerCase().includes(searchText) ||
        guide.category.toLowerCase().includes(searchText);

      return categoryMatch && searchMatch;
    });
  }, [guides, activeCategory, search]);

  return (
    <main className="guides-page">

      {/* =================================================
          HERO
      ================================================= */}

      {on("guides.page.sec1") && (<section className="guides-hero">

        <div className="guides-hero-content">

          <span className="guides-eyebrow">
            <FiBookOpen />
            {t("guides.page.text1")}
          </span>

          <h1>
            {t("guides.page.text2")}
            <br />
            {t("guides.page.text3")} <em>{t("guides.page.text4")}</em>
          </h1>

          <p>
            {t("guides.page.text5")}
          </p>

          <div className="guides-hero-actions">

            {t("guides.page.text6") && (<a
              href={t("guides.page.link1")}
              className="guides-primary-btn"
            >
              {t("guides.page.text6")}
              <FiArrowUpRight />
            </a>)}

            {t("guides.page.text7") && (<Link
              to={t("guides.page.link2")}
              className="guides-secondary-btn"
            >
              {t("guides.page.text7")}
            </Link>)}

          </div>

        </div>


        <div className="guides-hero-visual">

          <img
            src={t("guides.page.img1")}
            alt={t("guides.page.alt1")}
          />

          <div className="guides-hero-card">

            <span>01</span>

            <div>
              <strong>{t("guides.page.text8")}</strong>
              <small>{t("guides.page.text9")}</small>
            </div>

          </div>

        </div>

      </section>)}


      {/* =================================================
          INTRO STRIP
      ================================================= */}

      {on("guides.page.sec2") && (<section className="guides-intro">

        <div className="guides-intro-number">
          06
          <span>{t("guides.page.text10")}</span>
        </div>

        <div className="guides-intro-text">
          <h2>
            {t("guides.page.text11")}
            <br />
            {t("guides.page.text12")} <em>{t("guides.page.text13")}</em>
          </h2>
        </div>

        <p>
          {t("guides.page.text14")}
        </p>

      </section>)}


      {/* =================================================
          FEATURED GUIDE
      ================================================= */}

      {on("guides.page.sec3") && (<section className="guides-featured">

        <div className="guides-section-label">
          <span>{t("guides.page.text15")}</span>
          <div />
        </div>

        <div className="featured-guide">

          <div className="featured-guide-image">

            <img
              src={guides[0].image}
              alt={guides[0].title}
            />

            <span className="featured-guide-badge">
              {guides[0].tag}
            </span>

          </div>


          <div className="featured-guide-content">

            <span className="featured-small">
              {guides[0].category} • {guides[0].time}
            </span>

            <h2>
              {guides[0].title}
            </h2>

            <div className="featured-location">
              <FiMapPin />
              {guides[0].location}
            </div>

            <p>
              {guides[0].description}
            </p>

            {t("guides.page.text16") && (<Link
              to={t("guides.page.link3")}
              className="featured-read-btn"
            >
              {t("guides.page.text16")}
              <FiArrowUpRight />
            </Link>)}

          </div>

        </div>

      </section>)}


      {/* =================================================
          SEARCH + FILTER
      ================================================= */}

      {on("guides.page.sec4") && (<section
        className="guides-library"
        id="all-guides"
      >

        <div className="guides-library-heading">

          <div>
            <span>{t("guides.page.text17")}</span>

            <h2>
              {t("guides.page.text18")} <em>{t("guides.page.text19")}</em>
              
              
            </h2>
          </div>

          <div className="guides-search">

            <FiSearch />

            <input
              type="text"
              placeholder={t("guides.page.ph1")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button
                onClick={() => setSearch("")}
                type="button"
              >
                {t("guides.page.text20")}
              </button>
            )}

          </div>

        </div>


        {/* FILTERS */}

        <div className="guides-filters">

          {categories.map((category) => (

            <button
              key={category}
              className={
                activeCategory === category
                  ? "active"
                  : ""
              }
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>

          ))}

        </div>


        {/* GUIDE GRID */}

        {filteredGuides.length > 0 ? (

          <div className="guides-grid">

            {filteredGuides.map((guide, index) => (

              <article
                className="guide-card"
                key={guide.id}
              >

                <div className="guide-card-image">

                  <img
                    src={guide.image}
                    alt={guide.title}
                  />

                  <span className="guide-card-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="guide-card-tag">
                    {guide.tag}
                  </span>

                </div>


                <div className="guide-card-content">

                  <div className="guide-card-meta">

                    <span>
                      <FiMapPin />
                      {guide.location}
                    </span>

                    <span>
                      <FiClock />
                      {guide.time}
                    </span>

                  </div>

                  <h3>
                    {guide.title}
                  </h3>

                  <p>
                    {guide.description}
                  </p>

                  {t("guides.page.text21") && (<Link
                    to={t("guides.page.link4")}
                    className="guide-read-link"
                  >
                    {t("guides.page.text21")}
                    <FiArrowUpRight />
                  </Link>)}

                </div>

              </article>

            ))}

          </div>

        ) : (

          <div className="guides-empty">

            <FiSearch />

            <h3>{t("guides.page.text22")}</h3>

            <p>
              {t("guides.page.text23")}
            </p>

            {t("guides.page.text24") && (<button
              onClick={() => {
                setSearch("");
                setActiveCategory("All");
              }}
            >
              {t("guides.page.text24")}
            </button>)}

          </div>

        )}

      </section>)}


      {/* =================================================
          TRAVEL TIP BANNER
      ================================================= */}

      {on("guides.page.sec5") && (<section className="guides-tip">

        <div className="guides-tip-image">

          <img
            src={t("guides.page.img2")}
            alt={t("guides.page.alt2")}
          />

        </div>

        <div className="guides-tip-content">

          <span>{t("guides.page.text25")}</span>

          <h2>
            {t("guides.page.text26")}
            <br />
            {t("guides.page.text27")}
            <br />
            <em>{t("guides.page.text28")}</em>
          </h2>

          <p>
            {t("guides.page.text29")}
          </p>

          {t("guides.page.text30") && (<Link
            to={t("guides.page.link5")}
            className="guides-tip-btn"
          >
            {t("guides.page.text30")}
            <FiArrowUpRight />
          </Link>)}

        </div>

      </section>)}


      {/* =================================================
          CTA
      ================================================= */}

      {on("guides.page.sec6") && (<section className="guides-cta">

        <span>{t("guides.page.text31")}</span>

        <h2>
          {t("guides.page.text32")}
          <br />
          {t("guides.page.text33")}
          <br />
          <em>{t("guides.page.text34")}</em>
        </h2>

        <p>
          {t("guides.page.text35")}
        </p>

        {t("guides.page.text36") && (<Link
          to={t("guides.page.link6")}
          className="guides-cta-btn"
        >
          {t("guides.page.text36")}
          <FiArrowUpRight />
        </Link>)}

      </section>)}

    </main>
  );
};

export default Guides;
