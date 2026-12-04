// FAQs: Application module for pages/FAQs.jsx.

import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiChevronDown,
  FiCompass,
  FiHelpCircle,
  FiSearch,
} from "react-icons/fi";

import "./FAQs.css";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/faqService";



const FAQs = () => {
  const { t, list, on } = useContent(pageContentService);
  const faqData = list("faqs.page.faqData");
  const categories = list("faqs.page.categories");
  const [activeCategory, setActiveCategory] = useState("All");
  const [openIndex, setOpenIndex] = useState(null);
  const [search, setSearch] = useState("");

  const filteredFAQs = faqData.filter((faq) => {
    const matchesCategory =
      activeCategory === "All" ||
      faq.category === activeCategory;

    const searchText = search.toLowerCase();

    const matchesSearch =
      faq.question.toLowerCase().includes(searchText) ||
      faq.answer.toLowerCase().includes(searchText) ||
      faq.category.toLowerCase().includes(searchText);

    return matchesCategory && matchesSearch;
  });

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <main className="faq-page">

      {/* =================================================
          HERO
      ================================================= */}

      {on("faqs.page.sec1") && (<section className="faq-hero">

        <div className="faq-hero-content">

          <span className="faq-eyebrow">
            <FiHelpCircle />
            {t("faqs.page.text1")}
          </span>

          <h1>
            {t("faqs.page.text2")}
            <br />
            {t("faqs.page.text3")}
            <br />
            <em>{t("faqs.page.text4")}</em>
          </h1>

          <p>
            {t("faqs.page.text5")}
          </p>

        </div>

        <div className="faq-hero-visual">

          <img
            src={t("faqs.page.img1")}
            alt={t("faqs.page.alt1")}
          />

          <div className="faq-floating-card">
            <FiCompass />

            <div>
              <strong>{t("faqs.page.text6")}</strong>
              <span>{t("faqs.page.text7")}</span>
            </div>
          </div>

        </div>

      </section>)}


      {/* =================================================
          SEARCH
      ================================================= */}

      {on("faqs.page.sec2") && (<section className="faq-search-section">

        <div className="faq-search-box">

          <FiSearch />

          <input
            type="text"
            placeholder={t("faqs.page.ph1")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOpenIndex(null);
            }}
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
            >
              {t("faqs.page.text8")}
            </button>
          )}

        </div>

      </section>)}


      {/* =================================================
          FAQ CONTENT
      ================================================= */}

      {on("faqs.page.sec3") && (<section className="faq-content">

        {/* CATEGORY SIDEBAR */}

        <aside className="faq-categories">

          <span>{t("faqs.page.text9")}</span>

          <div className="faq-category-list">

            {categories.map((category) => (
              <button
                key={category}
                className={
                  activeCategory === category
                    ? "active"
                    : ""
                }
                onClick={() => {
                  setActiveCategory(category);
                  setOpenIndex(null);
                }}
              >
                {category}

                {activeCategory === category && (
                  <FiArrowUpRight />
                )}
              </button>
            ))}

          </div>

        </aside>


        {/* QUESTIONS */}

        <div className="faq-list-area">

          <div className="faq-list-heading">

            <div>
              <span>
                {activeCategory === "All"
                  ? t("faqs.page.text10")
                  : activeCategory.toUpperCase()}
              </span>

              <h2>
                {t("faqs.page.text11")}
                <br />
                {t("faqs.page.text12")} <em>{t("faqs.page.text13")}</em>
              </h2>
            </div>

            <small>
              {filteredFAQs.length} {t("faqs.page.text14")}
            </small>

          </div>


          <div className="faq-list">

            {filteredFAQs.length > 0 ? (
              filteredFAQs.map((faq, index) => (

                <div
                  className={`faq-item ${
                    openIndex === index ? "open" : ""
                  }`}
                  key={`${faq.question}-${index}`}
                >

                  <button
                    className="faq-question"
                    onClick={() => toggleFAQ(index)}
                  >

                    <div className="faq-question-left">

                      <span className="faq-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <div>
                        <small>{faq.category}</small>
                        <h3>{faq.question}</h3>
                      </div>

                    </div>

                    <span className="faq-toggle">
                      <FiChevronDown />
                    </span>

                  </button>


                  <div className="faq-answer">

                    <div>
                      <p>{faq.answer}</p>
                    </div>

                  </div>

                </div>

              ))
            ) : (

              <div className="faq-empty">

                <FiSearch />

                <h3>{t("faqs.page.text15")}</h3>

                <p>
                  {t("faqs.page.text16")}
                </p>

                {t("faqs.page.text17") && (<button
                  onClick={() => {
                    setSearch("");
                    setActiveCategory("All");
                  }}
                >
                  {t("faqs.page.text17")}
                </button>)}

              </div>

            )}

          </div>

        </div>

      </section>)}


      {/* =================================================
          CONTACT HELP
      ================================================= */}

      {on("faqs.page.sec4") && (<section className="faq-contact">

        <div className="faq-contact-icon">
          <FiHelpCircle />
        </div>

        <div className="faq-contact-text">

          <span>{t("faqs.page.text18")}</span>

          <h2>
            {t("faqs.page.text19")}
            <br />
            {t("faqs.page.text20")}
          </h2>

          <p>
            {t("faqs.page.text21")}
          </p>

        </div>

        {t("faqs.page.text22") && (<Link
          to={t("faqs.page.link1")}
          className="faq-contact-btn"
        >
          {t("faqs.page.text22")}
          <FiArrowUpRight />
        </Link>)}

      </section>)}


    </main>
  );
};

export default FAQs;
