// TravelMood: Application module for components/TravelMood.jsx.
import {
  FiArrowUpRight,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";

import "./TravelMood.css";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/homeService";
import { useDestinations, destinationPath } from "../services/destinationService";
import { NoDestinations } from "./SharedUi";
import { DynIcon } from "./SharedUi";

// How many moods the home section shows, and how many the admin editor allows.
export const MOOD_LIMIT = 6;

const TravelMood = () => {
  const { t, list, on } = useContent(pageContentService);
  const navigate = useNavigate();
  const { publishedDestinations, linkItems } = useDestinations();
  const moods = linkItems(list("home.mood.moods"), false, true).slice(0, MOOD_LIMIT);

  const openDestination = (destinationId) => {
    const destination = moods.find((item) => item.destinationId === destinationId)?.destination;
    if (destination) navigate(destinationPath(destination));
  };

  if (publishedDestinations.length === 0 && on("home.mood.sec1")) return <NoDestinations />;

  return (
    on("home.mood.sec1") ? (<section className="travel-mood">

      {/* HEADER */}
      <div className="travel-mood-header">
        <div>
          <span className="travel-mood-label">
            {t("home.mood.text1")}
          </span>

          <h2>
            {t("home.mood.text2")}<span>{t("home.mood.text3")}</span>
            
            
          </h2>
        </div>

      
      </div>

      {/* MOOD GRID */}
      <div className="travel-mood-grid">

        {moods.map((mood) => (
          <button
            type="button"
            className={`mood-card ${mood.className}`}
            key={mood.id}
            onClick={mood.destination ? () => openDestination(mood.destinationId) : undefined}
          >

            {/* IMAGE */}
            <img
              src={mood.destination?.image || ""}
              alt={mood.title}
              className="mood-image"
            />

            {/* OVERLAY */}
            <div className="mood-image-overlay"></div>

            {/* TOP */}
            <div className="mood-card-top">

              <div className="mood-icon">
                <DynIcon name={mood.icon} />
              </div>

              <div className="mood-arrow">
                <FiArrowUpRight />
              </div>

            </div>

            {/* CONTENT */}
            <div className="mood-card-content">

              <h3>{mood.title}</h3>

              <p>{mood.text}</p>

            </div>

          </button>
        ))}

      </div>

    </section>) : null
  );
};

export default TravelMood;