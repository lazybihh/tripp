// Destinations: Application module for pages/Destinations.jsx.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiMapPin,
  FiSearch,
  FiStar,
} from "react-icons/fi";

import { Pagination } from "../components/SharedUi";
import "./Destinations.css";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/destinationsPageService";
import { useDestinations, destinationPath } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import { getDestinationPriceText } from "../services/plannerService.js";

/* =========================================================
   DESTINATIONS DATA
========================================================= */


/* =========================================================
   COMPONENT
========================================================= */

const Destinations = () => {
  const { t, on } = useContent(pageContentService);
  const { publishedDestinations: destinations } = useDestinations();
  const { rules } = usePlannerRules();
  const [active, setActive] = useState(0);
  const [search, setSearch] = useState("");

  // "More places, more stories": own search + 6 cards per page
  const PAGE_SIZE = 6;
  const [listSearch, setListSearch] = useState("");
  const [listPage, setListPage] = useState(1);
  const listTop = useRef(null);

  const current = destinations[Math.min(active, destinations.length - 1)];

  /* =======================================================
     SEARCH
  ======================================================= */

  const filtered = destinations.filter((item) =>
    `${item.name} ${item.state} ${item.category} ${item.label || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const listQuery = listSearch.trim().toLowerCase();
  const listMatches = destinations.filter((item) =>
    `${item.name} ${item.state} ${item.category} ${item.label || ""}`.toLowerCase().includes(listQuery)
  );
  const listPageCount = Math.max(1, Math.ceil(listMatches.length / PAGE_SIZE));
  const currentListPage = Math.min(listPage, listPageCount);
  const listOffset = (currentListPage - 1) * PAGE_SIZE;
  const visibleList = listMatches.slice(listOffset, listOffset + PAGE_SIZE);

  useEffect(() => { setListPage(1); }, [listSearch]);

  const goToListPage = (next) => {
    setListPage(next);
    listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /* =======================================================
     SELECT DESTINATION
  ======================================================= */

  const selectDestination = (id) => {
    const index = destinations.findIndex(
      (destination) => destination.id === id
    );

    if (index !== -1) {
      setActive(index);
    }
  };

  /* =======================================================
     PAUSE / RESUME MOVING INDEX
  ======================================================= */

  const pauseMovement = (e) => {
    const moving = e.currentTarget.querySelector(
      ".atlas-selector-moving"
    );

    if (moving) {
      moving.style.animationPlayState = "paused";
    }
  };

  const resumeMovement = (e) => {
    const moving = e.currentTarget.querySelector(
      ".atlas-selector-moving"
    );

    if (moving) {
      moving.style.animationPlayState = "running";
    }
  };

  if (destinations.length === 0) {
    return (
      <main className="atlas-page">
        <section className="atlas-intro">
          <div className="atlas-intro-left">
            <h1>No destinations yet</h1>
            <p>Add the destination in Destinations first.</p>
            <Link to="/admin-secret/destinations">Go to Destinations admin</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="atlas-page">

      {/* =====================================================
          TOP INTRO
      ===================================================== */}

      {on("destinations.page.sec1") && (<section className="atlas-intro">

        <div className="atlas-intro-left">

          <span className="atlas-kicker">
            {t("destinations.page.text1")}
          </span>

          <h1>
            {t("destinations.page.text2")}
            <br />
            {t("destinations.page.text3")} <em>{t("destinations.page.text4")}</em>
          </h1>

        </div>

        <div className="atlas-intro-right">

          <p>
            {t("destinations.page.text5")}
          </p>

          <div className="atlas-search">

            <FiSearch />

            <input
              type="text"
              placeholder={t("destinations.page.ph1")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

        </div>

      </section>)}


      {/* =====================================================
          DESTINATION SELECTOR
      ===================================================== */}

      {on("destinations.page.sec2") && (<section className="atlas-selector">

        <div className="atlas-selector-head">

          <span>
            {t("destinations.page.text6")}
          </span>

          <span>
            {String(active + 1).padStart(2, "0")} /{" "}
            {String(destinations.length).padStart(2, "0")}
          </span>

        </div>


        {/* MOVING TRACK */}

        <div
          className="atlas-selector-track"
          onMouseEnter={pauseMovement}
          onMouseLeave={resumeMovement}
          onMouseDown={pauseMovement}
          onMouseUp={resumeMovement}
          onTouchStart={pauseMovement}
          onTouchEnd={resumeMovement}
        >

          <div
            className="atlas-selector-moving"
            style={{ animationDuration: `${Math.max(38, filtered.length * 3)}s` }}
          >

            {/* FIRST SET */}

            {filtered.map((item) => (

              <button
                key={`first-${item.id}`}
                type="button"
                className={
                  destinations[active]?.id === item.id
                    ? "atlas-place active"
                    : "atlas-place"
                }
                onClick={() =>
                  selectDestination(item.id)
                }
              >

                <strong>
                  {item.name}
                </strong>

              </button>

            ))}


            {/* DUPLICATE SET FOR CONTINUOUS LOOP */}

            {filtered.map((item) => (

              <button
                key={`second-${item.id}`}
                type="button"
                className={
                  destinations[active]?.id === item.id
                    ? "atlas-place active"
                    : "atlas-place"
                }
                onClick={() =>
                  selectDestination(item.id)
                }
              >

                <strong>
                  {item.name}
                </strong>

              </button>

            ))}

          </div>

        </div>

      </section>)}


      {/* =====================================================
          FEATURED DESTINATION
      ===================================================== */}

      {on("destinations.page.sec3") && (<section className="atlas-feature">

        <div className="atlas-feature-image">

          <img
            src={current.image}
            alt={current.name}
          />

          <span className="atlas-image-number">
            {String(destinations.indexOf(current) + 1).padStart(2, "0")}
          </span>

        </div>


        <div className="atlas-feature-content">

          <div className="atlas-feature-top">

            <span>
              {current.label || String(current.category || "").toUpperCase()}
            </span>

            <div>
              <FiStar />
              {current.rating}
            </div>

          </div>


          <h2>
            {current.name}
          </h2>


          <div className="atlas-location">

            <FiMapPin />

            {current.state}

          </div>


          <p>
            {current.description}
          </p>


          <div className="atlas-highlights">

            {(current.highlights || []).map((item) => (

              <span key={item}>
                {item}
              </span>

            ))}

          </div>


          <div className="atlas-feature-bottom">

            <div>

              <small>
                {t("destinations.page.text7")}
              </small>

              <strong>
                {getDestinationPriceText(current, rules)}
              </strong>

            </div>


            {t("destinations.page.text8") && (<Link
              to={destinationPath(current)}
              className="atlas-details"
            >

              {t("destinations.page.text8")}

              <span>
                <FiArrowUpRight />
              </span>

            </Link>)}

          </div>

        </div>

      </section>)}


      {/* =====================================================
          ALL DESTINATIONS
      ===================================================== */}

      {on("destinations.page.sec4") && (<section className="atlas-all" ref={listTop}>

        <div className="atlas-all-heading">

          <div>

            <span>
              {t("destinations.page.text9")}
            </span>

            <h2>
              {t("destinations.page.text10")}
            </h2>

          </div>


          <p>
            {t("destinations.page.text11")}
          </p>

        </div>


        <div className="atlas-list-search">
          <FiSearch />
          <input
            type="search"
            aria-label="Search destinations"
            placeholder="Search destinations..."
            value={listSearch}
            onChange={(e) => setListSearch(e.target.value)}
          />
        </div>

        <div className="atlas-list">

          {visibleList.length === 0 && (
            <p className="atlas-list-empty">No destinations match your search.</p>
          )}

          {visibleList.map((item, i) => {
            const index = listOffset + i;
            return (
            <Link
              to={destinationPath(item)}
              className={`atlas-list-item ${
                index % 2 !== 0
                  ? "reverse"
                  : ""
              }`}
              key={item.id}
            >

              <div className="atlas-list-number">
                {String(index + 1).padStart(2, "0")}
              </div>


              <div className="atlas-list-image">

                <img
                  src={item.image}
                  alt={item.name}
                />

              </div>


              <div className="atlas-list-info">

                <span>
                  {item.label || String(item.category || "").toUpperCase()}
                </span>


                <h3>
                  {item.name}
                </h3>


                <div className="atlas-list-location">

                  <FiMapPin />

                  {item.state}

                </div>


                <p>
                  {item.description}
                </p>


                <div className="atlas-list-arrow">

                  {t("destinations.page.text12")}

                  <FiArrowUpRight />

                </div>

              </div>

            </Link>
            );
          })}

        </div>

        <Pagination page={currentListPage} pageCount={listPageCount} onChange={goToListPage} />

      </section>)}

    </main>
  );
};

export default Destinations;