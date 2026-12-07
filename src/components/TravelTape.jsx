// TravelTape: Application module for components/TravelTape.jsx.
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowUpRight,
  FiMapPin,
  FiCompass,
} from "react-icons/fi";

import "./TravelTape.css";

import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/homeService";
import { useDestinations, destinationPath, toId } from "../services/destinationService";
import { NoDestinations } from "./SharedUi";


// How many destinations the tape shows, and how many the admin editor allows.
export const TAPE_DESTINATIONS_LIMIT = 10;

const TravelTape = () => {
  const { t, on, list } = useContent(pageContentService);
  // generated automatically from the master destination list
  const { getById } = useDestinations();
  const master = list("home.tape.destinations")
    .map((x) => getById(toId(x)))
    .filter((d) => d && d.published !== false)
    .slice(0, TAPE_DESTINATIONS_LIMIT);
  const navigate = useNavigate();
  const pad = (n) => String(n).padStart(2, "0");
  const destinations = master.map((d, index) => ({
    number: pad(index + 1),
    destination: d,
    place: d.name.toUpperCase(),
    location: String(d.state || "").replace(/,\s*/g, " · ").toUpperCase(),
    title: d.description,
    text: (d.highlights || []).join(" · "),
    image: d.image,
    stamp: String(d.tag || d.category || "").toUpperCase(),
  }));
  const [active, setActive] = useState(0);

  const current = destinations[Math.min(active, destinations.length - 1)];

  const changeDestination = (index) => {
    setActive(index);
  };

  if (destinations.length === 0 && on("home.tape.sec1")) return <NoDestinations />;

  return (
    on("home.tape.sec1") ? (<section className="travel-tape">

      {/* Decorative background */}
      <div className="tape-orb tape-orb-one"></div>
      <div className="tape-orb tape-orb-two"></div>

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="tape-header">

        <div>
          <div className="tape-kicker">
            <span></span>
            {t("home.tape.text1")}
          </div>

          <h2>
            {t("home.tape.text2")}<i>{t("home.tape.text3")}</i>
            
            
          </h2>
        </div>

        <div className="tape-header-note">
          <FiCompass />

          <p>
            {t("home.tape.text4")}
            <br />
            {t("home.tape.text5")}
          </p>
        </div>

      </div>


      {/* =====================================================
          MAIN EXPERIENCE
      ===================================================== */}

      <div className="tape-experience">

        {/* LEFT INDEX */}

        <div className="tape-index">

          <span className="index-label">
            {t("home.tape.text6")}
          </span>

          <div className="index-list">

            {destinations.map((item, index) => (

              <button
                key={item.number}
                className={
                  active === index
                    ? "index-item active"
                    : "index-item"
                }
                onClick={() => changeDestination(index)}
              >

                <span className="index-number">
                  {item.number}
                </span>

                <span className="index-name">
                  {item.place}
                </span>

                <FiArrowUpRight />

              </button>

            ))}

          </div>

        </div>


        {/* CENTER IMAGE */}

        <div className="tape-image-card">

          <img
            key={current.image}
            src={current.image}
            alt={current.place}
          />

          <div className="tape-image-overlay"></div>

          <div className="tape-location">
            <FiMapPin />
            {current.location}
          </div>

          <div className="tape-image-number">
            {current.number}
          </div>

          <div className="tape-stamp">
            {current.stamp}
          </div>

          <div className="tape-image-place">
            {current.place}
          </div>

        </div>


        {/* RIGHT STORY */}

        <div className="tape-story">

          <span className="story-small">
            {t("home.tape.text7")}
          </span>

          <div className="story-line"></div>

          <h3>
            {current.title}
          </h3>

          <p>
            {current.text}
          </p>

          {t("home.tape.text8") && (<button className="discover-btn" onClick={() => navigate(destinationPath(current.destination))}>

            <span>
              {t("home.tape.text8")} {current.place}
            </span>

            <div>
              <FiArrowUpRight />
            </div>

          </button>)}


          {/* mini metadata */}

          <div className="story-meta">

            <div>
              <span>{t("home.tape.text9")}</span>
              <strong>{current.number} / {pad(destinations.length)}</strong>
            </div>

            <div>
              <span>{t("home.tape.text10")}</span>
              <strong>{t("home.tape.text11")}</strong>
            </div>

          </div>

        </div>

      </div>


      {/* =====================================================
          MOVING TAPE
      ===================================================== */}

      <div className="moving-tape">

        <div className="moving-track">

          {[...destinations, ...destinations].map(
            (item, index) => (
              <React.Fragment key={index}>

                <span>{item.place}</span>

                <b>✦</b>

                <span>{item.stamp}</span>

                <b>✦</b>

              </React.Fragment>
            )
          )}

        </div>

      </div>


      {/* =====================================================
          BOTTOM NOTE
      ===================================================== */}

      <div className="tape-bottom">

        <span>
          {pad(destinations.length)} {t("home.tape.text6")}
        </span>

        <div className="bottom-line"></div>

        <span>
          {t("home.tape.text13")}
        </span>

      </div>

    </section>) : null
  );
};

export default TravelTape;