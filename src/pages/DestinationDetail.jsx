// DestinationDetail: Application module for pages/DestinationDetail.jsx.

import { Link, useParams } from "react-router-dom";

import {
  FiArrowLeft,
  FiArrowUpRight,
  FiCalendar,
  FiCheck,
  FiClock,
  FiHeart,
  FiMapPin,
  FiStar,
  FiUsers,
} from "react-icons/fi";

import { useWishlist } from "../context/WishlistContext";
import { useDestinations } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import DestinationReviews from "../components/DestinationReviews";
import { getPackageEstimate } from "../services/plannerService.js";
import { getDestinationPriceText } from "../services/plannerService.js";

import "./DestinationDetail.css";


/* =========================================================
   DESTINATION DETAIL PAGE
========================================================= */

const DestinationDetail = () => {

  const { id, slug } = useParams();

  /* =======================================================
     WISHLIST CONTEXT
  ======================================================= */

  const {
    toggleWishlist,
    isWishlisted,
  } = useWishlist();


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
  const packageEstimate = destination ? getPackageEstimate(destination, rules) : null;
  const destinationPrice = destination ? getDestinationPriceText(destination, rules) : "";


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


  /* =======================================================
     WISHLIST STATE
  ======================================================= */

  const liked = isWishlisted(destination.id);


  /* =======================================================
     RETURN
  ======================================================= */

  return (

    <main className="destination-detail">


      {/* =====================================================
          HERO
      ===================================================== */}

      <section className="detail-hero" style={{ display: destination.sections.hero ? undefined : "none" }}>

        <img
          src={destination.image}
          alt={destination.name}
          className="detail-hero-image"
        />

        <div className="detail-hero-overlay" />


        {/* TOP */}

        <div className="detail-hero-top">

          <Link
            to="/explore"
            className="back-explore"
          >
            <FiArrowLeft />

            <span>
              Back to Explore
            </span>
          </Link>


          {/* ================= WISHLIST BUTTON ================= */}

          <button
            type="button"
            className={`detail-heart ${
              liked ? "liked" : ""
            }`}
            onClick={() =>
              toggleWishlist(destination)
            }
            aria-label={
              liked
                ? "Remove from wishlist"
                : "Add to wishlist"
            }
          >

            <FiHeart />

          </button>

        </div>


        {/* HERO CONTENT */}

        <div className="detail-hero-content">

          <span className="detail-category">
            {destination.category}
          </span>

          <h1>
            {destination.heroTitle}
          </h1>

          <div className="detail-location">

            <FiMapPin />

            <span>
              {destination.state}
            </span>

          </div>

          <p>
            {destination.heroTagline}
          </p>

        </div>


        {/* RATING */}

        <div className="hero-rating">

          <FiStar />

          <strong>
            {destination.rating}
          </strong>

          <span>
            {destination.reviews} travellers
          </span>

        </div>

      </section>


      {/* =====================================================
          QUICK INFORMATION
      ===================================================== */}

      <section className="quick-info" style={{ display: destination.sections.quickInfo ? undefined : "none" }}>


        <div className="quick-item">

          <div className="quick-icon">
            <FiClock />
          </div>

          <div>

            <small>
              DURATION
            </small>

            <strong>
              {destination.duration}
            </strong>

          </div>

        </div>


        <div className="quick-item">

          <div className="quick-icon">
            <FiCalendar />
          </div>

          <div>

            <small>
              BEST TIME
            </small>

            <strong>
              {destination.bestTime}
            </strong>

          </div>

        </div>


        <div className="quick-item">

          <div className="quick-icon">
            <FiUsers />
          </div>

          <div>

            <small>
              TRAVEL STYLE
            </small>

            <strong>
              Couples · Friends · Family
            </strong>

          </div>

        </div>


        <div className="quick-item">

          <div className="quick-icon">
            <FiStar />
          </div>

          <div>

            <small>
              RATING
            </small>

            <strong>
              {destination.rating} / 5
            </strong>

          </div>

        </div>


      </section>


      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

      <section className="detail-main">


        {/* LEFT */}

        <div className="detail-left">


          {/* =================================================
              ABOUT
          ================================================= */}

          {destination.sections.about && (<section className="detail-section">

            <span className="detail-label">
              ABOUT THE DESTINATION
            </span>

            <h2>
              {destination.aboutTitle}
            </h2>

            <p className="detail-description">
              {destination.detailedDescription}
            </p>

            {destination.aboutDescription && (
              <p className="detail-description">{destination.aboutDescription}</p>
            )}

          </section>)}


          {/* =================================================
              EXPERIENCES
          ================================================= */}

          {destination.sections.experiences && destination.experiences.length > 0 && (<section className="detail-section">

            <span className="detail-label">
              DON'T MISS
            </span>

            <h2>
              Experiences worth
              
              having.
            </h2>

            <div className="experience-grid">

              {destination.experiences.map(
                (experience) => (

                  <div
                    className="experience-item"
                    key={experience}
                  >

                    <span className="experience-check">
                      <FiCheck />
                    </span>

                    <span>
                      {experience}
                    </span>

                  </div>

                )
              )}

            </div>

          </section>)}


          {/* =================================================
              PLACES
          ================================================= */}
{/* ================================================= 
    PLACES
================================================= */}

{destination.sections.gallery && destination.gallery.length > 0 && (<section className="detail-section places-section">

  <span className="detail-label">
    PLACES TO EXPLORE
  </span>

  <h2>
    See more of{" "}
    {destination.name}.
  </h2>

  <div className="places-grid">

    {destination.gallery.map((place) => {

      const placeId = place.name
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-");

      return (

        <Link
          key={place.id}
          to={`/place/${destination.id}/${placeId}`}
          className="place-card"
        >

          <img
            src={place.image}
            alt={place.name}
            onError={(event) => {
              const fallback = destination.image;
              if (fallback && event.currentTarget.src !== fallback) event.currentTarget.src = fallback;
              else event.currentTarget.hidden = true;
            }}
          />

          <div className="place-overlay" />

          <div className="place-content">

            <span>
              EXPLORE <FiArrowUpRight />
            </span>

            <h3>
              {place.name}
            </h3>

          </div>

        </Link>

      );

    })}

  </div>

</section>)}

    {destination.sections.itinerary && destination.itinerary.length > 0 && (
      <section className="detail-section">
        <span className="detail-label">ITINERARY</span>
        <h2>{destination.itineraryTitle || `A ${destination.duration} journey.`}</h2>
        <div className="experience-grid">
          {destination.itinerary.map((item, index) => (
            <div className="experience-item" key={`${index}-${typeof item === "string" ? item : item.title}`}>
              <span className="experience-check"><FiCheck /></span>
              <span>{typeof item === "string" ? item : `${item.title || `Day ${index + 1}`}${item.description ? `: ${item.description}` : ""}`}</span>
            </div>
          ))}
        </div>
      </section>
    )}

    {destination.sections.additionalInfo && destination.additionalInfo.length > 0 && (
      <section className="detail-section">
        <span className="detail-label">{destination.additionalInfoTitle || "MORE INFORMATION"}</span>
        <div className="experience-grid">
          {destination.additionalInfo.map((item, index) => (
            <div className="experience-item" key={`${index}-${item.label || item.title || "info"}`}>
              <span>{item.label || item.title}</span>
              <span>{item.value || item.description}</span>
            </div>
          ))}
        </div>
      </section>
    )}

        </div>


        {/* =================================================
            BOOKING CARD
        ================================================= */}

        <aside className="booking-card" style={{ display: destination.sections.booking ? undefined : "none" }}>


          <div className="booking-card-top">

            <span>
              STARTING FROM
            </span>

            <strong>
              {destinationPrice}
            </strong>

            <small>
              per person
            </small>

          </div>

          <div className="booking-divider" />


          {/* LENGTH */}

          <div className="booking-row">

            <div>

              <small>
                TRIP LENGTH
              </small>

              <strong>
                {destination.duration}
              </strong>

            </div>

            <FiClock />

          </div>


          {/* DESTINATION */}

          <div className="booking-row">

            <div>

              <small>
                DESTINATION
              </small>

              <strong>
                {destination.name}
              </strong>

            </div>

            <FiMapPin />

          </div>


          {/* BUTTON */}

          <Link
            to={`/trip-plan?destination=${encodeURIComponent(destination.slug || destination.id)}`}
            className="plan-trip-btn"
          >

            <span>
              Plan this trip
            </span>

            <FiArrowUpRight />

          </Link>


          <p className="booking-note">

            ✦ Create a personalised itinerary
            based on your budget and travel style.

          </p>

        </aside>

      </section>



      <DestinationReviews destinationId={destination.id} />

    </main>
  );
};


export default DestinationDetail;
