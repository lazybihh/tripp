// Explore: Application module for pages/Explore.jsx.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiHeart,
  FiMapPin,
  FiSearch,
  FiStar,
  FiCompass,
  FiChevronRight,
  FiAward,
  FiTrendingUp,
  FiChevronDown,
  FiX,
} from "react-icons/fi";

import { useWishlist } from "../context/WishlistContext";

import "./Explore.css";
import { Pagination } from "../components/SharedUi";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/exploreService";
import { useDestinations, destinationPath } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import { getDestinationPriceText } from "../services/plannerService.js";




// How many destinations the "Trending now" row shows, and how many the admin editor allows.
export const FEATURED_LIMIT = 5;

const Explore = () => {
  const { t, list, on } = useContent(pageContentService);
  // every destination comes from the master list (Destinations admin)
  const { publishedDestinations: destinations, getById, categories } = useDestinations();
  const { rules } = usePlannerRules();
  const featured = list("explore.page.featured")
    .map((id) => getById(id))
    .filter((destination) => destination && destination.published !== false)
    .slice(0, FEATURED_LIMIT);
  const featuredIds = new Set(featured.map((destination) => destination.id));
  const categoryNameOf = (item) =>
    (item.categories || [])
      .map((id) => categories.find((category) => category.id === id)?.name)
      .find(Boolean);
  const filters = useMemo(() => [{ id: "all", name: "All" }, ...categories], [categories]);
  const categoryCounts = useMemo(() => {
    const counts = {};
    destinations.forEach((item) => (item.categories || []).forEach((id) => { counts[id] = (counts[id] || 0) + 1; }));
    return counts;
  }, [destinations]);
  const heroCategories = categories.filter((category) => categoryCounts[category.id] > 0).slice(0, 4);
  const [selectedFilter, setActiveFilter] = useState("all");
  const activeFilter = filters.some((filter) => filter.id === selectedFilter) ? selectedFilter : "all";
  const [search, setSearch] = useState("");

  const discoverRef = useRef(null);

  // ================= WISHLIST =================
  const { toggleWishlist, isWishlisted } = useWishlist();

  // ================= FILTER =================
  const filteredDestinations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return destinations.filter((item) => {
      const filterMatch = activeFilter === "all" || (item.categories || []).includes(activeFilter);
      const assignedCategoryNames = (item.categories || [])
        .map((id) => categories.find((category) => category.id === id)?.name || "")
        .filter(Boolean);

      const searchMatch =
        !query ||
        String(item.name || "").toLowerCase().includes(query) ||
        String(item.state || "").toLowerCase().includes(query) ||
        String(item.tag || "").toLowerCase().includes(query) ||
        assignedCategoryNames.some((category) => category.toLowerCase().includes(query));

      return filterMatch && searchMatch;
    });
  }, [destinations, categories, activeFilter, search]);

  // ================= PAGINATION (6 cards per page) =================
  const PAGE_SIZE = 6;
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(filteredDestinations.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleDestinations = filteredDestinations.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // a new filter or search always starts on page 1
  useEffect(() => { setPage(1); }, [activeFilter, search]);

  const goToPage = (next) => {
    setPage(next);
    discoverRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ================= EXPLORE BUTTON =================
  const handleExplore = () => {
    discoverRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  if (destinations.length === 0) {
    return (
      <main className="explore-page">
        <section className="discover-section">
          <div className="empty-explore">
            <h3>No destinations yet</h3>
            <p>Add the destination in Destinations first.</p>
            <Link to="/admin-secret/destinations">Go to Destinations admin</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="explore-page">

      {/* =====================================================
          HERO
      ===================================================== */}
      {on("explore.page.sec1") && (<section className="explore-hero">

        <img
          className="explore-hero-image"
          src={t("explore.page.img1")}
          alt={t("explore.page.alt1")}
          fetchPriority="high"
        />

        <div className="explore-hero-overlay" />

        <div className="explore-hero-content">

          <span className="explore-eyebrow">
            <FiCompass />
            {t("explore.page.text1")}
          </span>

          <h1>
            {t("explore.page.text2")}
            <br />
            <em>{t("explore.page.text3")}</em>
          </h1>

          <p>
            {t("explore.page.text4")}
          </p>

          {/* SEARCH */}
          <div className="explore-search">

            <FiSearch className="search-icon" />

            <input
              type="text"
              placeholder={t("explore.page.ph1")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleExplore();
                }
              }}
            />

            {t("explore.page.text5") && (<button type="button" onClick={handleExplore}>
              {t("explore.page.text5")}
              <FiArrowUpRight />
            </button>)}

          </div>

          {heroCategories.length > 0 && (
            <div className="hero-mini-info">
              <span className="hero-tags-label">Popular</span>
              {heroCategories.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  onClick={() => {
                    setActiveFilter(category.id);
                    handleExplore();
                  }}
                >
                  {category.name}
                </button>
              ))}
            </div>
          )}

        </div>
      </section>)}


      {/* =====================================================
          TRENDING
      ===================================================== */}
      {on("explore.page.sec2") && (<section className="trending-section">

        <div className="section-heading">

          <div>
            <span className="small-label">
              {t("explore.page.text9")}
            </span>

            <h2>
              {t("explore.page.text10")}
            </h2>
          </div>

          {t("explore.page.text11") && (<Link
            to={t("explore.page.link1")}
            className="heading-link"
          >
            {t("explore.page.text11")}

            <span className="heading-circle">
              <FiArrowUpRight />
            </span>
          </Link>)}

        </div>


        <div className="destination-slider">

          {featured.map((item, index) => {
            const trendPrice = getDestinationPriceText(item, rules);
            const trendCategory = categoryNameOf(item);

            return (
            <Link
              to={destinationPath(item)}
              className="trend-card"
              key={item.id}
            >

              <img
                src={item.image}
                alt={item.name}
                loading="lazy"
              />

              <div className="trend-gradient" />

              <span className="trend-rank">{String(index + 1).padStart(2, "0")}</span>

              {trendCategory && (<span className="trend-chip">{trendCategory}</span>)}

              <div className="trend-content">

                <div>

                  <h3>{item.name}</h3>

                  <span className="trend-location">
                    <FiMapPin />
                    {item.state}
                  </span>

                </div>

                <div className="trend-bottom">

                  <span>
                    <FiStar />
                    {item.rating}
                  </span>

                  {trendPrice && (<span className="trend-price">{trendPrice}</span>)}

                  <span className="trend-arrow">
                    <FiChevronRight />
                  </span>

                </div>

              </div>

              <span className="trend-open" aria-hidden="true">
                <FiArrowUpRight />
              </span>

            </Link>
            );
          })}

        </div>

      </section>)}


      {/* =====================================================
          DISCOVER
      ===================================================== */}
      {on("explore.page.sec3") && (<section
        className="discover-section"
        ref={discoverRef}
      >

        <div className="section-heading">

          <div>

            <span className="small-label">
              {t("explore.page.text12")}
            </span>

            <h2>
              {t("explore.page.text13")}
            </h2>

          </div>

          {/* SECTION SEARCH */}
          <div className="discover-search">
            <FiSearch className="discover-search-icon" />
            <input
              type="text"
              aria-label="Search destinations"
              placeholder="Search by name, state or style"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="discover-search-clear"
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <FiX />
              </button>
            )}
          </div>

        </div>


        {/* ================= FILTERS (chips on desktop) ================= */}
        <div className="filter-row">

          {filters.map((filter) => (

            <button
              type="button"
              key={filter.id}
              className={
                activeFilter === filter.id
                  ? "active"
                  : ""
              }
              aria-pressed={activeFilter === filter.id}
              onClick={() => setActiveFilter(filter.id)}
            >
              {filter.name}
              {filter.id !== "all" && categoryCounts[filter.id] > 0 && (
                <span className="filter-count">{categoryCounts[filter.id]}</span>
              )}
            </button>

          ))}

        </div>

        {/* ================= FILTERS (dropdown on small screens) ================= */}
        <div className="filter-select">
          <select
            aria-label="Filter by category"
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
          >
            {filters.map((filter) => (
              <option key={filter.id} value={filter.id}>
                {filter.id === "all"
                  ? `All destinations (${destinations.length})`
                  : `${filter.name} (${categoryCounts[filter.id] || 0})`}
              </option>
            ))}
          </select>
          <FiChevronDown />
        </div>

        {filteredDestinations.length > 0 && (
          <p className="discover-count" aria-live="polite">
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–{(currentPage - 1) * PAGE_SIZE + visibleDestinations.length} of {filteredDestinations.length} destinations
          </p>
        )}


        {/* =================================================
            DESTINATION GRID
        ================================================= */}
        {filteredDestinations.length > 0 ? (

          <>
          <div className="discover-grid">

            {visibleDestinations.map((item) => {
              const priceText = getDestinationPriceText(item, rules);
              const categoryName = categoryNameOf(item);
              const isTopRated = Number(item.rating) >= 4.8;
              const isTrending = featuredIds.has(item.id);

              return (
              <article
                className="destination-card"
                key={item.id}
              >

                {/* IMAGE */}
                <Link
                  to={destinationPath(item)}
                  className="destination-image-link"
                  aria-label={item.name}
                >

                  <div className="destination-image">

                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                    />

                    <div className="destination-image-top">

                      <div className="destination-badges">

                        {item.tag && (<span className="destination-tag">
                          {item.tag}
                        </span>)}

                        {isTopRated ? (
                          <span className="destination-badge badge-top">
                            <FiAward />
                            Top rated
                          </span>
                        ) : isTrending ? (
                          <span className="destination-badge badge-trending">
                            <FiTrendingUp />
                            Trending
                          </span>
                        ) : null}

                      </div>

                    </div>

                    <span className="destination-open" aria-hidden="true">
                      <FiArrowUpRight />
                    </span>

                  </div>

                </Link>


                {/* WISHLIST HEART */}
                <button
                  type="button"
                  className={`like-btn ${
                    isWishlisted(item.id)
                      ? "liked"
                      : ""
                  }`}
                  onClick={() => toggleWishlist(item)}
                  aria-label={
                    isWishlisted(item.id)
                      ? `Remove ${item.name} from wishlist`
                      : `Add ${item.name} to wishlist`
                  }
                >
                  <FiHeart />
                </button>


                {/* INFO (sits on the photo) */}
                <div className="destination-info">

                  <div className="destination-title-row">

                    <Link
                      to={destinationPath(item)}
                    >
                      <h3>{item.name}</h3>
                    </Link>

                    <span className="rating">
                      <FiStar />
                      {item.rating}
                    </span>

                  </div>

                  <div className="destination-meta">

                    <span className="destination-location">
                      <FiMapPin />
                      {item.state}
                    </span>

                    {categoryName && (
                      <span className="destination-category">{categoryName}</span>
                    )}

                  </div>

                  {/* FOOTER */}
                  <div className="destination-footer">

                    {priceText ? (
                      <div className="price-box">

                        <small>
                          {t("explore.page.text14")}
                        </small>

                        <strong>
                          {priceText}
                        </strong>

                      </div>
                    ) : <span />}


                    {t("explore.page.text15") && (<Link
                      to={destinationPath(item)}
                      className="view-detail"
                    >
                      {t("explore.page.text15")}
                      <FiArrowUpRight />
                    </Link>)}

                  </div>

                </div>

              </article>
              );
            })}

          </div>

          <Pagination page={currentPage} pageCount={pageCount} onChange={goToPage} />
          </>

        ) : (

          /* =================================================
              EMPTY STATE
          ================================================= */
          <div className="empty-explore">

            <div className="empty-icon">
              <FiSearch />
            </div>

            <h3>
              {t("explore.page.text16")}
            </h3>

            <p>
              {t("explore.page.text17")}
            </p>

            {t("explore.page.text18") && (<button
              type="button"
              onClick={() => {
                setSearch("");
                setActiveFilter("all");
              }}
            >
              {t("explore.page.text18")}
            </button>)}

          </div>

        )}

      </section>)}


    </main>
  );
};

export default Explore;