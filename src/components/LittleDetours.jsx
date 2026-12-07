// LittleDetours: Application module for components/LittleDetours.jsx.
import { useState } from "react";
import {
  FiArrowUpRight,
  FiMapPin,
} from "react-icons/fi";

import "./LittleDetours.css";

import { useNavigate } from "react-router-dom";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/homeService";
import { useDestinations, destinationPath } from "../services/destinationService";
import { NoDestinations } from "./SharedUi";
import { DynIcon } from "./SharedUi";


// How many detours the section shows, and how many the admin editor allows.
export const DETOURS_LIMIT = 4;

const LittleDetours = () => {
  const { t, list, on } = useContent(pageContentService);
  const { destinations, linkItems } = useDestinations();
  const detours = linkItems(list("home.detours.detours"), true).slice(0, DETOURS_LIMIT);

  const navigate = useNavigate();
  const [active, setActive] = useState(0);

  const current = detours[Math.min(active, detours.length - 1)];

  if (destinations.length === 0 && on("home.detours.sec1")) return <NoDestinations />;
  if (!current) return null;

  return (
    on("home.detours.sec1") ? (<section className="little-detours">

      {/* BACKGROUND DETAILS */}

      <div className="detour-bg-circle detour-circle-one"></div>
      <div className="detour-bg-circle detour-circle-two"></div>

      <div className="detour-dots"></div>


      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="detour-header">

        <div className="detour-heading">

          <span className="detour-label">
            <i></i>
            {t("home.detours.text1")}
          </span>

          <h2>
            {t("home.detours.text2")} <em>{t("home.detours.text3")}</em>
            
            
          </h2>

        </div>

        <div className="detour-intro">

         

        </div>

      </div>


      {/* =====================================================
          MAIN MAP AREA
      ===================================================== */}

      <div className="detour-map">

        {/* TOP ROAD */}

        <div className="road-label road-label-start">
          {t("home.detours.text4")}
        </div>

        <div className="road-label road-label-end">
          {t("home.detours.text5")}
        </div>


        {/* ROUTE */}

        <svg
          className="detour-route"
          viewBox="0 0 1200 430"
          preserveAspectRatio="none"
        >

          <path
            d="
              M 20 215
              C 170 100,
                250 330,
                390 205
              S 610 90,
                730 210
              S 920 330,
                1180 145
            "
          />

        </svg>


        {/* ROUTE DOTS */}

        <div className="route-dot route-dot-start"></div>

        <div className="route-dot route-dot-one"></div>

        <div className="route-dot route-dot-two"></div>

        <div className="route-dot route-dot-three"></div>

        <div className="route-dot route-dot-four"></div>


        {/* =================================================
            DETOUR CARDS
        ================================================= */}

        {detours.map((item, index) => (

          <button
            key={item.id}
            className={`detour-card ${item.position} ${
              active === index ? "selected" : ""
            }`}
            title={active === index ? `Open ${item.destination.name}` : undefined}
            onClick={() =>
              // first click selects the detour, clicking the selected one opens its destination
              active === index
                ? navigate(destinationPath(item.destination))
                : setActive(index)
            }
          >

            <div className="detour-card-image">

              <img
                src={item.image}
                alt={item.title}
              />

              <div className="detour-card-shade"></div>

              <span className="detour-card-number">
                {item.id}
              </span>

              <span className="detour-card-icon">
                <DynIcon name={item.icon} />
              </span>

            </div>


            <div className="detour-card-content">

              <div className="detour-card-top">

                <span>
                  {item.type}
                </span>

                <small>
                  {item.distance}
                </small>

              </div>

              <h3>
                {item.title}
              </h3>

              <p>
                {item.description}
              </p>

              <div className="detour-card-arrow">
                <FiArrowUpRight />
              </div>

            </div>

          </button>

        ))}


        {/* =================================================
            CENTER PIN
        ================================================= */}

        <div className="detour-center-pin">

          <div className="pin-ring">
            <FiMapPin />
          </div>

          <span>
            {t("home.detours.text6")}
            <br />
            {t("home.detours.text7")}
          </span>

        </div>

      </div>


      {/* =====================================================
          ACTIVE DESTINATION STRIP
      ===================================================== */}

      <div className="detour-bottom">

        <div className="detour-current">

          <span className="current-small">
            {t("home.detours.text8")}
          </span>

          <div className="current-info">

            <strong>
              {current.place}
            </strong>

            <span>
              {current.distance}
            </span>

          </div>

        </div>


        



      </div>

    </section>) : null
  );
};

export default LittleDetours;