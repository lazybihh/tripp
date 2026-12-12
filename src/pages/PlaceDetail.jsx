// PlaceDetail: Application module for pages/PlaceDetail.jsx.
import { Link, useParams } from "react-router-dom";

import {
  FiArrowUpRight,
  FiCalendar,
  FiCheck,
  FiClock,
  FiMapPin,
  FiStar,
  FiUsers,
} from "react-icons/fi";

import "./PlaceDetail.css";
import { useDestinations, destinationPath } from "../services/destinationService";
import BackButton from "../components/BackButton";
import { currencySymbol } from "../services/siteSettings.js";

const PlaceDetail = () => {
  const { destinationId, placeId } = useParams();
  const { getById } = useDestinations();
  const found = getById(destinationId);
  const masterDestination = found && found.published !== false ? found : undefined;

  // The place page content is stored on the gallery image of the destination
  // (edited in Admin > Destinations > Detail page). Anything left empty
  // falls back to the destination's own details.
  const slugOf = (value) => String(value || "").toLowerCase().trim().replace(/\s+/g, "-");
  const item = masterDestination?.gallery.find((g) => g.id === placeId || slugOf(g.name) === placeId);
  const extra = item?.place || {};
  const place = item
    ? {
        name: item.name,
        destination: masterDestination.name,
        image: extra.image || item.image,
        location: extra.location || masterDestination.state,
        category: extra.category || "Place to explore",
        rating: extra.rating || masterDestination.rating,
        reviews: extra.reviews || masterDestination.reviews || "New",
        duration: extra.duration || "Flexible",
        bestTime: extra.bestTime || masterDestination.bestTime,
        description: extra.description || masterDestination.description,
        about: extra.about || masterDestination.aboutDescription || "",
        experiences: extra.experiences || [],
        activities: Array.isArray(extra.activities) ? extra.activities : [],
        tips: extra.tips || [],
      }
    : null;

  if (!place) {
    return (
      <main className="place-not-found">
        <div>
          <span>404</span>

          <h1>Place not found</h1>

          <p>
            We couldn't find this place.
          </p>

          <Link
            to="/explore"
            className="place-back-btn"
          >
            <span>Back to Explore</span>
            <FiArrowUpRight />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="place-detail-page">

      {/* HERO */}

      <section className="place-detail-hero">

        <img
          src={place.image}
          alt={place.name}
          className="place-detail-hero-image"
          onError={(event) => {
            const fallback = masterDestination.image;
            if (fallback && event.currentTarget.src !== fallback) event.currentTarget.src = fallback;
            else event.currentTarget.hidden = true;
          }}
        />

        <div className="place-detail-overlay" />

        <div className="place-detail-top">

          <BackButton
            to={masterDestination ? destinationPath(masterDestination) : "/explore"}
            tone="dark"
          />

        

        </div>

        <div className="place-detail-content">

          <span className="place-category">
            {place.category}
          </span>

          <h1>
            {place.name}
          </h1>

          <div className="place-location">
            <FiMapPin />

            <span>
              {place.location}
            </span>
          </div>

          <p>
            {place.description}
          </p>

        </div>

        <div className="place-rating">

          <FiStar />

          <strong>
            {place.rating}
          </strong>

          <span>
            {place.reviews} travellers
          </span>

        </div>

      </section>

      {/* QUICK INFO */}

      <section className="place-quick-info">

        <div className="place-quick-item">

          <div className="place-quick-icon">
            <FiClock />
          </div>

          <div>
            <small>DURATION</small>
            <strong>{place.duration}</strong>
          </div>

        </div>

        <div className="place-quick-item">

          <div className="place-quick-icon">
            <FiCalendar />
          </div>

          <div>
            <small>BEST TIME</small>
            <strong>{place.bestTime}</strong>
          </div>

        </div>

        <div className="place-quick-item">

          <div className="place-quick-icon">
            <FiMapPin />
          </div>

          <div>
            <small>LOCATION</small>
            <strong>{place.destination}</strong>
          </div>

        </div>

        <div className="place-quick-item">

          <div className="place-quick-icon">
            <FiStar />
          </div>

          <div>
            <small>RATING</small>
            <strong>{place.rating} / 5</strong>
          </div>

        </div>

      </section>

      {/* MAIN */}

      <section className="place-detail-main">

        <div className="place-detail-left">

          

          <section className="place-section">

            <span className="place-label">
              EXPERIENCES
            </span>

            <h2>
              Things to
              <br />
              experience.
            </h2>

            <div className="place-experience-grid">

              {(place.activities.length ? place.activities : place.experiences.map((name) => ({ name }))).map(
                (experience) => (
                  <div
                    className="place-experience-item"
                    key={experience.id || experience.name}
                  >

                    <span>
                      <FiCheck />
                    </span>

                    <strong>
                      {experience.name}
                    </strong>
                    {experience.pricing?.mode === "venue" ? <small>Pay at the venue</small> :
                      experience.pricing?.mode === "unconfirmed" ? <small>Price to be confirmed</small> :
                      experience.pricing?.mode === "free" ? <small>Free</small> :
                      Number(experience.costPerPerson) > 0 && <small>
                        {currencySymbol()}{Number(experience.costPerPerson).toLocaleString("en-IN")} {
                          experience.pricing?.mode === "group" ? "per group" :
                            experience.pricing?.mode === "age" ? "standard ticket" : "per person"
                        }
                      </small>}

                  </div>
                )
              )}

            </div>

          </section>


        </div>

        {/* SIDE CARD */}

        <aside className="place-info-card">

          <div className="place-card-icon">
            <FiMapPin />
          </div>

          <span>
            EXPLORE
          </span>

          <h3>
            {place.name}
          </h3>

          <p>
            Add this place to your{" "}
            {place.destination} itinerary
            and create your perfect
            travel day.
          </p>

          <Link
            to={`/trip-plan?destination=${encodeURIComponent(masterDestination.slug || masterDestination.id)}`}
            className="place-plan-btn"
          >
            <span>
              Plan this trip
            </span>

            <FiArrowUpRight />
          </Link>

          <div className="place-card-divider" />

          <div className="place-card-row">
            <FiUsers />

            <span>
              Couples · Friends · Family
            </span>
          </div>

          <div className="place-card-row">
            <FiCalendar />

            <span>
              Best time: {place.bestTime}
            </span>
          </div>

        </aside>

      </section>

     

    </main>
  );
};

export default PlaceDetail;
