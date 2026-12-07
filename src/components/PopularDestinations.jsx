// PopularDestinations: Application module for components/PopularDestinations.jsx.
import { useNavigate } from "react-router-dom";

import "./PopularDestinations.css";

import {
  FiArrowUpRight,
  FiArrowRight,
  FiMapPin,
} from "react-icons/fi";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/homeService";
import { useDestinations, destinationPath, toId } from "../services/destinationService";
import { NoDestinations } from "./SharedUi";




// How many destinations the home section shows, and how many the admin editor allows.
export const POPULAR_DESTINATIONS_LIMIT = 6;

const PopularDestinations = () => {
  const { t, list, on } = useContent(pageContentService);
  // the client only picks destinations; everything shown comes from the master list
  const { publishedDestinations: allDestinations, getById } = useDestinations();
  const destinations = list("home.popular.destinations")
    .map((x) => getById(toId(x)))
    .filter((destination) => destination && destination.published !== false)
    .slice(0, POPULAR_DESTINATIONS_LIMIT)
    .map((d) => ({
      id: d.id,
      location: String(d.state || "").toUpperCase(),
      title: d.name,
      text: d.description,
      image: d.image,
    }));

  const navigate = useNavigate();


  const openDestination = (id) => {
    const destination = getById(id);
    if (!destination) return;
    navigate(destinationPath(destination));

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };


  if (allDestinations.length === 0 && on("home.popular.sec1")) return <NoDestinations />;

  return (
    on("home.popular.sec1") ? (<section className="popular-destinations">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="popular-header">

        <div>

          <span className="popular-label">
            <span>✦</span>
            {t("home.popular.text1")}
          </span>

          <h2>
            {t("home.popular.text2")} <span>{t("home.popular.text3")}</span>
          </h2>

        </div>


        </div>

      


      {/* =====================================================
          DESTINATION GRID
      ===================================================== */}

      <div className="destination-grid">

        {destinations.slice(0, 5).map(
          (destination, index) => (

            <article
              key={destination.id}
              className={`destination-card destination-card-${index + 1}`}
              onClick={() => openDestination(destination.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {

                if (
                  event.key === "Enter" ||
                  event.key === " "
                ) {
                  event.preventDefault();
                  openDestination(destination.id);
                }

              }}
            >

              {/* IMAGE */}

              <img
                src={destination.image}
                alt={destination.title}
                className="destination-image"
              />


              {/* OVERLAY */}

              <div className="destination-overlay" />


              {/* TOP */}

              <div className="destination-top">

                <span className="destination-location">

                  <FiMapPin />

                  {destination.location}

                </span>


                <button
                  type="button"
                  className="destination-arrow"
                  onClick={(event) => {

                    event.stopPropagation();

                    openDestination(destination.id);

                  }}
                  aria-label={`Explore ${destination.title}`}
                >

                  <FiArrowUpRight />

                </button>

              </div>


              {/* CONTENT */}

              <div className="destination-content">

                <h3>
                  {destination.title}
                </h3>

                <p>
                  {destination.text}
                </p>


                {t("home.popular.text4") && (<button
                  type="button"
                  className="destination-explore"
                  onClick={(event) => {

                    event.stopPropagation();

                    openDestination(destination.id);

                  }}
                >

                  {t("home.popular.text4")}

                  <FiArrowRight />

                </button>)}

              </div>

            </article>

          )
        )}

      </div>

    </section>) : null
  );
};


export default PopularDestinations;