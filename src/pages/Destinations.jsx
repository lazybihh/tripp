// Destinations: Application module for pages/Destinations.jsx.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiArrowUpRight,
  FiCalendar,
  FiChevronDown,
  FiClock,
  FiHeart,
  FiMapPin,
  FiSearch,
  FiStar,
  FiX,
} from "react-icons/fi";

import { Pagination } from "../components/SharedUi";
import "./Destinations.css";
import { useContent, usePlannerRules } from "../hooks/useAsync";
import pageContentService from "../services/destinationsPageService";
import { getDestinationBannerImage, useDestinations, destinationPath } from "../services/destinationService";
import { useWishlist } from "../context/WishlistContext";
import { getDestinationPriceText } from "../services/plannerService.js";

/* =========================================================
   SETTINGS
========================================================= */

const PAGE_SIZE = 6;

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "rating", label: "Top rated" },
  { value: "name", label: "A to Z" },
];

const pad = (n) => String(n).padStart(2, "0");
const labelOf = (item) => item.label || String(item.category || "").toUpperCase();
const matches = (item, query) =>
  `${item.name} ${item.state} ${item.category} ${item.label || ""}`.toLowerCase().includes(query);


/* =========================================================
   COMPONENT
========================================================= */

const Destinations = () => {
  const { t, on } = useContent(pageContentService);
  const { publishedDestinations: destinations } = useDestinations();
  const { rules } = usePlannerRules();
  const { toggleWishlist, isWishlisted } = useWishlist();

  const [active, setActive] = useState(0);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);

  const listTop = useRef(null);
  const rail = useRef(null);

  const heroOn = on("destinations.page.sec1");
  const current = destinations[Math.min(active, destinations.length - 1)];

  /* =======================================================
     DERIVED DATA
  ======================================================= */

  const query = search.trim().toLowerCase();

  // rail under the hero follows the search box
  const railItems = useMemo(
    () => destinations.filter((item) => matches(item, query)),
    [destinations, query]
  );

  const categories = useMemo(
    () => ["All", ...new Set(destinations.map((item) => item.category).filter(Boolean))],
    [destinations]
  );

  const collection = useMemo(() => {
    const list = destinations.filter(
      (item) => matches(item, query) && (category === "All" || item.category === category)
    );
    if (sort === "rating") return [...list].sort((a, b) => parseFloat(b.rating || 0) - parseFloat(a.rating || 0));
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [destinations, query, category, sort]);

  const pageCount = Math.max(1, Math.ceil(collection.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const offset = (currentPage - 1) * PAGE_SIZE;
  const visible = collection.slice(offset, offset + PAGE_SIZE);

  /* =======================================================
     ACTIONS
  ======================================================= */

  const updateSearch = (next) => {
    setSearch(next);
    setPage(1);
  };

  const updateCategory = (next) => {
    setCategory(next);
    setPage(1);
  };

  const updateSort = (next) => {
    setSort(next);
    setPage(1);
  };

  const goToPage = (next) => {
    setPage(next);
    listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const step = (direction) => {
    const next = (active + direction + destinations.length) % destinations.length;
    setActive(next);
  };

  const scrollRail = (direction) => {
    rail.current?.scrollBy({ left: direction * 340, behavior: "smooth" });
  };

  // keep the selected thumbnail in view when it changes
  useEffect(() => {
    const node = rail.current?.querySelector(".atlas-thumb.active");
    if (node && rail.current) {
      const box = rail.current;
      const left = node.offsetLeft - (box.clientWidth - node.clientWidth) / 2;
      box.scrollTo({ left, behavior: "smooth" });
    }
  }, [active]);

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setPage(1);
  };

  /* =======================================================
     EMPTY
  ======================================================= */

  if (destinations.length === 0) {
    return (
      <main className="atlas-page">
        <section className="atlas-empty">
          <h1>No destinations yet</h1>
          <p>Add the destination in Destinations first.</p>
          <Link to="/admin-secret/destinations">Go to Destinations admin</Link>
        </section>
      </main>
    );
  }

  const searchBox = (className = "") => (
    <label className={`atlas-search ${className}`}>
      <FiSearch aria-hidden="true" />
      <input
        type="search"
        aria-label="Search destinations"
        placeholder={t("destinations.page.ph1") || "Find a destination..."}
        value={search}
        onChange={(e) => updateSearch(e.target.value)}
      />
      {search && (
        <button type="button" className="atlas-search-clear" onClick={() => updateSearch("")} aria-label="Clear search">
          <FiX />
        </button>
      )}
    </label>
  );

  return (
    <main className="atlas-page">

      {/* =====================================================
          HERO
      ===================================================== */}

      {heroOn && (
        <section className="atlas-hero">

          <div className="atlas-hero-bg" aria-hidden="true">
            <img key={current.id} src={getDestinationBannerImage(current)} alt="" onLoad={(event) => { const image = event.currentTarget; image.closest(".atlas-hero")?.style.setProperty("--banner-ratio", `${image.naturalWidth} / ${image.naturalHeight}`); }} />
          </div>
          <div className="atlas-hero-shade" aria-hidden="true" />

          <div className="atlas-hero-inner">
            <h1>
              {t("destinations.page.text2")} {t("destinations.page.text3")} <em>{t("destinations.page.text4")}</em>
            </h1>
          </div>

        </section>
      )}


      {/* =====================================================
          INDEX RAIL
      ===================================================== */}

      {on("destinations.page.sec2") && (
        <section className="atlas-index">

          <div className="atlas-index-head">

            <span>{t("destinations.page.text6")}</span>

            <div className="atlas-index-tools">
              <span className="atlas-counter">{pad(active + 1)} / {pad(destinations.length)}</span>
              <button type="button" onClick={() => scrollRail(-1)} aria-label="Scroll left"><FiArrowLeft /></button>
              <button type="button" onClick={() => scrollRail(1)} aria-label="Scroll right"><FiArrowRight /></button>
            </div>

          </div>

          <div className="atlas-rail" ref={rail}>
            {railItems.length === 0 && <p className="atlas-rail-empty">No destinations match your search.</p>}
            {railItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={current.id === item.id ? "atlas-thumb active" : "atlas-thumb"}
                onClick={() => setActive(destinations.findIndex((d) => d.id === item.id))}
                aria-pressed={current.id === item.id}
              >
                <img src={item.image} alt="" loading="lazy" />
                <span className="atlas-thumb-text">
                  <strong>{item.name}</strong>
                  <small>{item.state}</small>
                </span>
              </button>
            ))}
          </div>

        </section>
      )}


      {/* =====================================================
          FEATURED
      ===================================================== */}

      {on("destinations.page.sec3") && (
        <section className="atlas-feature">

          <div className="atlas-feature-card" key={current.id}>

            <Link to={destinationPath(current)} className="atlas-feature-image" aria-label={`Open ${current.name}`}>
              <img src={current.image} alt={current.name} />
              <span className="atlas-image-number">{pad(destinations.indexOf(current) + 1)}</span>
              <span className="atlas-feature-rating"><FiStar /> {current.rating}</span>
            </Link>

            <div className="atlas-feature-content">

              <div className="atlas-feature-top">
                <span className="atlas-label">{labelOf(current)}</span>
                <div className="atlas-steps">
                  <button type="button" onClick={() => step(-1)} aria-label="Previous destination"><FiArrowLeft /></button>
                  <button type="button" onClick={() => step(1)} aria-label="Next destination"><FiArrowRight /></button>
                </div>
              </div>

              <h2>{current.name}</h2>

              <div className="atlas-location"><FiMapPin /> {current.state}</div>

              <p className="atlas-feature-text">{current.description}</p>

              {(current.highlights || []).length > 0 && (
                <div className="atlas-highlights">
                  {current.highlights.map((item) => <span key={item}>{item}</span>)}
                </div>
              )}

              {(current.duration || current.bestTime) && (
                <ul className="atlas-facts">
                  {current.duration && <li><FiClock /> {current.duration}</li>}
                  {current.bestTime && <li><FiCalendar /> {current.bestTime}</li>}
                </ul>
              )}

              <div className="atlas-feature-bottom">

                <div className="atlas-price">
                  <small>{t("destinations.page.text7")}</small>
                  <strong>{getDestinationPriceText(current, rules)}</strong>
                </div>

                {t("destinations.page.text8") && (
                  <Link to={destinationPath(current)} className="atlas-details">
                    {t("destinations.page.text8")}
                    <span><FiArrowUpRight /></span>
                  </Link>
                )}

              </div>

            </div>

          </div>

        </section>
      )}


      {/* =====================================================
          COLLECTION
      ===================================================== */}

      {on("destinations.page.sec4") && (
        <section className="atlas-all" ref={listTop}>

          <div className="atlas-all-heading">
            <div>
              <span className="atlas-kicker">{t("destinations.page.text9")}</span>
              <h2>{t("destinations.page.text10")}</h2>
            </div>
            <p>{t("destinations.page.text11")}</p>
          </div>

          <div className="atlas-toolbar">

            {searchBox("atlas-search-inline")}

            <div className="atlas-chips light" role="group" aria-label="Filter by category">
              {categories.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={category === name ? "atlas-chip active" : "atlas-chip"}
                  onClick={() => updateCategory(name)}
                >
                  {name}
                </button>
              ))}
            </div>

            <label className="atlas-category-select">
              <span>Category</span>
              <div className="atlas-select-wrap">
                <select
                  aria-label="Filter by category"
                  value={category}
                  onChange={(e) => updateCategory(e.target.value)}
                >
                  {categories.map((name) => (
                    <option key={name} value={name}>
                      {name === "All" ? "All categories" : name}
                    </option>
                  ))}
                </select>
                <FiChevronDown aria-hidden="true" />
              </div>
            </label>

            <div className="atlas-toolbar-end">
              <span className="atlas-count">
                {collection.length} {collection.length === 1 ? "place" : "places"}
              </span>
              <label className="atlas-sort">
                <span>Sort</span>
                <select value={sort} onChange={(e) => updateSort(e.target.value)}>
                  {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
            </div>

          </div>

          {visible.length === 0 ? (
            <div className="atlas-list-empty">
              <p>No destinations match your search.</p>
              <button type="button" onClick={clearFilters}>Clear filters</button>
            </div>
          ) : (
            <div className="atlas-grid" key={`${currentPage}-${category}-${sort}-${query}`}>
              {visible.map((item, i) => {
                const liked = isWishlisted(item.id);
                return (
                  <article className="atlas-card" key={item.id} style={{ "--i": i }}>

                    <Link to={destinationPath(item)} className="atlas-card-link">

                      <div className="atlas-card-image">
                        <img src={item.image} alt={item.name} loading="lazy" />
                        <span className="atlas-card-number">{pad(offset + i + 1)}</span>
                      </div>

                      <div className="atlas-card-body">

                        <div className="atlas-card-meta">
                          <span className="atlas-label">{labelOf(item)}</span>
                          <span className="atlas-card-rating"><FiStar /> {item.rating}</span>
                        </div>

                        <h3>{item.name}</h3>

                        <div className="atlas-location"><FiMapPin /> {item.state}</div>

                        <p>{item.description}</p>

                        <div className="atlas-card-foot">
                          <div className="atlas-price">
                            <small>{t("destinations.page.text7")}</small>
                            <strong>{getDestinationPriceText(item, rules)}</strong>
                          </div>
                          <span className="atlas-card-go">
                            {t("destinations.page.text12")}
                            <FiArrowUpRight />
                          </span>
                        </div>

                      </div>

                    </Link>

                    <button
                      type="button"
                      className={liked ? "atlas-heart liked" : "atlas-heart"}
                      onClick={() => toggleWishlist(item)}
                      aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
                      aria-pressed={liked}
                    >
                      <FiHeart />
                    </button>

                  </article>
                );
              })}
            </div>
          )}

          <Pagination page={currentPage} pageCount={pageCount} onChange={goToPage} />

        </section>
      )}

    </main>
  );
};

export default Destinations;
