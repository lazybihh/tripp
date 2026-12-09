// DestinationDetail: Application module for pages/DestinationDetail.jsx.

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  FiArrowLeft,
  FiArrowUpRight,
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiHeart,
  FiMapPin,
  FiMaximize2,
  FiStar,
  FiUsers,
  FiX,
} from "react-icons/fi";

import { useWishlist } from "../context/WishlistContext";
import { DEFAULT_DESTINATION_BANNER_URL, getDestinationBannerImage, useDestinations } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import DestinationReviews from "../components/DestinationReviews";
import { getDestinationPriceText } from "../services/plannerService.js";

import "./DestinationDetail.css";


const pad = (n) => String(n).padStart(2, "0");

const placeSlug = (place) => place.name.toLowerCase().trim().replace(/\s+/g, "-");

// Keeps the places mosaic gap-free for any number of places (6-column grid).
const placeClass = (index, count) => {
  if (count === 1) return "dd-place dd-place-wide";
  if (count === 2) return "dd-place dd-place-half";
  if (index === 0) return "dd-place dd-place-lead";
  const rest = (count - 3) % 3;
  if (rest && index >= count - rest) return rest === 1 ? "dd-place dd-place-wide" : "dd-place dd-place-half";
  return "dd-place";
};

/* =========================================================
   DESTINATION DETAIL PAGE
========================================================= */

const DestinationDetail = () => {

  const { id, slug } = useParams();
  const { toggleWishlist, isWishlisted } = useWishlist();
  const [activeSection, setActiveSection] = useState("");
  const [viewer, setViewer] = useState(null); // index of the gallery photo open in the popup


  /* =======================================================
     FIND DESTINATION
  ======================================================= */

  const { getById, getBySlug } = useDestinations();
  const { rules } = usePlannerRules();
  const byId = id ? getById(id) : undefined;
  const master = slug ? getBySlug(slug) : byId?.published === false ? undefined : byId;
  const destination = master
    ? {
        ...master,
        reviews: master.reviews || "New",
        heroTitle: master.heroTitle || master.name,
        heroTagline: master.heroTagline || master.description,
        detailedDescription: master.detailedDescription || master.description,
        experiences: master.experiences || master.highlights || [],
        gallery: master.gallery || [],
        itinerary: master.itinerary || [],
        additionalInfo: master.additionalInfo || [],
        sections: master.sections || {},
      }
    : undefined;
  const destinationPrice = destination ? getDestinationPriceText(destination, rules) : "";


  /* =======================================================
     SECTION NAV (highlights the section being read)
  ======================================================= */

  useEffect(() => {
    const nodes = [...document.querySelectorAll("[data-spy]")];
    if (nodes.length === 0 || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) {
          visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-140px 0px -60% 0px" }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [destination?.id]);


  /* =======================================================
     PHOTO POPUP: Esc closes, arrows move, page does not scroll behind it
  ======================================================= */

  const galleryCount = destination?.gallery.length || 0;

  useEffect(() => {
    if (viewer === null || galleryCount === 0) return undefined;

    const onKey = (event) => {
      if (event.key === "Escape") setViewer(null);
      else if (event.key === "ArrowRight") setViewer((v) => (v + 1) % galleryCount);
      else if (event.key === "ArrowLeft") setViewer((v) => (v - 1 + galleryCount) % galleryCount);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [viewer, galleryCount]);


  /* =======================================================
     DESTINATION NOT FOUND
  ======================================================= */

  if (!destination) {

    return (
      <main className="destination-not-found">

        <div className="not-found-content">

          <span className="not-found-number">
            404
          </span>

          <h1>
            Destination not found
          </h1>

          <p>
            We couldn't find the destination
            you're looking for.
          </p>

          <Link
            to="/explore"
            className="not-found-btn"
          >
            <span>
              Back to Explore
            </span>

            <FiArrowUpRight />

          </Link>

        </div>

      </main>
    );
  }


  const liked = isWishlisted(destination.id);
  const s = destination.sections;
  const planLink = `/trip-plan?destination=${encodeURIComponent(destination.slug || destination.id)}`;
  const hasReviewCount = destination.reviews && destination.reviews !== "New";

  const showAbout = s.about;
  const showExperiences = s.experiences && destination.experiences.length > 0;
  const showPlaces = s.gallery && destination.gallery.length > 0;
  const showItinerary = s.itinerary && destination.itinerary.length > 0;
  const showInfo = s.additionalInfo && destination.additionalInfo.length > 0;

  const navItems = [
    showAbout && { id: "about", label: "About" },
    showExperiences && { id: "experiences", label: "Experiences" },
    showPlaces && { id: "places", label: "Places" },
    showItinerary && { id: "itinerary", label: "Itinerary" },
    showInfo && { id: "info", label: "Good to know" },
    { id: "reviews", label: "Reviews" },
  ].filter(Boolean);

  const goTo = (event, target) => {
    event.preventDefault();
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };


  /* =======================================================
     RETURN
  ======================================================= */

  return (

    <main className="destination-detail">


      {/* =====================================================
          HERO
      ===================================================== */}

      <section className="detail-hero" style={{ display: s.hero ? undefined : "none" }}>

        <img src={getDestinationBannerImage(destination)} alt={`${destination.name} banner`} className="detail-hero-image" onLoad={(event) => { const image = event.currentTarget; image.parentElement.style.setProperty("--banner-ratio", `${image.naturalWidth} / ${image.naturalHeight}`); }} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = DEFAULT_DESTINATION_BANNER_URL; }} />

        <div className="detail-hero-overlay" />

        <div className="detail-hero-top">

          <Link to="/explore" className="back-explore">
            <FiArrowLeft />
            <span>Back to Explore</span>
          </Link>

          <button
            type="button"
            className={`detail-heart ${liked ? "is-liked" : ""}`}
            onClick={() => toggleWishlist(destination)}
            aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={liked}
          >
            <FiHeart />
          </button>

        </div>

        <div className="detail-hero-content">

          {destination.category && <span className="detail-category">{destination.category}</span>}

          <h1>{destination.heroTitle}</h1>

          <div className="detail-hero-meta">

            <span className="detail-location">
              <FiMapPin />
              {destination.state}
            </span>

            <span className="detail-rating">
              <FiStar />
              <strong>{destination.rating}</strong>
              {hasReviewCount && <small>({destination.reviews})</small>}
            </span>

          </div>

        </div>

      </section>


      {/* =====================================================
          QUICK FACTS
      ===================================================== */}

      <section className="quick-info" style={{ display: s.quickInfo ? undefined : "none" }}>

        {destination.duration && (
          <div className="quick-item">
            <FiClock />
            <div>
              <small>Duration</small>
              <strong>{destination.duration}</strong>
            </div>
          </div>
        )}

        {destination.bestTime && (
          <div className="quick-item">
            <FiCalendar />
            <div>
              <small>Best time</small>
              <strong>{destination.bestTime}</strong>
            </div>
          </div>
        )}

        {destination.travelStyle && (
          <div className="quick-item">
            <FiUsers />
            <div>
              <small>Travel style</small>
              <strong>{destination.travelStyle}</strong>
            </div>
          </div>
        )}

        <div className="quick-item">
          <FiStar />
          <div>
            <small>Rating</small>
            <strong>{destination.rating} / 5</strong>
          </div>
        </div>

      </section>


      {/* =====================================================
          SECTION NAV
      ===================================================== */}

      <nav className="detail-nav" aria-label="Page sections">
        <div className="detail-nav-inner">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={activeSection === item.id ? "is-current" : ""}
              onClick={(event) => goTo(event, item.id)}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>


      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

      <section className="detail-main">

        <div className="detail-left">

          {/* ABOUT */}

          {showAbout && (
            <section className="detail-section" id="about" data-spy>

              <span className="detail-label">About the destination</span>

              <h2>{destination.aboutTitle || `Discover ${destination.name}.`}</h2>

              <p className="detail-description">{destination.detailedDescription}</p>

              {destination.aboutDescription && (
                <p className="detail-description">{destination.aboutDescription}</p>
              )}

            </section>
          )}


          {/* EXPERIENCES */}

          {showExperiences && (
            <section className="detail-section" id="experiences" data-spy>

              <span className="detail-label">Don't miss</span>

              <h2>Experiences worth having.</h2>

              <ol className="experience-grid">
                {destination.experiences.map((experience, index) => (
                  <li className="experience-item" key={`${index}-${experience}`}>
                    <span className="experience-number">{pad(index + 1)}</span>
                    <span>{experience}</span>
                  </li>
                ))}
              </ol>

            </section>
          )}


        </div>


        {/* =================================================
            BOOKING CARD
        ================================================= */}

        <aside className="booking-card" style={{ display: s.booking ? undefined : "none" }}>

          <div className="booking-card-top">
            <span>Starting from</span>
            <strong>{destinationPrice}</strong>
            <small>per person</small>
          </div>

          <ul className="dd-booking-facts">
            {destination.duration && (
              <li><FiClock /><span>{destination.duration}</span></li>
            )}
            {destination.bestTime && (
              <li><FiCalendar /><span>Best in {destination.bestTime}</span></li>
            )}
            <li><FiMapPin /><span>{destination.state}</span></li>
          </ul>

          <Link to={planLink} className="plan-trip-btn">
            <span>Plan this trip</span>
            <FiArrowUpRight />
          </Link>

          <p className="booking-note">
            Free to plan. We build a personalised itinerary around your budget and travel style.
          </p>

        </aside>

      </section>

      {/* =====================================================
          PLACES (full width)
      ===================================================== */}

      {showPlaces && (
        <div className="detail-wide">
          {showPlaces && (
            <section className="detail-section" id="places" data-spy>

              <span className="detail-label">Places to explore</span>

              <h2>See more of {destination.name}.</h2>

              <div className="dd-places-grid">

                {destination.gallery.map((place, index) => {

                  const placePath = `/place/${destination.id}/${placeSlug(place)}`;

                  return (
                    <div
                      key={place.id || place.name}
                      className={placeClass(index, destination.gallery.length)}
                    >

                      {/* tap the card -> place page */}
                      <Link to={placePath} className="dd-place-link" aria-label={`${place.name} details`}>

                        <img
                          src={place.image}
                          alt={place.name}
                          loading="lazy"
                          onError={(event) => {
                            const fallback = destination.image;
                            if (fallback && event.currentTarget.src !== fallback) event.currentTarget.src = fallback;
                            else event.currentTarget.hidden = true;
                          }}
                        />

                        <div className="dd-place-overlay" />

                        <div className="dd-place-content">
                          <h3>{place.name}</h3>
                          <span className="dd-place-go"><FiArrowUpRight /></span>
                        </div>

                      </Link>

                      {/* tap "View" -> whole photo in a popup */}
                      <button
                        type="button"
                        className="dd-place-view"
                        onClick={() => setViewer(index)}
                        aria-label={`View ${place.name} photo`}
                      >
                        <FiMaximize2 />
                        View
                      </button>

                    </div>
                  );
                })}

              </div>

            </section>
          )}


        </div>
      )}

      {/* =====================================================
          ITINERARY + GOOD TO KNOW (side by side)
      ===================================================== */}

      {(showItinerary || showInfo) && (
        <div className={`detail-wide detail-split ${showItinerary && showInfo ? "" : "single"}`}>
          {showItinerary && (
            <section className="detail-section" id="itinerary" data-spy>

              <span className="detail-label">Itinerary</span>

              <h2>{destination.itineraryTitle || `A ${destination.duration} journey.`}</h2>

              <ol className="timeline">
                {destination.itinerary.map((item, index) => {
                  const isText = typeof item === "string";
                  const title = isText ? "" : item.title;
                  const description = isText ? item : item.description;
                  return (
                    <li className="timeline-item" key={`${index}-${isText ? item : item.title}`}>
                      <span className="timeline-marker">{index + 1}</span>
                      <div className="timeline-body">
                        <small>Day {index + 1}</small>
                        {title && <h3>{title}</h3>}
                        {description && <p>{description}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>

            </section>
          )}


          {showInfo && (
            <section className="detail-section" id="info" data-spy>

              <span className="detail-label">{destination.additionalInfoTitle || "Good to know"}</span>

              <dl className="info-list">
                {destination.additionalInfo.map((item, index) => (
                  <div className="info-row" key={`${index}-${item.label || item.title || "info"}`}>
                    <dt>{item.label || item.title}</dt>
                    <dd>{item.value || item.description}</dd>
                  </div>
                ))}
              </dl>

            </section>
          )}

        </div>
      )}


      <div id="reviews" data-spy className="detail-reviews">
        <DestinationReviews destinationId={destination.id} />
      </div>


      {/* MOBILE BOOKING BAR */}

      {s.booking && (
        <div className="mobile-bar">
          <div>
            <small>From</small>
            <strong>{destinationPrice}</strong>
          </div>
          <Link to={planLink} className="plan-trip-btn">
            <span>Plan this trip</span>
            <FiArrowUpRight />
          </Link>
        </div>
      )}


      {/* =====================================================
          PHOTO POPUP
      ===================================================== */}

      {viewer !== null && destination.gallery[viewer] && (() => {
        const photo = destination.gallery[viewer];
        const step = (direction) => setViewer((viewer + direction + galleryCount) % galleryCount);

        return (
          <div
            className="dd-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`${photo.name} photo`}
            onClick={() => setViewer(null)}
          >

            <button type="button" className="dd-lb-close" aria-label="Close photo" onClick={() => setViewer(null)}>
              <FiX />
            </button>

            {galleryCount > 1 && (
              <button
                type="button"
                className="dd-lb-nav dd-lb-prev"
                aria-label="Previous photo"
                onClick={(event) => { event.stopPropagation(); step(-1); }}
              >
                <FiChevronLeft />
              </button>
            )}

            <figure className="dd-lb-figure" onClick={(event) => event.stopPropagation()}>
              <img src={photo.image} alt={photo.name} />
              <figcaption>
                <span>{photo.name}</span>
                <Link to={`/place/${destination.id}/${placeSlug(photo)}`} className="dd-lb-link">
                  View details
                  <FiArrowUpRight />
                </Link>
              </figcaption>
            </figure>

            {galleryCount > 1 && (
              <button
                type="button"
                className="dd-lb-nav dd-lb-next"
                aria-label="Next photo"
                onClick={(event) => { event.stopPropagation(); step(1); }}
              >
                <FiChevronRight />
              </button>
            )}

          </div>
        );
      })()}

    </main>
  );
};


export default DestinationDetail;