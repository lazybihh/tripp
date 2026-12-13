import { recommendations } from "../../shared/planner/recommendations";
import { reviewRecommendation } from "../services/recommendationService";
// TripPlan.jsx - The trip-planning form and itinerary selection page.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FiSearch, FiArrowRight, FiCalendar, FiCheck, FiClock, FiCoffee, FiCompass, FiHeart, FiHome, FiMapPin, FiNavigation, FiSmile, FiUser, FiUsers, FiX, FiTag } from "react-icons/fi";
import { FaBus, FaCar, FaPlane, FaShip, FaTrain } from "react-icons/fa";
import { SearchSelect } from "../components/SharedUi";
import BackButton from "../components/BackButton";
import { getDestinationBannerImage, useDestinations } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import { useAuth } from "../context/AuthContext";
import { pickupCityStorage, tripDraftService } from "../services/tripService";
import { createEmptyPickup, FALLBACK_HOTEL_IMAGE } from "../services/createTripModel.js";
import { optionalNumber, resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";
import { describeBeds, roomBeds } from "../../shared/planner/beds.js";
import {
  DEFAULT_PLANNER_RULES,
  checkTrip,
  getBudgetCap,
  getMaxDate,
  getMinDate,
  isPlannable,
  getTripCostBreakdown,
  getCheapestTripSelection,
  getHotelRoomTypes,
  hotelImages,
  hotelStars,
  transportOptionKey,
  transportOptions,
} from "../services/plannerService.js";
import { currencyCode, currencySymbol } from "../services/siteSettings.js";
import "./TripPlan.css";

// Banner of the page: the chosen destination's own banner (Admin > Content > Form), otherwise this default.
const DEFAULT_BANNER = "/trip1-small.mp4";
const isVideoUrl = (value) => /\.(mp4|webm|ogg)(\?|$)/i.test(value) || value.startsWith("data:video");
const DEFAULT_BUDGET = "₹10,000 – ₹25,000";
const MAX_CUSTOM_TRIP_DAYS = 365;
const MAX_CUSTOM_TRAVELLERS = 100;
const DEFAULT_TRIP = {
  date: "",
  days: "",
  adults: "1",
  kids: "0",
  kidAges: [],
  travelType: "Solo",
  budget: DEFAULT_BUDGET,
  interests: [],
  activities: [],
};
const activityKey = (place) => String(place?.id || place?.name || "");
const TRAVEL_TYPES = [
  ["Solo", "Just me", FiUser],
  ["Couple", "Romantic escape", FiHeart],
  ["Family", "For everyone", FiHome],
  ["Friends", "Fun together", FiSmile],
];
const formatDateInput = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  return match ? `${match[3]}/${match[2]}/${match[1].slice(-2)}` : "";
};
const formatDateDigits = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 6);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};
const parseDateInput = (value) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = 2000 + Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day) return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};
const formatCurrency = (amount) =>
  Number.isFinite(amount)
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: currencyCode(),
        maximumFractionDigits: 0,
      }).format(amount)
    : "Unavailable";

const compactBudgetLabel = (label) => {
  const source = String(label || "");
  const s = currencySymbol();
  const amounts = (source.match(/[\d,]+/g) || []).map((value) => Number(value.replace(/,/g, "")));
  const compactAmount = (value) => value >= 100000
    ? `${value / 100000}L`
    : `${value / 1000}k`;

  if (!amounts.length) return source;
  if (/under/i.test(source)) return `<${s}${compactAmount(amounts[0])}`;
  if (/\+/.test(source)) return `${s}${compactAmount(amounts[0])}+`;
  if (amounts.length > 1) {
    const [minimum, maximum] = amounts;
    if (maximum < 100000) return `${s}${minimum / 1000}–${maximum / 1000}k`;
    if (minimum < 100000) return `${s}${compactAmount(minimum)}–${compactAmount(maximum)}`;
    return `${s}${minimum / 100000}–${maximum / 100000}L`;
  }
  return `${s}${compactAmount(amounts[0])}`;
};

const travelTypeForAdultCount = (count, options, kids = 0) => {
  const preferredName = kids > 0 ? "Family" : count === 1 ? "Solo" : count === 2 ? "Couple" : "Family";
  return options.find((item) => item.name.toLowerCase() === preferredName.toLowerCase() &&
    (!kids || item.allowsKids)) || options.find((item) => item.name === "Friends" &&
    (!kids || item.allowsKids)) || options[0];
};
const defaultAdultCountForTravelType = (type) => {
  switch (String(type || "").toLowerCase()) {
    case "solo": return 1;
    case "couple": return 2;
    case "family":
    case "friends": return 3;
    default: return 1;
  }
};

const modeIconElement = (mode = "") => {
  const value = String(mode).toLowerCase();
  const Icon = /flight|air|plane/.test(value) ? FaPlane
    : /train|rail/.test(value) ? FaTrain
    : /bus|coach/.test(value) ? FaBus
    : /car|cab|taxi|rental|drive/.test(value) ? FaCar
    : /ship|ferry|boat|cruise/.test(value) ? FaShip
    : FiNavigation;
  return <Icon aria-hidden="true" />;
};

const ratingWord = (rating) => {
  const value = Number(rating);
  if (value >= 4.5) return "Excellent";
  if (value >= 4) return "Very good";
  if (value >= 3.5) return "Good";
  return "Rated";
};

const legDurationLabel = (depart, arrive, dayOffset = 0) => {
  if (!depart || !arrive) return "";
  const [dh = 0, dm = 0] = String(depart).split(":").map(Number);
  const [ah = 0, am = 0] = String(arrive).split(":").map(Number);
  const diff = ah * 60 + am + (optionalNumber(dayOffset) ?? 0) * 1440 - (dh * 60 + dm);
  if (!Number.isFinite(diff) || diff <= 0) return "";
  return `${Math.floor(diff / 60)}h ${diff % 60}m`;
};

const addDaysIso = (isoDate, offset) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate || "")) return "";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + Math.max(0, Number(offset) || 0));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const formatReadableDate = (isoDate) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate || "")) return "";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

function buildPackageDetails(destination, estimate, rules) {
  if (!destination || !estimate?.ok) return null;
  const { trip, breakdown, total } = estimate;
  const planner = destination.planner || {};
  const hotels = Array.isArray(planner.hotels) ? planner.hotels : [];
  const hotel = hotels.find((item) => item.id === trip.hotel?.id) || null;
  const hotelRooms = hotel ? getHotelRoomTypes(hotel) : [];
  const room = hotelRooms.find((item) => item.id === trip.roomTypeId) || hotelRooms[0] || null;
  const photos = hotel ? hotelImages(hotel) : [];
  const options = (Array.isArray(planner.transport) ? planner.transport : [])
    .filter((item) => item && item.active !== false)
    .flatMap(transportOptions);
  const outbound = options.find((option) => transportOptionKey(option) === trip.outbound?.transportOption) || null;
  const returnLeg = options.find((option) => transportOptionKey(option) === trip.return?.transportOption) || null;
  const pickupCities = Array.isArray(rules?.pickupCities) && rules.pickupCities.length
    ? rules.pickupCities
    : DEFAULT_PLANNER_RULES.pickupCities;
  const intercityRoute = (Array.isArray(planner.transport) ? planner.transport : [])
    .find((item) => item && item.active !== false && item.pickupId);
  const defaultOriginCity = pickupCities.find(
    (city) => city.id === intercityRoute?.pickupId && city.name.toLowerCase() !== String(destination.name || "").toLowerCase()
  ) || pickupCities.find(
    (city) => city.name.toLowerCase() !== String(destination.name || "").toLowerCase()
  ) || null;
  const pickupId = outbound?.pickupId || returnLeg?.pickupId || trip.pickup?.cityId || defaultOriginCity?.id || "";
  const pickupCity = pickupCities.find((city) => city.id === pickupId) || defaultOriginCity || null;
  const rawOriginCity = pickupCity?.name || "";
  const isSameCity = Boolean(rawOriginCity && rawOriginCity.toLowerCase() === String(destination.name || "").toLowerCase());
  const resolvedOrigin = isSameCity ? defaultOriginCity : pickupCity;
  const originCityId = resolvedOrigin?.id || "";
  const originCity = resolvedOrigin?.name || "";
  const originState = resolvedOrigin?.state || "";
  const originDisplay = originCity
    ? (originState && originState.toLowerCase() !== originCity.toLowerCase() ? `${originCity}, ${originState}` : originCity)
    : "";
  const destState = destination.state || "";
  const destDisplay = destState && !destState.toLowerCase().includes(destination.name.toLowerCase())
    ? `${destination.name}, ${destState}`
    : destState || destination.name;

  const places = Array.isArray(planner.places) ? planner.places : [];
  const resolvedKeys = resolvePlaceActivityKeys(destination, trip.activities || []);
  const placeMap = new Map();
  resolvedKeys.forEach((key) => {
    const [placeId, actId = ""] = String(key).split(":");
    const place = places.find((item) => String(item.id || item.name || "") === placeId);
    if (!place) return;
    if (!placeMap.has(placeId)) {
      placeMap.set(placeId, {
        id: placeId,
        name: place.name || "",
        image: place.image || "",
        interest: place.interest || "",
        description: place.description || "",
        durationHours: Number(place.durationHours) || 0,
        activities: [],
      });
    }
    const entry = placeMap.get(placeId);
    if (actId) {
      const activity = (place.activities || []).find((item) => String(item.id) === actId);
      if (activity?.name && !entry.activities.includes(activity.name)) entry.activities.push(activity.name);
    } else if (!entry.activities.includes(`Visit ${place.name}`)) {
      entry.activities.push(`Visit ${place.name}`);
    }
  });

  const days = Number(trip.days) || 1;
  const goingDate = trip.date || "";
  const returnDate = addDaysIso(goingDate, Math.max(0, days - 1));
  const goingDateLabel = formatReadableDate(goingDate);
  const returnDateLabel = formatReadableDate(returnDate);

  return {
    trip,
    total,
    days,
    goingDate,
    returnDate,
    goingDateLabel,
    returnDateLabel,
    adults: Number(trip.adults) || 1,
    rooms: Number(breakdown?.rooms) || 0,
    hotel,
    hotelPhotos: photos,
    room,
    mealPlan: trip.mealPlan,
    inclusions: Array.isArray(hotel?.inclusions) ? hotel.inclusions : [],
    outbound,
    returnLeg,
    originCityId,
    originCity,
    originDisplay,
    destDisplay,
    placeCards: [...placeMap.values()],
  };
}

// Popup 1: asks whether the customer wants to inspect the destination's recommended package.
function RecommendedPromptModal({ destination, choices, onChoose, onNo, onYes }) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const results = choices?.map((trip, index) => ({ trip, index }))
    .filter(({ trip }) => trip.originCity.toLowerCase().includes(query));
  const dialogRef = useRef(null);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector(".tp-pkg-yes, .tp-city-search input")?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") { event.preventDefault(); onNo(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [onNo]);

  const cover = getDestinationBannerImage(destination);
  return (
    <div className="tp-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onNo(); }}>
      <section className="tp-ask-modal" role="dialog" aria-modal="true" aria-labelledby="tp-ask-title" ref={dialogRef}>
        <button type="button" className="tp-modal-close" aria-label="Close" onClick={onNo}>
          <FiX aria-hidden="true" />
        </button>

        <div className="tp-ask-media">
          <img src={cover} alt={destination.name} onError={(event) => { if (event.currentTarget.src !== FALLBACK_HOTEL_IMAGE) event.currentTarget.src = FALLBACK_HOTEL_IMAGE; }} />
          <span className="tp-ask-badge"><FiCompass aria-hidden="true" /> Recommended</span>
        </div>
        <div className="tp-ask-body">
          {choices ? <>
            <h2 id="tp-ask-title">Where are you starting from?</h2>
            <p>Choose a trip to {destination.name}. Prices are for one adult.</p>
            <label className="tp-city-search">
              <FiSearch aria-hidden="true" />
              <input type="search" aria-label="Search starting cities" placeholder="Search starting cities"
                value={search} onChange={event => setSearch(event.target.value)} />
            </label>
            <div className="tp-departures">
              {!results.length && <p role="status">No matching cities. Try another starting point.</p>}
              {results.map(({ trip, index: i }) => (
                <button key={i} type="button" onClick={() => onChoose(i)}>
                  <FiMapPin />
                  <span><strong>{trip.originCity}</strong>
                    <small>{trip.days} days · {trip.outbound?.mode} · {trip.hotel?.name}</small>
                    {trip.alternateDate && <small>Next available departure · {trip.goingDateLabel}</small>}
                  </span>
                  <b>{formatCurrency(trip.total)}</b><FiArrowRight />
                </button>
              ))}
            </div>
            <button type="button" className="tp-pkg-no" onClick={onNo}>Plan my own trip</button>
          </> : <>
            <h2 id="tp-ask-title">Want to see some recommendations for {destination.name}?</h2>
            <p>Preview round-trip transport, your stay and things to do. You can customize your trip afterward.</p>
            <div className="tp-ask-actions">
              <button type="button" className="tp-pkg-no" onClick={onNo}>No, thanks</button>
              <button type="button" className="tp-pkg-yes" onClick={onYes}>Yes, show me <FiArrowRight /></button>
            </div>
          </>}
        </div>
      </section>
    </div>
  );
}

// Popup 2: detailed preview of Stay, Going & Return Transport, and Places/Beaches with images
// and a bottom sticky strip showing only the total budget and "Add the recommendation".
function RecommendedDetailsModal({ destination, pkg, onClose, onAdd, onBack }) {
  const dialogRef = useRef(null);
  const [tab, setTab] = useState("all");
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector(".tp-modal-close")?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  const hasBeaches = pkg.placeCards.some((place) => /beach/i.test(`${place.interest} ${place.name}`));
  const tabs = [
    ["all", "All included"],
    ["stay", "Stay"],
    ["transport", "Transport"],
    ["places", hasBeaches ? "Places & beaches" : "Places & activities"],
  ];

  const hotelCover = pkg.hotelPhotos[photoIndex] || pkg.hotelPhotos[0] || destination.image || FALLBACK_HOTEL_IMAGE;
  const stars = pkg.hotel ? hotelStars(pkg.hotel) : 3;
  const hotelScore = Number(pkg.hotel?.rating) > 0 ? Number(pkg.hotel.rating).toFixed(1) : "";
  const routeTitle = pkg.originCity
    ? `${pkg.originDisplay} → ${destination.name}`
    : `${pkg.destDisplay} Package`;

  const renderLegCard = (leg, isReturn) => {
    if (!leg) return null;
    const depart = isReturn ? leg.returnDepartTime || leg.departTime : leg.departTime;
    const arrive = isReturn ? leg.returnArriveTime || leg.arriveTime : leg.arriveTime;
    const dayOffset = optionalNumber(isReturn ? leg.returnArriveDayOffset : leg.arriveDayOffset) ?? 0;
    const duration = legDurationLabel(depart, arrive, dayOffset);
    const reportPoint = isReturn ? leg.returnReportPoint : leg.reportPoint;
    const routeLabel = pkg.originCity
      ? (isReturn ? `${destination.name} → ${pkg.originCity}` : `${pkg.originCity} → ${destination.name}`)
      : (isReturn ? `Return · ${destination.name}` : `Going · ${destination.name}`);

    return (
      <article className="tp-pkg-ticket">
        <div className="tp-pkg-ticket-top">
          <span className="tp-pkg-ticket-icon">{modeIconElement(leg.mode)}</span>
          <div className="tp-pkg-ticket-title">
            <span className="tp-pkg-leg-pill">{isReturn ? "Return" : "Going"} · {routeLabel}</span>
            <h4>{leg.name}</h4>
            <small>{leg.className || "Standard"} · {leg.mode}</small>
          </div>
        </div>

        {(depart || arrive) && (
          <div className="tp-pkg-route-times">
            <div><b>{depart || "—"}</b><small>Depart</small></div>
            <span className="tp-pkg-track" aria-hidden="true">
              <i />
              <em>{duration}</em>
              <i />
            </span>
            <div className="is-end"><b>{arrive || "—"}</b><small>{dayOffset > 0 ? `Arrive +${dayOffset}d` : "Arrive"}</small></div>
          </div>
        )}

        <div className="tp-pkg-ticket-tags">
          {(isReturn ? pkg.returnDateLabel : pkg.goingDateLabel) && (
            <span><FiCalendar aria-hidden="true" /> {isReturn ? pkg.returnDateLabel : pkg.goingDateLabel}</span>
          )}
          <span><FiCheck aria-hidden="true" /> Included for {pkg.adults} adult{pkg.adults === 1 ? "" : "s"}</span>
          {leg.pickupType === "door" && <span>Door pickup available</span>}
          {reportPoint && <span>Report at {reportPoint}</span>}
        </div>
      </article>
    );
  };

  return (
    <div className="tp-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="tp-details-modal" role="dialog" aria-modal="true" aria-labelledby="tp-details-title" ref={dialogRef}>
        <header className="tp-details-head">
          <div>
            <button type="button" className="tp-back-origins" onClick={onBack}>← Starting points</button>
            <span className="tp-details-kicker">
              RECOMMENDED PACKAGE · {pkg.days} DAY{pkg.days === 1 ? "" : "S"}{pkg.goingDateLabel ? ` · STARTS ${pkg.goingDateLabel.toUpperCase()}` : ""} · ROUND TRIP
            </span>
            <h2 id="tp-details-title">{routeTitle}</h2>
          </div>
          <button type="button" className="tp-modal-close" aria-label="Close package details" onClick={onClose}>
            <FiX aria-hidden="true" />
          </button>
        </header>

        <nav className="tp-details-tabs" role="tablist" aria-label="Package sections">
          {tabs.map(([id, label]) => (
            <button
              type="button"
              key={id}
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="tp-details-scroll">
          {(tab === "all" || tab === "stay") && pkg.hotel && (
            <section className="tp-details-section" aria-label="Stay details">
              <div className="tp-details-sec-head">
                <span>STAY</span>
                <h3>What your hotel gives you</h3>
              </div>

              <article className="tp-pkg-hotel">
                <div className="tp-pkg-hotel-media">
                  <img src={hotelCover} alt={pkg.hotel.name} onError={(event) => { if (event.currentTarget.src !== FALLBACK_HOTEL_IMAGE) event.currentTarget.src = FALLBACK_HOTEL_IMAGE; }} />
                  <span className="tp-pkg-hotel-type">{pkg.hotel.type || "Hotel"}</span>
                  {pkg.hotelPhotos.length > 1 && (
                    <div className="tp-pkg-thumbs" aria-label={`${pkg.hotel.name} photos`}>
                      {pkg.hotelPhotos.slice(0, 5).map((src, index) => (
                        <button
                          type="button"
                          key={src}
                          className={index === photoIndex ? "active" : ""}
                          aria-label={`Show hotel photo ${index + 1}`}
                          onClick={() => setPhotoIndex(index)}
                        >
                          <img src={src} alt="" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="tp-pkg-hotel-body">
                  <div className="tp-pkg-hotel-top">
                    <div>
                      <span className="tp-pkg-stars">{"★".repeat(stars)}<small>{stars}-star</small></span>
                      <h4>{pkg.hotel.name}</h4>
                    </div>
                    {hotelScore && (
                      <div className="tp-pkg-score">
                        <b>{hotelScore}</b>
                        <span>{ratingWord(hotelScore)}</span>
                      </div>
                    )}
                  </div>

                  {pkg.room && (
                    <p className="tp-pkg-room">
                      {pkg.room.label} · {pkg.rooms} room{pkg.rooms === 1 ? "" : "s"} · up to {pkg.room.capacity} guests · {describeBeds(roomBeds(pkg.room))}
                    </p>
                  )}

                  <ul className="tp-pkg-inclusions">
                    <li>
                      <FiCoffee aria-hidden="true" />
                      {pkg.mealPlan}
                    </li>
                    {pkg.inclusions.map((item) => (
                      <li key={item}><FiCheck aria-hidden="true" /> {item}</li>
                    ))}
                  </ul>
                </div>
              </article>
            </section>
          )}

          {(tab === "all" || tab === "transport") && (pkg.outbound || pkg.returnLeg) && (
            <section className="tp-details-section" aria-label="Transport details">
              <div className="tp-details-sec-head">
                <span>TRANSPORT · GOING &amp; RETURN</span>
                <h3>{pkg.originCity ? `${pkg.originCity} ↔ ${destination.name} tickets` : "Your travel tickets"}</h3>
              </div>
              <div className="tp-pkg-tickets-grid">
                {renderLegCard(pkg.outbound, false)}
                {renderLegCard(pkg.returnLeg, true)}
              </div>
            </section>
          )}

          {(tab === "all" || tab === "places") && pkg.placeCards.length > 0 && (
            <section className="tp-details-section" aria-label="Places and activities">
              <div className="tp-details-sec-head">
                <span>{hasBeaches ? "PLACES & BEACHES" : "PLACES & EXPERIENCES"}</span>
                <h3>Where you will visit</h3>
              </div>
              <div className="tp-pkg-places-grid">
                {pkg.placeCards.map((place) => (
                  <article className="tp-pkg-place" key={place.id}>
                    <div className="tp-pkg-place-media">
                      {place.image
                        ? <img src={place.image} alt={place.name} loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                        : <span aria-hidden="true"><FiMapPin /></span>}
                      {place.interest && <em>{place.interest}</em>}
                    </div>
                    <div className="tp-pkg-place-body">
                      <h4>{place.name}</h4>
                      {place.description && <p>{place.description}</p>}
                      {place.durationHours > 0 && (
                        <small className="tp-pkg-place-time"><FiClock aria-hidden="true" /> About {place.durationHours} hour{place.durationHours === 1 ? "" : "s"}</small>
                      )}
                      {place.activities.length > 0 && (
                        <ul className="tp-pkg-place-acts">
                          {place.activities.map((name) => (
                            <li key={name}><FiCheck aria-hidden="true" /> {name}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        <footer className="tp-details-strip">
          <div className="tp-details-total">
            <small>Total budget</small>
            <strong>{formatCurrency(pkg.total)}</strong>
            <span>for {pkg.adults} adult{pkg.adults === 1 ? "" : "s"} · {pkg.days} day{pkg.days === 1 ? "" : "s"}</span>
          </div>
          <button type="button" className="tp-details-add" onClick={onAdd}>
            <FiCheck aria-hidden="true" /> Add the recommendation
          </button>
        </footer>
      </section>
    </div>
  );
}

// Compact sticky card beside the form so the user can see main details & reopen the package anytime.
function StartingCities({ destination, choices, onChoose, onMore }) {
  const limit = 5;
  return (
    <aside className="tp-mini-card tp-city-list" aria-label="Recommended starting cities">
      <header>
        <FiCompass aria-hidden="true" />
        <div>
          <h3>Trips to {destination.name}</h3>
          <p>Choose a starting city to preview a trip</p>
        </div>
      </header>
      {choices.slice(0, limit).map((trip, index) => (
        <button type="button" key={index} onClick={() => onChoose(index)} aria-haspopup="dialog">
          <span className="tp-city-icon" aria-hidden="true">{modeIconElement(trip.outbound?.mode)}</span>
          <span>
            <strong>{trip.originCity}</strong>
            <small>{trip.days} {trip.days === 1 ? "day" : "days"} · {trip.outbound?.mode} · {trip.hotel?.name}</small>
          </span>
          <FiArrowRight aria-hidden="true" />
        </button>
      ))}
      {choices.length > limit && (
        <button type="button" className="tp-more-cities" onClick={onMore} aria-haspopup="dialog">
          More recommendations ({choices.length - limit}) <FiArrowRight aria-hidden="true" />
        </button>
      )}
    </aside>
  );
}

function RecommendedMiniCard({ destination, pkg, onOpen }) {
  const cover = getDestinationBannerImage(destination);
  const title = pkg.originCity
    ? `${pkg.originCity} ↔ ${destination.name}`
    : `${destination.name} Package`;
  const placeNames = pkg.placeCards.map((place) => place.name).filter(Boolean);
  const transportText = (leg) => (leg ? [leg.name, leg.className].filter(Boolean).join(" · ") : "");

  return (
    <aside className="tp-mini-card" aria-label="Recommended package summary">
      <div className="tp-mini-media">
        <img src={cover} alt={destination.name} onError={(event) => { if (event.currentTarget.src !== FALLBACK_HOTEL_IMAGE) event.currentTarget.src = FALLBACK_HOTEL_IMAGE; }} />
        <span className="tp-mini-tag"><FiCompass aria-hidden="true" /> Recommended</span>
        <span className="tp-mini-days">{pkg.days} day{pkg.days === 1 ? "" : "s"}</span>
      </div>
      <div className="tp-mini-body">
        <h3>{title}</h3>
        <dl className="tp-mini-facts">
          <div>
            <dt>From</dt>
            <dd>{pkg.originDisplay || "Local / Own travel"}</dd>
          </div>
          <div>
            <dt>To</dt>
            <dd>{pkg.destDisplay}</dd>
          </div>
          {pkg.goingDateLabel && (
            <div>
              <dt>Date</dt>
              <dd>{pkg.goingDateLabel}</dd>
            </div>
          )}
          {pkg.hotel && (
            <div>
              <dt>Stay</dt>
              <dd>{pkg.hotel.name} · {hotelStars(pkg.hotel)}★ · {pkg.mealPlan}</dd>
            </div>
          )}
          {pkg.outbound && (
            <div>
              <dt>Going</dt>
              <dd>{transportText(pkg.outbound)}</dd>
            </div>
          )}
          {pkg.returnLeg && (
            <div>
              <dt>Return</dt>
              <dd>{transportText(pkg.returnLeg)}</dd>
            </div>
          )}
          {placeNames.length > 0 && (
            <div>
              <dt>Places</dt>
              <dd>{placeNames.slice(0, 3).join(" · ")}{placeNames.length > 3 ? ` +${placeNames.length - 3} more` : ""}</dd>
            </div>
          )}
        </dl>
        <div className="tp-mini-foot">
          <div className="tp-mini-price">
            <small>Total budget</small>
            <strong>{formatCurrency(pkg.total)}</strong>
          </div>
          <button type="button" className="tp-mini-btn" onClick={onOpen}>
            Preview <FiArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function getTripSelection({ destination, planner, selection, rules }) {
  if (!planner) return null;
  return getCheapestTripSelection(destination, selection, rules);
}

const TripPlan = () => {
  const navigate = useNavigate();
  const calendarInputRef = useRef(null);
  const [searchParams] = useSearchParams();
  const { customer, loading: authLoading } = useAuth();
  const { destinations } = useDestinations();
  const { rules, error: rulesError } = usePlannerRules();
  const rulesRef = useRef(rules);
  useEffect(() => {
    rulesRef.current = rules;
  }, [rules]);
  const requestedSlug = searchParams.get("destination") || "";
  const isEditReturn = searchParams.get("edit") === "1";
  const requestedDestination = destinations.find(
    (item) => item.slug === requestedSlug && item.published !== false
  );
  const publishedDestinations = useMemo(
    () => destinations.filter((item) => item.published !== false),
    [destinations]
  );
  const destinationOptions = useMemo(
    () =>
      publishedDestinations.map((item) => ({
        value: item.id,
        label: `${item.name}${isPlannable(item) ? "" : " (coming soon)"}`,
        disabled: !isPlannable(item),
      })),
    [publishedDestinations]
  );

  const [destinationId, setDestinationId] = useState("");
  const [date, setDate] = useState(DEFAULT_TRIP.date);
  const [dateInput, setDateInput] = useState("");
  const [days, setDays] = useState(DEFAULT_TRIP.days);
  const [adults, setAdults] = useState(DEFAULT_TRIP.adults);
  const [kids, setKids] = useState(DEFAULT_TRIP.kids);
  const [kidAges, setKidAges] = useState([]);
  const [travelType, setTravelType] = useState(DEFAULT_TRIP.travelType);
  const [budget, setBudget] = useState(DEFAULT_TRIP.budget);
  const [activities, setActivities] = useState(DEFAULT_TRIP.activities);
  const [packageSelection, setPackageSelection] = useState(null);
  const [pickupCityId, setPickupCityId] = useState("");
  const [ownTransport, setOwnTransport] = useState(false);
  const [pickupDetails, setPickupDetails] = useState(() => createEmptyPickup());
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadedCustomerId, setLoadedCustomerId] = useState(null);
  const [draftError, setDraftError] = useState("");
  const [partyNotice, setPartyNotice] = useState("");
  const [modalState, setModalState] = useState({ destId: "", step: "closed" });
  const isLoaded =
    !authLoading && hasLoaded && loadedCustomerId === (customer?.id || null);
  const destination = publishedDestinations.find(
    (item) => item.id === destinationId
  );
  const planner = isPlannable(destination) ? destination.planner : null;
  // The popup is shown only when the package still points at offered hotels, transport and activities.
  const choices = useMemo(() => planner ? recommendations(planner).map(item => {
    const { issue, estimate, alternateDate } = reviewRecommendation(destination, item, rules);
    if (issue) return null;
    return { ...buildPackageDetails(destination, estimate, rules), alternateDate };
  }).filter(Boolean) : [], [destination, planner, rules]);
  const packageDetails = modalState.destId === destinationId ? choices[modalState.index] : null;
  const matchingTrip = !ownTransport && pickupCityId
    ? choices.find(choice => choice.originCityId === pickupCityId &&
        (!packageSelection || choice.hotel?.id === packageSelection.hotelId)) ||
      choices.find(choice => choice.originCityId === pickupCityId)
    : null;
  const showSidebar = Boolean(isLoaded && planner && choices.length);
  const previewTrip = index => setModalState({ destId: destinationId, step: "details", index });
  const showOrigins = () => setModalState({ destId: destinationId, step: "origins" });
  const effectiveModal = !choices.length || !isLoaded
    ? "closed"
    : modalState.destId === destinationId
      ? modalState.step
      : !isEditReturn && destinationId
        ? "ask"
        : "closed";
  // the banner follows the chosen destination (set in Admin > Content > Form)
  // A saved Plan Trip banner that is only a copy of the main/gallery photo is ignored.
  const photoKey = (value) => String(value?.url || value?.image || value || "").split("?")[0];
  const mainPhotos = [destination?.image, ...(destination?.gallery || [])].map(photoKey);
  const tripBanner = mainPhotos.includes(photoKey(destination?.tripBanner)) ? "" : destination?.tripBanner;
  const bannerUrl = tripBanner || (destination ? getDestinationBannerImage(destination) : DEFAULT_BANNER);
  const banner = { url: bannerUrl, isVideo: isVideoUrl(bannerUrl) };

  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;
    const accountId = customer?.id || null;

    const resetEmpty = () => {
      if (!active) return;
      setDestinationId(requestedDestination?.id || "");
      setDate("");
      setDateInput("");
      setDays("");
      setAdults(DEFAULT_TRIP.adults);
      setKids(DEFAULT_TRIP.kids);
      setKidAges([]);
      setTravelType(DEFAULT_TRIP.travelType);
      setBudget(DEFAULT_TRIP.budget);
      setActivities([]);
      setPackageSelection(null);
      setOwnTransport(false);
      setPickupCityId("");
      setPickupDetails(createEmptyPickup());
    };

    const restore = (savedTrip) => {
      if (!active) return;
      if (!isEditReturn || !savedTrip) {
        resetEmpty();
        return;
      }
      const availableCities = Array.isArray(rulesRef.current.pickupCities) && rulesRef.current.pickupCities.length
        ? rulesRef.current.pickupCities
        : DEFAULT_PLANNER_RULES.pickupCities;
      const savedPickup = savedTrip?.pickup;
      const restoredCityId = savedPickup?.cityId && availableCities.some((city) => city.id === savedPickup.cityId)
        ? savedPickup.cityId
        : "";
      setOwnTransport(false);
      setPickupCityId(restoredCityId);
      setPickupDetails(createEmptyPickup(savedPickup));

      const savedDestination = publishedDestinations.find(
        (item) =>
          item.id === savedTrip.destinationId ||
          item.slug === savedTrip.destination ||
          item.name.toLowerCase() === String(savedTrip.destination || "").toLowerCase()
      );
      const selectedDestination = requestedDestination || savedDestination;
      setDestinationId(selectedDestination?.id || "");
      const savedDate = typeof savedTrip.date === "string" ? savedTrip.date : "";
      setDate(savedDate);
      setDateInput(formatDateInput(savedDate));
      setDays(savedTrip.days ? String(savedTrip.days) : "");
      const savedAdults = Math.min(MAX_CUSTOM_TRAVELLERS, Math.max(1, Number(savedTrip.adults ?? savedTrip.travellers ?? 1) || 1));
      setAdults(String(savedAdults));
      setKids(String(savedTrip.kids ?? 0));
      setKidAges(Array.isArray(savedTrip.kidAges) ? savedTrip.kidAges.map(String) : []);
      const savedKids = Math.max(0, Number(savedTrip.kids) || 0);
      setTravelType(travelTypeForAdultCount(savedAdults, rulesRef.current.travelTypes || DEFAULT_PLANNER_RULES.travelTypes, savedKids)?.name || DEFAULT_TRIP.travelType);
      setBudget(savedTrip.budgetPreference || DEFAULT_TRIP.budget);
      setActivities(Array.isArray(savedTrip.activities) ? savedTrip.activities.map(String) : []);
      setPackageSelection(null);
    };

    if (!isEditReturn) {
      resetEmpty();
      setLoadedCustomerId(accountId);
      setHasLoaded(true);
      return () => { active = false; };
    }

    tripDraftService
      .get(customer?.id)
      .then(restore)
      .catch((cause) => {
        if (!active) return;
        setDraftError(cause.message || "Could not load your saved trip.");
        restore(tripDraftService.getLocal(customer?.id));
      })
      .finally(() => {
        if (active) {
          setLoadedCustomerId(accountId);
          setHasLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, [
    authLoading,
    customer?.id,
    isEditReturn,
    publishedDestinations,
    requestedDestination,
  ]);

  const budgetOptions = Array.isArray(rules.budgetTiers)
    ? rules.budgetTiers
    : DEFAULT_PLANNER_RULES.budgetTiers;
  const selectedBudget = budgetOptions.some((tier) => tier.label === budget)
    ? budget
    : budgetOptions.find((tier) => tier.label === DEFAULT_BUDGET)?.label ||
    budgetOptions[0]?.label ||
    "";
  const minDays = 1;
  const maxDays = Math.max(minDays, Number(planner?.maxDays) || minDays);
  const parsedDays = Number(days);
  const hasDays = days !== "" && Number.isInteger(parsedDays) && parsedDays >= minDays && parsedDays <= MAX_CUSTOM_TRIP_DAYS;
  const effectiveDays = hasDays ? String(parsedDays) : "";
  const travelTypeOptions = rules.travelTypes || DEFAULT_PLANNER_RULES.travelTypes;
  const kidsLimit = Math.max(0, Number(rules.maxKids) || 0);
  const effectiveKids = Math.min(MAX_CUSTOM_TRAVELLERS, Math.max(0, Number(kids) || 0));
  const requestedAdults = Math.max(1, Number(adults) || 1);
  const requestedType = travelTypeOptions.find((item) => item.name === travelType) ||
    travelTypeOptions[0];
  const familyType = travelTypeOptions.find((item) => item.name === "Family" && item.allowsKids) ||
    travelTypeOptions.find((item) => item.allowsKids);
  let effectiveType = requestedType;
  if (effectiveKids > 0 && !effectiveType?.allowsKids) effectiveType = familyType;
  const effectiveTravelType = effectiveType?.name || travelType;
  const effectiveAdults = Math.min(MAX_CUSTOM_TRAVELLERS, requestedAdults);
  const effectiveKidAges = Array.from({ length: effectiveKids }, (_, index) => {
    const age = kidAges[index] ?? "";
    return (rules.kidAgeBands || []).some((band) =>
      String(age).trim() !== "" && Number.isInteger(Number(age)) &&
      Number(age) >= band.minAge && Number(age) <= band.maxAge
    ) ? String(age) : "";
  });
  const pickupCities = useMemo(
    () => (Array.isArray(rules.pickupCities) && rules.pickupCities.length
      ? rules.pickupCities
      : DEFAULT_PLANNER_RULES.pickupCities),
    [rules.pickupCities]
  );
  const selectedPickupCity = pickupCities.find((city) => city.id === pickupCityId) || null;
  const pickup = useMemo(() => createEmptyPickup({
    ...pickupDetails,
    ownTransport,
    cityId: ownTransport ? "" : (selectedPickupCity?.id || ""),
    cityName: ownTransport ? "" : (selectedPickupCity?.name || ""),
  }), [pickupDetails, ownTransport, selectedPickupCity]);
  const pickupReady = Boolean(selectedPickupCity);
  const pickupCityOptions = useMemo(
    () => pickupCities.map((city) => ({
      value: city.id,
      label: city.state ? `${city.name}, ${city.state}` : city.name,
    })),
    [pickupCities]
  );
  const cityTransportCount = useMemo(() => {
    if (!planner || !selectedPickupCity || ownTransport) return null;
    const routes = (planner.transport || []).filter(
      (item) => item && item.active !== false && item.pickupId === selectedPickupCity.id
    );
    return routes.flatMap(transportOptions).length;
  }, [planner, selectedPickupCity, ownTransport]);

  const effectiveTravellers = effectiveAdults + effectiveKids;
  const choiceSelection = useMemo(() => ({
    budget: selectedBudget,
    days: hasDays ? Number(effectiveDays) : undefined,
    adults: effectiveAdults,
    kids: effectiveKids,
    kidAges: effectiveKidAges,
    travellers: effectiveTravellers,
    travelType: effectiveTravelType,
    rooms: hasDays && Number(effectiveDays) === 1 ? 0 : undefined,
    interests: [],
    hotel: null,
    transportOption: undefined,
    pickup,
  }), [selectedBudget, hasDays, effectiveDays, effectiveAdults, effectiveKids, effectiveKidAges, effectiveTravellers, effectiveTravelType, pickup]);
  const places = Array.isArray(planner?.places) ? planner.places : [];
  const availableActivityKeys = new Set(places.flatMap((place) => [activityKey(place),
    ...(place.activities || []).map((activity) => `${activityKey(place)}:${activity.id}`)]));
  const effectiveActivities = activities.filter((item) => availableActivityKeys.has(item));
  const selectedPlaces = places.filter((place) => effectiveActivities.includes(activityKey(place)) ||
    (place.activities || []).some((activity) => effectiveActivities.includes(`${activityKey(place)}:${activity.id}`)));
  const effectiveInterests = [...new Set(selectedPlaces.map((place) => place.interest).filter(Boolean))];
  const plannerSelection = useMemo(() => ({ ...choiceSelection, interests: effectiveInterests, activities: effectiveActivities }),
    [choiceSelection, effectiveInterests, effectiveActivities]);
  const costSelection = useMemo(() => (planner && hasDays) ? getTripSelection({ destination, planner, selection: plannerSelection, rules }) : null,
    [destination, planner, hasDays, plannerSelection, rules]);
  const effectiveBudget = selectedBudget;
  const budgetCap = getBudgetCap(effectiveBudget, rules);
  const minimumRooms = !hasDays || Number(effectiveDays) === 1 ? 0 : costSelection?.rooms || 1;
  const effectiveRooms = minimumRooms;
  const actualBreakdown = (costSelection && hasDays) ? getTripCostBreakdown(destination, {
    ...plannerSelection,
    hotel: costSelection.hotel.id,
    roomTypeId: costSelection.room.id,
    rooms: effectiveRooms,
    ...(costSelection.outbound ? { outbound: { transportOption: transportOptionKey(costSelection.outbound) } } : {}),
    ...(costSelection.returnLeg ? { return: { transportOption: transportOptionKey(costSelection.returnLeg) } } : {}),
  }, rules) : null;
  const finalEstimatedCost = actualBreakdown?.total ?? Infinity;
  const trip = {
    destinationId,
    destination: destination?.name || "",
    date,
    days: hasDays ? Number(effectiveDays) : undefined,
    travellers: effectiveTravellers,
    adults: effectiveAdults,
    kids: effectiveKids,
    kidAges: effectiveKidAges,
    travelType: effectiveTravelType,
    budget: effectiveBudget,
    budgetPreference: effectiveBudget,
    rooms: effectiveRooms,
    stay: packageSelection?.stayType || costSelection?.hotel?.type || "Hotel",
    transport: ownTransport ? "Any" : (packageSelection?.transport || "Any"),
    pickup,
    ...(packageSelection ? {
      hotel: { id: packageSelection.hotelId },
      ...(packageSelection.roomTypeId ? { roomTypeId: packageSelection.roomTypeId } : {}),
      ...(packageSelection.mealPlan ? { mealPlan: packageSelection.mealPlan } : {}),
      ...(packageSelection.outbound ? { outbound: { transportOption: packageSelection.outbound } } : {}),
      ...(packageSelection.return ? { return: { transportOption: packageSelection.return } } : {}),
      foodSelections: [],
    } : {}),
    interests: effectiveInterests,
    activities: effectiveActivities,
  };
  const tripSignature = JSON.stringify(trip);
  const hasRequiredFields = Boolean(planner && pickupReady && date && hasDays);
  const validation = hasRequiredFields
    ? checkTrip(destination, trip, rules)
    : { ok: false, message: destination ? "" : "Choose a destination to see available options." };
  const hasAffordableOptions =
    Boolean(planner) &&
    hasDays &&
    Boolean(costSelection) &&
    Number.isFinite(finalEstimatedCost) &&
    finalEstimatedCost <= budgetCap;
  const canSubmit = hasRequiredFields && hasAffordableOptions && validation.ok;
  const minDate = getMinDate(rules);
  const maxDate = getMaxDate(rules);
  const adultNumbers = Array.from({ length: 10 }, (_, index) => index + 1);
  const adultsOptions = adultNumbers.map((number) => ({
    value: String(number),
    label: `${number} Adult${number === 1 ? "" : "s"}`,
  }));
  const chooseAdults = (value) => {
    if (value !== "" && !/^\d+$/.test(String(value))) return;
    const count = Number(value);
    if (count > MAX_CUSTOM_TRAVELLERS) return;
    const keepsPartyType = ["Family", "Friends"].includes(travelType);
    const nextType = keepsPartyType ? null : travelTypeForAdultCount(count, travelTypeOptions, effectiveKids);
    if (!keepsPartyType && !nextType) return;
    setAdults(String(count));
    if (nextType && nextType.name !== effectiveTravelType) setTravelType(nextType.name);
  };
  const chooseDays = (value) => {
    if (value === "" || /^\d+$/.test(String(value))) {
      const count = Number(value);
      if (value === "" || (count >= minDays && count <= MAX_CUSTOM_TRIP_DAYS)) setDays(String(value));
    }
  };
  const chooseKids = (value) => {
    if (value !== "" && !/^\d+$/.test(String(value))) return;
    const count = Number(value || 0);
    if (count > MAX_CUSTOM_TRAVELLERS) return;
    setKids(String(value || 0));
    if (count > 0 && !effectiveType?.allowsKids) {
      const kidType = familyType || travelTypeOptions.find((type) => type.allowsKids);
      if (kidType) {
        setTravelType(kidType.name);
        setPartyNotice(rules.plannerMessages?.typeSwitch || "Travel type changed to a kid-friendly option.");
      }
    }
  };
  // Clicking "Add the recommendation" fills the form and stays on this page until the user taps Continue.
  const applyPackageToForm = (packageTrip) => {
    if (!packageTrip) return;
    const nextDestId = packageTrip.destinationId || destination?.id || "";
    const preferredCityId = packageTrip.pickup?.cityId || packageDetails?.originCityId || "";
    const validCityId = preferredCityId && pickupCities.some((city) => city.id === preferredCityId)
      ? preferredCityId
      : "";
    const nextOwn = false;
    const nextCityId = validCityId;
    setDestinationId(nextDestId);
    setOwnTransport(nextOwn);
    setPickupCityId(nextCityId);
    setPickupDetails((prev) => createEmptyPickup({ ...prev, ownTransport: nextOwn, cityId: nextCityId }));
    if (nextCityId) pickupCityStorage.set(nextCityId, customer?.id);
    setDate(packageTrip.date || "");
    setDateInput(formatDateInput(packageTrip.date || ""));
    setDays(packageTrip.days ? String(packageTrip.days) : "");
    setAdults(String(packageTrip.adults || 1));
    setKids(String(packageTrip.kids || 0));
    setKidAges([]);
    setTravelType(packageTrip.travelType || DEFAULT_TRIP.travelType);
    setBudget(packageTrip.budgetPreference || DEFAULT_TRIP.budget);
    setActivities(Array.isArray(packageTrip.activities) ? packageTrip.activities : []);
    setPackageSelection(packageTrip.hotel?.id ? {
      hotelId: packageTrip.hotel.id,
      stayType: packageTrip.stay || "",
      roomTypeId: packageTrip.roomTypeId || "",
      transport: packageTrip.transport || "Any",
      outbound: packageTrip.outbound?.transportOption || "",
      return: packageTrip.return?.transportOption || "",
      mealPlan: packageTrip.mealPlan || "",
    } : null);
    setPartyNotice("");
    setModalState({ ...modalState, destId: nextDestId, step: "closed" });
  };

  useEffect(() => {
    if (!isLoaded) return undefined;
    if (!isEditReturn && !destinationId && !date && !hasDays && !pickupCityId && !ownTransport) return undefined;
    const draft = JSON.parse(tripSignature);
    const savedDraft = tripDraftService.saveLocal(draft, customer?.id);
    const timer = window.setTimeout(() => {
      tripDraftService
        .sync(savedDraft, customer?.id)
        .then(() => setDraftError(""))
        .catch((cause) =>
          setDraftError(cause.message || "Could not save your trip draft.")
        );
    }, 250);
    return () => window.clearTimeout(timer);
  }, [customer?.id, isLoaded, isEditReturn, destinationId, date, hasDays, pickupCityId, ownTransport, tripSignature]);

  // how complete the form is (drives the progress bar)
  const progressSteps = [Boolean(destination), pickupReady, Boolean(date), hasDays, canSubmit];
  const progress = Math.round((progressSteps.filter(Boolean).length / progressSteps.length) * 100);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    if (!ownTransport && selectedPickupCity) {
      pickupCityStorage.set(selectedPickupCity.id, customer?.id);
    }
    const result = checkTrip(destination, trip, rules);
    if (!result.ok) {
      setDraftError(result.message);
      return;
    }
    try {
      await tripDraftService.set(trip, customer?.id);
      setDraftError("");
      navigate("/trip-options");
    } catch (cause) {
      setDraftError(cause.message || "Could not save your trip draft.");
    }
  };

  if (!isLoaded) {
    return (
      <main className="trip-plan-page">
        <p role="status">Loading your saved trip...</p>
      </main>
    );
  }

  return (
    <main className="trip-plan-page">
      {draftError && !/choose a hotel offered by this destination/i.test(draftError) && (
        <p role="alert" className="trip-draft-error">
          {draftError}
        </p>
      )}
      {rulesError && <p role="alert">{rulesError}</p>}

      <section className="trip-banner">
        {banner.isVideo ? (
          <video
            key={banner.url}
            className="trip-banner-media"
            src={banner.url}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              if (video.videoWidth && video.videoHeight) {
                video.closest(".trip-banner")?.style.setProperty("--banner-ratio", `${video.videoWidth} / ${video.videoHeight}`);
              }
            }}
          />
        ) : (
          <img key={banner.url} className="trip-banner-media" src={banner.url} alt="" onLoad={(event) => {
            const image = event.currentTarget;
            if (image.naturalWidth && image.naturalHeight) {
              image.closest(".trip-banner")?.style.setProperty("--banner-ratio", `${image.naturalWidth} / ${image.naturalHeight}`);
            }
          }} />
        )}
        <div className="trip-banner-shade" aria-hidden="true" />
        <div className="trip-plan-back">
          <BackButton to="/explore" tone="dark" useHistory />
        </div>
        <div className="trip-banner-stats" aria-label="Current trip overview">
          <span className="trip-tag"><FiMapPin />{destination?.name || "Choose a destination"}</span>
          <span className="trip-tag"><FiCalendar />{hasDays ? `${effectiveDays} day${effectiveDays === "1" ? "" : "s"}` : "Duration not set"} · {effectiveTravellers} traveller{effectiveTravellers === 1 ? "" : "s"}</span>
          <span className="trip-tag trip-tag-price"><FiTag />{hasRequiredFields && hasAffordableOptions ? `From ${formatCurrency(finalEstimatedCost)}` : "Built around your budget"}</span>
        </div>
      </section>

      <section className="trip-planner-section">
        <div className={`trip-planner-layout${showSidebar ? " has-mini-card" : ""}`}>
          {showSidebar && (matchingTrip ? (
            <RecommendedMiniCard destination={destination} pkg={matchingTrip} onOpen={() => previewTrip(choices.indexOf(matchingTrip))} />
          ) : (
            <StartingCities destination={destination} choices={choices} onChoose={previewTrip} onMore={showOrigins} />
          ))}
          <form className="trip-planner-card" onSubmit={handleSubmit}>
            <div className="planner-heading">
              <div>
                <span>01 — YOUR TRIP</span>
                <h2>Where do you want to go?</h2>
              </div>
              <p>Give us the basics and we'll handle the planning.</p>
            </div>
            <div className="planner-progress" aria-label={`Trip details ${progress}% complete`}>
              <div className="planner-progress-top">
                <span>{progress === 100 ? "All set — your trip is ready to build" : "Your trip is taking shape"}</span>
                <strong>{progress}%</strong>
              </div>
              <div className="planner-progress-bar"><span style={{ width: `${progress}%` }} /></div>
            </div>

            <div className="planner-grid">
              <div className="planner-field field-large">
                <span>Destination</span>
                <div className="input-wrap">
                  <FiMapPin />
                  <SearchSelect
                    value={destinationId}
                    onChange={(value) => {
                      setDestinationId(value);
                      setActivities([]);
                      setPackageSelection(null);
                      setModalState({ destId: value, step: "ask" });
                    }}
                    options={destinationOptions}
                    placeholder="Choose a destination"
                    className="trip-ss"
                  />
                </div>
              </div>

              <div className="planner-field field-large">
                <span>Starting from</span>
                <div className="input-wrap">
                      <FiMapPin />
                      <SearchSelect
                        value={pickupCityId}
                        onChange={(value) => {
                          if (value !== pickupCityId) setPackageSelection(null);
                          setPickupCityId(value);
                          setOwnTransport(false);
                          setPickupDetails((prev) => ({ ...prev, pointId: "" }));
                          pickupCityStorage.set(value, customer?.id);
                        }}
                        options={pickupCityOptions}
                        placeholder="Choose starting city"
                        className="trip-ss"
                      />
                    </div>
                {cityTransportCount !== null && selectedPickupCity && (
                  <small className={`pickup-availability-hint${cityTransportCount === 0 ? " is-empty" : ""}`}>
                    {cityTransportCount > 0
                      ? `${cityTransportCount} option${cityTransportCount === 1 ? "" : "s"} from ${selectedPickupCity.name}`
                      : `No transport from ${selectedPickupCity.name} yet. Choose another city.`}
                  </small>
                )}
              </div>

              <div className="planner-field">
                <span>Travel date</span>
                <div className="input-wrap">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="DD/MM/YY"
                    maxLength={8}
                    aria-label="Travel date, day/month/year"
                    value={dateInput}
                    onChange={(event) => {
                      const value = formatDateDigits(event.target.value);
                      setDateInput(value);
                      setDate(parseDateInput(value));
                    }}
                  />
                  <button
                    type="button"
                    className="planner-date-picker-button"
                    aria-label="Open calendar"
                    title="Open calendar"
                    onClick={() => {
                      const picker = calendarInputRef.current;
                      if (typeof picker?.showPicker === "function") picker.showPicker();
                      else picker?.click();
                    }}
                  >
                    <FiCalendar />
                  </button>
                  <input
                    ref={calendarInputRef}
                    className="planner-date-picker-native"
                    type="date"
                    value={date}
                    min={minDate}
                    max={maxDate}
                    aria-hidden="true"
                    tabIndex={-1}
                    onChange={(event) => {
                      setDate(event.target.value);
                      setDateInput(formatDateInput(event.target.value));
                    }}
                  />
                </div>
                <small className="planner-date-format">Date format: DD / MM / YY</small>
              </div>

              <div className="planner-field">
                <span>Duration</span>
                <div className="input-wrap">
                  <FiCalendar />
                  <SearchSelect
                    value={effectiveDays}
                    onChange={chooseDays}
                    options={Array.from(
                      { length: Math.max(0, maxDays - minDays + 1) },
                      (_, index) => minDays + index
                    ).map((value) => ({
                      value: String(value),
                      label: `${value} Days`,
                    }))}
                    disabled={!planner}
                    placeholder="Duration or type 1–365 days"
                    allowCustom
                    inputMode="numeric"
                    className="trip-ss"
                  />
                </div>
              </div>

              <div className="planner-field">
                <span>Adults</span>
                <div className="input-wrap">
                  <FiUsers />
                  <SearchSelect
                    value={String(effectiveAdults)}
                    onChange={chooseAdults}
                    options={adultsOptions}
                    disabled={!planner || !adultsOptions.length}
                    placeholder="Adults or type 1–100"
                    allowCustom
                    inputMode="numeric"
                    className="trip-ss"
                  />
                </div>
              </div>
              <div className="planner-field">
                <span>Kids</span>
                <div className="input-wrap">
                  <FiUsers />
                  <SearchSelect
                    value={String(effectiveKids)}
                    onChange={chooseKids}
                    options={Array.from({ length: kidsLimit + 1 }, (_, count) => ({
                      value: String(count),
                      label: `${count} Kid${count === 1 ? "" : "s"}`,
                    }))}
                    disabled={!planner}
                    placeholder="Kids or type 0–100"
                    allowCustom
                    inputMode="numeric"
                    className="trip-ss"
                  />
                </div>
              </div>
              {effectiveKidAges.map((age, index) => (
                <div className="planner-field" key={`kid-age-${index}`}>
                  <span>Kid {index + 1} age</span>
                  <div className="input-wrap">
                    <FiUsers />
                    <SearchSelect
                      value={age}
                      onChange={(value) => setKidAges((current) => {
                        const next = [...current];
                        next[index] = value;
                        return next;
                      })}
                      options={(rules.kidAgeBands || []).flatMap((band) =>
                        Array.from({ length: band.maxAge - band.minAge + 1 }, (_, offset) => {
                          const childAge = band.minAge + offset;
                          return {
                            value: String(childAge),
                            label: `${childAge} years (${band.label})`,
                          };
                        })
                      )}
                      placeholder="Choose age"
                      className="trip-ss"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="planner-divider" />
            <div className="planner-section-block">
              <span className="section-label">02 — WHO IS TRAVELLING?</span>
              <div className="travel-type-grid">
                {TRAVEL_TYPES.map(([type, text, TypeIcon]) => {
                  const typeRules = travelTypeOptions.find((item) => item.name === type);
                  const disabled = !typeRules ||
                    (effectiveKids > 0 && !typeRules.allowsKids);
                  return (
                  <button
                    type="button"
                    key={type}
                    className={`travel-type ${effectiveTravelType === type ? "active" : ""}`}
                    disabled={disabled}
                    title={effectiveKids > 0 && !typeRules?.allowsKids
                      ? rules.plannerMessages?.kidsType
                      : undefined}
                    onClick={() => {
                      setTravelType(type);
                      if (type === "Solo" || type === "Couple") setAdults(String(defaultAdultCountForTravelType(type)));
                      setPartyNotice("");
                    }}
                  >
                    <TypeIcon />
                    <strong>{type}</strong>
                    <span>{text}</span>
                  </button>
                  );
                })}
              </div>
            </div>

            <div className="planner-divider" />
            <div className="planner-section-block planner-budget-sticky">
              <span className="section-label">03 — YOUR BUDGET</span>
              <div className="option-row">
                {budgetOptions.map((item) => {
                  return (
                  <button
                    type="button"
                    key={item.label}
                    className={`option-pill ${effectiveBudget === item.label ? "active" : ""}`}
                    title={item.label}
                    aria-label={`Budget ${item.label}`}
                    onClick={() => setBudget(item.label)}
                  >
                    <span className="budget-label-full">{item.label}</span>
                    <span className="budget-label-compact" aria-hidden="true">{compactBudgetLabel(item.label)}</span>
                  </button>
                  );
                })}
              </div>
            </div>

            <div className="planner-divider" />

            {destination && !planner && (
              <p role="status" className="planner-message">
                Trip planning for {destination.name} is coming soon.
              </p>
            )}
            {partyNotice && <p role="status" className="planner-message">{partyNotice}</p>}
            {planner && !pickupReady && (
              <p role="status" className="planner-message">
                Choose your starting city.
              </p>
            )}
            {planner && hasDays && !hasAffordableOptions && (
              <p role="status" className="planner-message">
                This budget is too low for these trip details. Choose a higher budget.
              </p>
            )}
            {planner && hasRequiredFields && !validation.ok && validation.message && (
              <p role="status" className="planner-message">{validation.message}</p>
            )}

            <div className="trip-selection-summary">
              <div><small>Destination</small><strong>{destination?.name || "Not selected"}</strong></div>
              <div><small>Starting from</small><strong>{selectedPickupCity?.name || "Not selected"}</strong></div>
              <div><small>Duration</small><strong>{hasDays ? `${effectiveDays} Days` : "Not selected"}</strong></div>
              <div><small>Adults</small><strong>{effectiveAdults} adult{effectiveAdults === 1 ? "" : "s"}</strong></div>
              <div><small>Kids</small><strong>{effectiveKids} kid{effectiveKids === 1 ? "" : "s"}</strong></div>
            </div>

            <button type="submit" className="create-trip-button" disabled={!canSubmit}>
              <span>Continue</span>
              <FiNavigation />
            </button>
          </form>
        </div>
      </section>

      {["ask", "origins"].includes(effectiveModal) && destination && (
        <RecommendedPromptModal
          destination={destination}
          key={effectiveModal}
          choices={effectiveModal === "origins" ? choices : null}
          onChoose={previewTrip}
          onNo={() => setModalState({ destId: destinationId, step: "closed" })}
          onYes={showOrigins}
        />
      )}

      {effectiveModal === "details" && packageDetails && destination && (
        <RecommendedDetailsModal
          destination={destination}
          pkg={packageDetails}
          onClose={() => setModalState({ ...modalState, step: "closed" })}
          onBack={showOrigins}
          onAdd={() => applyPackageToForm(packageDetails.trip)}
        />
      )}
    </main>
  );
};

export default TripPlan;