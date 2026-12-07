// StayHighlights: the Home "Places to stay" section.
// - One large and two small hotels are shown. Every few seconds they move on by themselves: the large hotel
//   leaves, the next one slides into the large slot, the third moves up and a new random hotel enters the last slot.
// - "See all stays" opens a popup with every hotel, grouped by destination.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiArrowUpRight, FiMapPin, FiStar, FiX } from "react-icons/fi";
import "./StayHighlights.css";

import { Link, useNavigate } from "react-router-dom";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/homeService";
import { useDestinations, destinationPath } from "../services/destinationService";
import { hotelImages, hotelStars } from "../services/plannerService.js";
import { NoDestinations } from "./SharedUi";

// How many stays the home section curates, and how many the admin editor allows.
export const STAYS_LIMIT = 3;

const HOLD_MS = 5500;   // how long a set of hotels stays on screen
const LEAVE_MS = 550;   // how long the leaving animation runs before the next set slides in

const formatPrice = (value) => `₹${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;
const slotNumber = (index) => String(index + 1).padStart(2, "0");
// the same hotel from two sources (Home content and the destination's Stays) gets the same key
const cardKey = (destination, name) => `${destination.id}::${String(name || "").trim().toLowerCase()}`;

// A hotel curated in Home > Stay Highlights.
const curatedCard = (stay) => ({
  key: cardKey(stay.destination, stay.name),
  name: stay.name,
  type: stay.type,
  stars: null,
  rating: stay.rating,
  image: stay.image,
  price: stay.price,
  unit: "",
  place: stay.place,
  destination: stay.destination,
});

// A hotel added on the destination's Stays page.
const hotelCard = (hotel, destination) => ({
  key: cardKey(destination, hotel.name),
  name: String(hotel.name).trim(),
  type: hotel.type || "Hotel",
  stars: hotelStars(hotel),
  rating: Number(hotel.rating) > 0 ? Number(hotel.rating).toFixed(1) : "",
  image: hotelImages(hotel)[0] || destination.image || "",
  price: formatPrice(hotel.pricePerPersonPerDay ?? hotel.pricePerNight),
  unit: "/ person / day",
  place: destination.name,
  destination,
});

// Picks the hotel that will enter the last slot: random, and never one that is already on screen.
const pickNext = (current, pool) => {
  const onScreen = new Set(current.map((card) => card.key));
  const fresh = pool.filter((card) => !onScreen.has(card.key));
  const choices = fresh.length ? fresh : [current[0]];
  return choices[Math.floor(Math.random() * choices.length)];
};

/* ---------------------------------------------------------
   ALL STAYS POPUP
--------------------------------------------------------- */
function AllStaysDialog({ groups, onClose }) {
  const [filter, setFilter] = useState("all");
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const bodyRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const total = groups.reduce((sum, group) => sum + group.stays.length, 0);
  const shown = filter === "all" ? groups : groups.filter((group) => group.destination.id === filter);

  useEffect(() => {
    const opener = document.activeElement;
    const bodyStyle = document.body.style;
    const { overflow, paddingRight } = bodyStyle;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    bodyStyle.overflow = "hidden";
    if (scrollbarWidth > 0) bodyStyle.paddingRight = `${scrollbarWidth}px`;
    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      // keep keyboard focus inside the popup
      const focusable = dialogRef.current?.querySelectorAll("a[href], button:not([disabled])");
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      bodyStyle.overflow = overflow;
      bodyStyle.paddingRight = paddingRight;
      opener?.focus?.();
    };
  }, []);

  useEffect(() => {
    bodyRef.current?.scrollTo?.({ top: 0 });
  }, [filter]);

  return createPortal(
    <div
      className="stay-modal"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="stay-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="stay-modal-title" ref={dialogRef}>
        <div className="stay-modal-head">
          <div>
            <h3 id="stay-modal-title">Every stay, by destination</h3>
            <p>
              {total} {total === 1 ? "stay" : "stays"} across {groups.length} {groups.length === 1 ? "destination" : "destinations"}
            </p>
          </div>
          <button type="button" className="stay-modal-close" onClick={onClose} aria-label="Close" ref={closeButtonRef}>
            <FiX />
          </button>
        </div>

        {groups.length > 1 && (
          <div className="stay-modal-filters" role="group" aria-label="Filter by destination">
            <button type="button" className={filter === "all" ? "active" : ""} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
              All destinations
            </button>
            {groups.map((group) => (
              <button
                type="button"
                key={group.destination.id}
                className={filter === group.destination.id ? "active" : ""}
                aria-pressed={filter === group.destination.id}
                onClick={() => setFilter(group.destination.id)}
              >
                {group.destination.name} <span>{group.stays.length}</span>
              </button>
            ))}
          </div>
        )}

        <div className="stay-modal-body" ref={bodyRef}>
          {shown.map((group) => (
            <section className="stay-modal-group" key={group.destination.id}>
              <div className="stay-modal-group-head">
                <h4>
                  {group.destination.name}
                  {group.destination.state && <small>{group.destination.state}</small>}
                </h4>
                <Link to={destinationPath(group.destination)} onClick={onClose}>
                  View destination <FiArrowUpRight />
                </Link>
              </div>

              <div className="stay-modal-grid">
                {group.stays.map((stay) => (
                  <Link className="stay-modal-card" to={destinationPath(group.destination)} onClick={onClose} key={stay.key}>
                    <div className="stay-modal-card-image">
                      {stay.image ? <img src={stay.image} alt={stay.name} loading="lazy" /> : <span aria-hidden="true">🏨</span>}
                      {stay.rating && (
                        <span className="stay-modal-card-rating"><FiStar />{stay.rating}</span>
                      )}
                    </div>
                    <div className="stay-modal-card-info">
                      <span>{[stay.type, stay.stars ? `${stay.stars}-star` : ""].filter(Boolean).join(" · ")}</span>
                      <h5>{stay.name}</h5>
                      <p>
                        <strong>{stay.price}</strong> {stay.unit || "/ night"}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ---------------------------------------------------------
   SECTION
--------------------------------------------------------- */
const StayHighlights = () => {
  const { t, list, on } = useContent(pageContentService);
  const { destinations, publishedDestinations, linkItems } = useDestinations();
  const navigate = useNavigate();

  // The hotels chosen in Home content come first, so they are what visitors see first.
  const curated = linkItems(list("home.stays.stays")).slice(0, STAYS_LIMIT).map(curatedCard);
  const planned = publishedDestinations.flatMap((destination) =>
    (Array.isArray(destination.planner?.hotels) ? destination.planner.hotels : [])
      .filter((hotel) => hotel && String(hotel.name || "").trim())
      .map((hotel) => hotelCard(hotel, destination)));
  // the same hotel can come from both places: keep the first one, so the Home pick wins
  const seen = new Set();
  const everyCard = [...curated, ...planned].filter((card) => !seen.has(card.key) && seen.add(card.key));

  // which hotels are on screen: the Home picks until the first rotation, then whatever the rotation chose
  const [keys, setKeys] = useState(null);
  const [cycle, setCycle] = useState(0);        // counts rotations (also restarts the timer)
  const [leaving, setLeaving] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const byKey = new Map(everyCard.map((card) => [card.key, card]));
  const rotated = keys ? keys.map((key) => byKey.get(key)).filter(Boolean) : [];
  const visible = rotated.length > 0 && rotated.length === curated.length ? rotated : curated;
  const featured = visible[0];

  // the timers read the latest hotels from here, so they never use an old list
  const latest = useRef({ visible, everyCard });
  latest.current = { visible, everyCard };

  const canRotate = visible.length >= 2;
  const paused = hovered || focused || dialogOpen;

  useEffect(() => {
    if (paused || !canRotate) {
      setLeaving(false);
      return undefined;
    }
    let leaveTimer;
    // the hotel entering the last slot is chosen early so its photo is already loaded when it slides in
    let next = pickNext(latest.current.visible, latest.current.everyCard);
    if (next?.image) new Image().src = next.image;

    const holdTimer = setTimeout(() => {
      const commit = () => {
        const { visible: current, everyCard: pool } = latest.current;
        if (current.length < 2) return;
        if (!next || current.some((card) => card.key === next.key)) next = pickNext(current, pool);
        setKeys([...current.slice(1).map((card) => card.key), next.key]);
        setLeaving(false);
        setCycle((count) => count + 1);
      };
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        commit();
      } else {
        setLeaving(true);
        leaveTimer = setTimeout(commit, LEAVE_MS);
      }
    }, HOLD_MS);

    return () => {
      clearTimeout(holdTimer);
      clearTimeout(leaveTimer);
    };
  }, [cycle, paused, canRotate]);

  // popup data: every hotel, grouped by destination (destinations without a hotel are left out)
  const groups = dialogOpen
    ? publishedDestinations
      .map((destination) => ({ destination, stays: everyCard.filter((card) => card.destination.id === destination.id) }))
      .filter((group) => group.stays.length > 0)
    : [];

  // a card with a location opens that destination's page
  const linkProps = (destination) => ({
    role: "link",
    tabIndex: 0,
    style: { cursor: "pointer" },
    "aria-label": `Open ${destination.name}`,
    onClick: () => navigate(destinationPath(destination)),
    onKeyDown: (event) => { if (event.key === "Enter") navigate(destinationPath(destination)); },
  });

  if (destinations.length === 0 && on("home.stays.sec1")) return <NoDestinations />;
  if (!featured) return null;

  // after the first rotation, hotels that move or arrive get an entrance animation
  const enter = cycle > 0 ? " stay-enter" : "";

  return (
    on("home.stays.sec1") ? (<section className="stay-section">

      {/* Decorative background */}
      <div className="stay-glow stay-glow-one"></div>
      <div className="stay-glow stay-glow-two"></div>

      {/* Header */}
      <div className="stay-header">

        <div>
          <span className="stay-eyebrow">
            <span className="stay-line"></span>
            {t("home.stays.text1")}
          </span>

          <h2>
            {t("home.stays.text2")} <em>{t("home.stays.text3")}</em>
          </h2>
        </div>

        <div className="stay-header-right">
          <button type="button" className="stay-all-btn" onClick={() => setDialogOpen(true)} aria-haspopup="dialog">
            See all stays <FiArrowUpRight />
          </button>
        </div>

      </div>

      {/* Main layout: the hotels move on by themselves; hovering or focusing them holds them still so they can be clicked */}
      <div
        className={`stay-layout${leaving ? " is-leaving" : ""}`}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
        onPointerLeave={(event) => { if (event.pointerType === "mouse") setHovered(false); }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >

        {/* Featured hotel */}
        <div className={`stay-featured${enter}`} key={`0-${featured.key}`} {...linkProps(featured.destination)}>

          <img
            src={featured.image}
            alt={featured.name}
          />

          <div className="stay-featured-overlay"></div>

          <div className="stay-featured-top">
            <span className="stay-number">
              {slotNumber(0)}
            </span>

            {featured.rating && (
              <span className="stay-rating">
                <FiStar />
                {featured.rating}
              </span>
            )}
          </div>

          <div className="stay-featured-content">

            <span className="stay-type">
              {featured.type}
            </span>

            <h3>{featured.name}</h3>

            <div className="stay-location">
              <FiMapPin />
              {featured.place}
            </div>

            <div className="stay-bottom">

              <div>
                <small>{t("home.stays.text4")}</small>
                <strong>{featured.price}</strong>
                <span>{featured.unit || t("home.stays.text5")}</span>
              </div>

            </div>

          </div>

        </div>

        {/* Side hotels */}
        <div className="stay-side">

          {visible.slice(1).map((stay, index) => (
            <article
              className={`stay-card${enter}`}
              key={`${index + 1}-${stay.key}`}
              {...linkProps(stay.destination)}
            >

              <div className="stay-card-image">
                <img
                  src={stay.image}
                  alt={stay.name}
                />

                <span className="stay-card-number">
                  {slotNumber(index + 1)}
                </span>

                {stay.rating && (
                  <span className="stay-card-rating">
                    <FiStar />
                    {stay.rating}
                  </span>
                )}
              </div>

              <div className="stay-card-content">

                <span>{stay.type}</span>

                <h3>{stay.name}</h3>

                <div className="stay-card-location">
                  <FiMapPin />
                  {stay.place}
                </div>

                <div className="stay-card-bottom">

                  <div>
                    <small>{t("home.stays.text6")}</small>
                    <strong>{stay.price}</strong>
                    <span>{stay.unit || t("home.stays.text7")}</span>
                  </div>

                  <button aria-label={`Explore ${stay.name}`}>
                    <FiArrowUpRight />
                  </button>

                </div>

              </div>

            </article>
          ))}

        </div>

      </div>

      {/* Bottom strip */}
      <div className="stay-strip">

        <div>
          <span className="strip-dot"></span>
          {t("home.stays.text8")}
        </div>

        <div>
          {t("home.stays.text9")}
        </div>

        <div>
          {t("home.stays.text10")}
        </div>

        <div className="strip-message">
          {t("home.stays.text11")}
        </div>

      </div>

      {dialogOpen && <AllStaysDialog groups={groups} onClose={() => setDialogOpen(false)} />}

    </section>) : null
  );
};

export default StayHighlights;