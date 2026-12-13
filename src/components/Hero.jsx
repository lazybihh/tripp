import { useEffect, useState } from "react";
// Hero: Application module for components/Hero.jsx.
import { FiArrowRight, FiMapPin, FiStar } from "react-icons/fi";
import "./Hero.css";
import { useNavigate } from "react-router-dom";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/homeService";

function resolveHeroMedia(src) {
  const path = String(src || "");
  if (path === "/media/trip.mp4" || path === "/trip.mp4") return "/trip1-small.mp4";
  return path.replace(/^\/media\//, "/");
}

function sizeBanner({ currentTarget: media }) {
  const width = media.videoWidth || media.naturalWidth;
  const height = media.videoHeight || media.naturalHeight;
  media.classList.toggle("is-landscape", width > height);
}

const Hero = () => {
  const { t, on } = useContent(pageContentService);
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 768px)").matches);
  const [failed, setFailed] = useState("");
  useEffect(() => {
    const query = window.matchMedia("(max-width: 768px)");
    const update = () => setMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const main = resolveHeroMedia(t("home.hero.img1"));
  const alternate = mobile && resolveHeroMedia(t("home.hero.mobileBanner"));
  const src = alternate && alternate !== failed ? alternate : main;
  const image = /\.(avif|webp|png|jpe?g|gif|svg)([?#]|$)/i.test(src) || src.startsWith("data:image/");
  const fallback = () => setFailed(src);

  return (
    on("home.hero.sec1") ? (<section className="trip-hero">

      {image ? (
        <img key={src} className="trip-bg-video" onLoad={sizeBanner} src={src} alt="" fetchPriority="high" onError={fallback} />
      ) : (
        <video key={src} className="trip-bg-video" onLoadedMetadata={sizeBanner} src={src} autoPlay muted loop playsInline
          aria-hidden="true" onError={fallback} />
      )}

      {/* BLUE + WHITE OVERLAY */}
      <div className="trip-blue-overlay"></div>
      <div className="trip-white-glow"></div>


      {/* MAIN CONTENT */}
      <div className="trip-content">

        <div className="trip-small-label">
          <FiStar />
          {t("home.hero.text1")}
        </div>

        <h1>
          {t("home.hero.text2")}
          <br />
          <span>{t("home.hero.text3")}</span>
        </h1>

        <p>
          {t("home.hero.text4")}
        </p>

        {/* SEARCH / AI PLANNER */}
        <div className="trip-planner-bar">

          <div className="trip-destination">

            <div className="trip-location-icon">
              <FiMapPin />
            </div>

            <div>
              <small>{t("home.hero.text5")}</small>
              <span>{t("home.hero.text6")}</span>
            </div>

          </div>

    {t("home.hero.text7") && (<button
  className="trip-plan-button"
  onClick={() => navigate(t("home.hero.link1"))}
>
  <span>{t("home.hero.text7")}</span>
  <FiArrowRight />
</button>)}

        </div>

      </div>

      {/* FLOATING DESTINATION VIDEO */}
      {!mobile && <div className="trip-preview">

        <div className="trip-preview-video">
          <video
            src={resolveHeroMedia(t("home.hero.img2"))}
            poster="/goa.jpg"
            autoPlay
            muted
            loop
            playsInline
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              if (video.videoWidth && video.videoHeight) {
                video.parentElement?.style.setProperty("--banner-ratio", `${video.videoWidth} / ${video.videoHeight}`);
              }
            }}
          />
        </div>

        <div className="trip-preview-info">
          <span>{t("home.hero.text8")}</span>
          <strong>{t("home.hero.text9")}</strong>
        </div>

        <div className="trip-preview-arrow">
          <FiArrowRight />
        </div>

      </div>}
    </section>) : null
  );
};

export default Hero;
