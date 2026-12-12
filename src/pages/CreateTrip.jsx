// CreateTrip.jsx - Saved-trip review: trip loading and cost logic (useCreateTrip) plus the review page components.

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiCompass, FiStar, FiArrowRight, FiMapPin, FiCheck, FiEdit2, FiX, FiImage, FiChevronLeft, FiChevronRight, FiUsers, FiCreditCard, FiTag, FiCalendar, FiClock, FiNavigation } from "react-icons/fi";

import "./CreateTrip.css";

import { useDestinations, getDestinationBannerImage, DEFAULT_DESTINATION_BANNER_URL } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import { tripDraftService } from "../services/tripService";
import { optionalNumber } from "../../shared/migratePlaces.js";
import { describeBeds, roomBeds } from "../../shared/planner/beds.js";
import { useAuth } from "../context/AuthContext";
import {
  generateTripSchedule,
  tripScheduleContext,
  getBudgetCap,
  getPartyUnits,
  getTripCostBreakdown,
  foodSelectionNames,
  isPlannable,
  hotelImages,
  transportForPickup,
  transportOptionKey,
  transportOptions,
} from "../services/plannerService.js";
import { describePartyText, formatTripDate } from "../services/format";
import BackButton from "../components/BackButton";
import {
  buildTripSnapshot,
  findManagedDestination,
  pickSelectedHotel,
  pickStayHotels,
  toPlannableDestination,
  formatCurrency,
  ticketLabel,
  FALLBACK_HOTEL_IMAGE,
  FALLBACK_PLACE_IMAGE,
} from "../services/createTripModel.js";

const addTripDays = (value, days = 0) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  date.setDate(date.getDate() + Math.max(0, Number(days) || 0));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

// "8 Dec" for the day tabs (empty when the trip has no start date)
const shortDate = (value, offset = 0) => {
  const text = addTripDays(value, offset);
  const date = new Date(`${text}T00:00:00`);
  return !text || Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

function useCreateTrip() {
  const navigate = useNavigate();
  const { publishedDestinations } = useDestinations();
  const { customer, loading: authLoading } = useAuth();

  const [tripData, setTripData] = useState(null);
  const [activeDay, setActiveDay] = useState(1);
  const [draftError, setDraftError] = useState("");

  // load the saved trip (back to the planner when there is none)
  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;
    tripDraftService.get(customer?.id)
      .then((savedTrip) => {
        if (!active) return;
        if (!savedTrip) {
          navigate("/trip-plan");
          return;
        }
        setTripData(savedTrip);
        setActiveDay(1);
      })
      .catch((cause) => {
        if (!active) return;
        setDraftError(cause.message || "Could not load your saved trip.");
        const localTrip = tripDraftService.getLocal(customer?.id);
        if (localTrip) {
          setTripData(localTrip);
          setActiveDay(1);
        } else {
          navigate("/trip-plan");
        }
      });
    return () => { active = false; };
  }, [authLoading, customer?.id, navigate]);

  const { rules } = usePlannerRules();
  const managedDestination = findManagedDestination(publishedDestinations, tripData);
  const destination = useMemo(() => {
    if (!isPlannable(managedDestination)) return null;
    return toPlannableDestination(managedDestination);
  }, [managedDestination]);

  const totalDays = Math.max(1, Number(tripData?.days || 1));
  const adults = Math.max(1, Number(tripData?.adults ?? tripData?.travellers) || 1);
  const kids = Math.max(0, Number(tripData?.kids) || 0);
  const travellers = adults + kids;
  const kidAges = Array.isArray(tripData?.kidAges) ? tripData.kidAges : [];

  const budgetText = tripData?.budget || "₹25,000 – ₹50,000";
  const interests = useMemo(
    () => (Array.isArray(tripData?.interests) ? tripData.interests : []),
    [tripData]
  );
  const travelType = tripData?.travelType || "Solo";
  const stay = tripData?.stay || "Any";
  const transport = tripData?.transport || "Any";
  const partyText = describePartyText(adults, kids, kidAges);

  const stayHotels = useMemo(() => pickStayHotels(destination, stay), [destination, stay]);
  const wantedHotelId = tripData?.hotel?.id || tripData?.hotel;
  const selectedHotel = useMemo(
    () => pickSelectedHotel(stayHotels, wantedHotelId),
    [stayHotels, wantedHotelId]
  );

  const pickup = tripData?.pickup || null;
  const ownTransport = Boolean(pickup?.ownTransport);
  const pickupCityId = ownTransport ? "" : String(pickup?.cityId || "");

  // every ticket class of the transport the customer chose in the form
  const ticketOptions = useMemo(() => {
    const items = transportForPickup(destination?.planner?.transport || [], pickupCityId, ownTransport);
    return items
      .filter((item) => (!item.direction || ["both", "checkin"].includes(item.direction)) && (transport === "Any" || item.mode === transport || item.id === transport || item.name === transport))
      .flatMap(transportOptions);
  }, [destination, transport, pickupCityId, ownTransport]);
  const returnTicketOptions = useMemo(
    () => transportForPickup(destination?.planner?.transport || [], pickupCityId, ownTransport)
      .filter((item) => !item.direction || ["both", "checkout"].includes(item.direction))
      .flatMap(transportOptions),
    [destination, pickupCityId, ownTransport]
  );
  const ticketCost = (option) => {
    const unit = optionalNumber(option.price) ?? 0;
    const party = getPartyUnits({ adults, kids, kidAges }, rules);
    return unit * (party?.totalUnits ?? 0);
  };
  const cheapestTicket = ticketOptions.reduce(
    (best, option) => (!best || ticketCost(option) < ticketCost(best) ? option : best), null
  );
  const selectedTicket = ownTransport
    ? null
    : ticketOptions.find((option) => transportOptionKey(option) === (tripData?.outbound?.transportOption || tripData?.transportOption)) || cheapestTicket;
  const selectedTicketKey = selectedTicket ? transportOptionKey(selectedTicket) : undefined;
  const selectedReturnTicket = ownTransport
    ? null
    : returnTicketOptions.find((option) => transportOptionKey(option) === tripData?.return?.transportOption) ||
      returnTicketOptions.find((option) => transportOptionKey(option) === selectedTicketKey) ||
      [...returnTicketOptions].sort((a, b) => (optionalNumber(a.returnPrice) ?? optionalNumber(a.price) ?? 0) - (optionalNumber(b.returnPrice) ?? optionalNumber(b.price) ?? 0))[0] || null;
  const selectedReturnTicketKey = selectedReturnTicket ? transportOptionKey(selectedReturnTicket) : "";
  const outboundLeg = selectedTicket ? {
    transportOption: selectedTicketKey, date: tripData?.date, name: selectedTicket.name, mode: selectedTicket.mode,
    className: selectedTicket.className, departTime: selectedTicket.departTime || "", arriveTime: selectedTicket.arriveTime || "",
    arriveDayOffset: optionalNumber(selectedTicket.arriveDayOffset) ?? 0, price: optionalNumber(selectedTicket.price) ?? 0,
    ...(tripData?.outbound || {}),
    transportOption: selectedTicketKey,
    name: selectedTicket.name,
    mode: selectedTicket.mode,
    className: selectedTicket.className || "",
    reportPoint: selectedTicket.reportPoint || "",
    departTime: selectedTicket.departTime || "",
    arriveTime: selectedTicket.arriveTime || "",
    arriveDayOffset: optionalNumber(selectedTicket.arriveDayOffset) ?? 0,
    price: optionalNumber(selectedTicket.price) ?? 0,
  } : tripData?.outbound || null;
  const returnLeg = selectedReturnTicket ? {
    transportOption: selectedReturnTicketKey, date: addTripDays(tripData?.date, totalDays - 1),
    name: selectedReturnTicket.name, mode: selectedReturnTicket.mode, className: selectedReturnTicket.className,
    departTime: selectedReturnTicket.returnDepartTime || selectedReturnTicket.departTime || "",
    arriveTime: selectedReturnTicket.returnArriveTime || selectedReturnTicket.arriveTime || "",
    arriveDayOffset: optionalNumber(selectedReturnTicket.returnArriveDayOffset) ?? 0,
    price: optionalNumber(selectedReturnTicket.returnPrice) ?? optionalNumber(selectedReturnTicket.price) ?? 0,
    ...(tripData?.return || {}),
    transportOption: selectedReturnTicketKey,
    name: selectedReturnTicket.name,
    mode: selectedReturnTicket.mode,
    className: selectedReturnTicket.className || "",
    reportPoint: selectedReturnTicket.returnReportPoint || "",
    departTime: selectedReturnTicket.returnDepartTime || selectedReturnTicket.departTime || "",
    arriveTime: selectedReturnTicket.returnArriveTime || selectedReturnTicket.arriveTime || "",
    arriveDayOffset: optionalNumber(selectedReturnTicket.returnArriveDayOffset) ?? 0,
    price: optionalNumber(selectedReturnTicket.returnPrice) ?? optionalNumber(selectedReturnTicket.price) ?? 0,
  } : tripData?.return || null;

  const costBreakdown = destination
    ? getTripCostBreakdown(
        destination,
        {
          ...tripData,
          days: totalDays,
          travellers,
          stay,
          transport,
          interests,
          hotel: selectedHotel?.id,
          roomTypeId: tripData?.roomTypeId,
          rooms: tripData?.rooms,
          mealPlan: tripData?.mealPlan,
          foodSelections: tripData?.foodSelections,
          outbound: ownTransport ? undefined : (outboundLeg || { transportOption: selectedTicketKey }),
          return: ownTransport ? undefined : (returnLeg || { transportOption: selectedReturnTicketKey }),
          transportOption: ownTransport ? "" : selectedTicketKey,
        },
        rules
      )
    : null;
  const totalBudget = costBreakdown?.total || 0;
  const budgetCap = getBudgetCap(tripData?.budget || tripData?.budgetPreference, rules);
  const withinBudget = Boolean(costBreakdown && totalBudget <= budgetCap);
  const overBudgetMessage = rules.plannerMessages?.overBudget;
  const budgetBreakdown = {
    stay: costBreakdown?.stay || 0,
    transportOutbound: costBreakdown?.transportOutbound || 0,
    transportReturn: costBreakdown?.transportReturn || 0,
    doorPickup: costBreakdown?.doorPickup || 0,
    food: costBreakdown?.food || 0,
    activities: costBreakdown?.activities || 0,
  };

  // The real tickets (or own transport) decide when Day 1 starts and when the last day ends.
  const { days: itinerary, unscheduled, notes } = useMemo(
    () => generateTripSchedule(destination, totalDays, interests, rules, tripData?.activities || [],
      tripScheduleContext({ outbound: outboundLeg, returnLeg, ownTransport, tripData })),
    [destination, interests, rules, totalDays, tripData, outboundLeg, returnLeg, ownTransport]
  );

  const tripSnapshot = buildTripSnapshot({
    tripData, adults, kids, kidAges, travellers, managedDestination, destination,
    selectedHotel, selectedTicket, selectedTicketKey, selectedReturnTicketKey, outboundLeg, returnLeg, ticketCost, totalBudget, itinerary, unscheduled,
  });
  const tripSnapshotJson = JSON.stringify(tripSnapshot);

  // keep the saved draft in step with what the page shows
  useEffect(() => {
    if (!tripSnapshotJson || tripSnapshotJson === JSON.stringify(tripData)) return;
    tripDraftService.set(JSON.parse(tripSnapshotJson), customer?.id)
      .then(() => setDraftError(""))
      .catch((cause) => setDraftError(cause.message || "Could not save your trip draft."));
  }, [customer?.id, tripData, tripSnapshotJson]);

  const currentDay = itinerary.find((item) => item.day === activeDay) || itinerary[0];

  // "View stay" / "View place" open a photo viewer on this page instead of leaving it.
  const [viewer, setViewer] = useState(null);
  const closeViewer = () => setViewer(null);
  const viewStay = () => {
    const photos = hotelImages(selectedHotel);
    setViewer({ title: selectedHotel?.name || "Stay", subtitle: "Your stay", photos: photos.length ? photos : [FALLBACK_HOTEL_IMAGE], fallback: FALLBACK_HOTEL_IMAGE });
  };
  const viewPlace = (item) => {
    const place = (destination?.planner?.places || []).find((entry) => String(entry.id || entry.name || "") === item.placeId);
    const photos = [...new Set([place?.image, ...(Array.isArray(place?.images) ? place.images : []), item.image]
      .filter((src) => typeof src === "string" && src.trim()))];
    setViewer({ title: item.title, subtitle: place?.interest || "Place", photos: photos.length ? photos : [FALLBACK_PLACE_IMAGE], fallback: FALLBACK_PLACE_IMAGE });
  };

  const continueToBooking = async () => {
    if (!withinBudget) return;
    try {
      await tripDraftService.set(tripSnapshot || tripData, customer?.id);
      setDraftError("");
      navigate("/booking-summary");
    } catch (cause) {
      setDraftError(cause.message || "Could not save your trip draft.");
      navigate("/booking-summary");
    }
  };

  return {
    tripData, draftError, destination, selectedHotel, selectedTicket, selectedReturnTicket, outboundLeg, returnLeg,
    totalDays, adults, kids, kidAges, partyText, budgetText, travelType, stay, transport,
    interests, costBreakdown, totalBudget, withinBudget, overBudgetMessage, budgetBreakdown,
    ticketCost, itinerary, notes, currentDay, activeDay, setActiveDay, viewStay, viewPlace, continueToBooking,
    budgetCap, viewer, closeViewer,
  };
}

const CreateTrip = () => {
  const navigate = useNavigate();
  const trip = useCreateTrip();
  const { tripData, destination, selectedHotel, selectedTicket } = trip;

  if (!tripData) {
    return (
      <main className="create-trip-loading">
        <div>
          <FiCompass />
          <h2>Creating your trip...</h2>
          <p>Preparing your personalized itinerary.</p>
        </div>
      </main>
    );
  }
  if (!destination || !selectedHotel) {
    return (
      <main className="create-trip-loading">
        <div>
          <FiCompass />
          <h2>This trip is no longer available</h2>
          <p>Choose a published destination with an active planner.</p>
          <button type="button" onClick={() => navigate("/trip-plan")}>
            Choose a destination
          </button>
        </div>
      </main>
    );
  }

  const goToOptions = () => navigate("/trip-options");
  const goToDetails = () => navigate("/trip-plan?edit=1");

  // Notes for a single day are shown inside that day; only trip-wide notes are left for the days card.
  const tripNotes = trip.notes.filter(({ type }) => type !== "day1" && type !== "day");

  // The return leg's date is an existing value; it is only shown as the end of the date range when it is set.
  // TODO(ask): confirm that `returnLeg.date` is the right "end date" to show next to the start date.
  const dateText = trip.returnLeg?.date && trip.returnLeg.date !== tripData.date
    ? `${formatTripDate(tripData.date)} – ${formatTripDate(trip.returnLeg.date)}`
    : formatTripDate(tripData.date);

  return (
    <main className="create-trip-page">
      {trip.draftError && <p role="alert" className="create-trip-alert create-trip-wrap">{trip.draftError}</p>}

      <TripHeader
        destination={destination}
        totalDays={trip.totalDays}
        dateText={dateText}
        partyText={trip.partyText}
        travelType={trip.travelType}
        budgetText={trip.budgetText}
        totalBudget={trip.totalBudget}
        interests={trip.interests}
        onEditDetails={goToDetails}
      />

      <div className="create-trip-wrap create-trip-layout">
        <section className="create-trip-main" aria-labelledby="create-trip-picked-title">
          <h2 id="create-trip-picked-title" className="create-trip-section-title">What you picked</h2>

          <GettingThereCard
            pickup={tripData.pickup}
            ticket={selectedTicket}
            returnTicket={trip.selectedReturnTicket}
            outbound={trip.outboundLeg}
            returnLeg={trip.returnLeg}
            onChangeTransport={goToOptions}
            onChangeStart={goToDetails}
          />

          <StayCard
            hotel={selectedHotel}
            totalDays={trip.totalDays}
            partyText={trip.partyText}
            roomTypeId={tripData.roomTypeId}
            rooms={tripData.rooms}
            mealPlan={tripData.mealPlan}
            foodSelections={tripData.foodSelections}
            onViewStay={trip.viewStay}
            onChange={goToOptions}
          />

          <DaysCard
            itinerary={trip.itinerary}
            activeDay={trip.activeDay}
            currentDay={trip.currentDay}
            notes={tripNotes}
            onSelectDay={trip.setActiveDay}
            onViewPlace={trip.viewPlace}
            startDate={tripData.date}
          />

          <PreferencesDetails
            stay={trip.stay}
            ticket={selectedTicket}
            transport={trip.transport}
            pickup={tripData.pickup}
          />
        </section>

        <aside className="create-trip-side" aria-labelledby="create-trip-price-title">
          <section className="create-trip-card create-trip-price">
            <h2 id="create-trip-price-title" className="create-trip-card-title">Price summary</h2>
            <PriceBody trip={trip} />
            <OverBudgetNote trip={trip} />
            <button
              type="button"
              className="create-trip-btn create-trip-btn-primary create-trip-price-cta"
              disabled={!trip.withinBudget}
              onClick={trip.continueToBooking}
            >
              Continue to booking
              <FiArrowRight aria-hidden="true" />
            </button>
          </section>
        </aside>
      </div>

      <MobileBar trip={trip} />
      {trip.viewer && <PhotoViewer key={trip.viewer.title} viewer={trip.viewer} onClose={trip.closeViewer} />}
    </main>
  );
};

export default CreateTrip;

const pad = (day) => String(day).padStart(2, "0");
const daysLabel = (count) => `${count} day${Number(count) === 1 ? "" : "s"}`;

/* ------------------------------------------------------------------ */
/* Header: "trip pass" card (tablet and desktop) and compact strip (phones) */
/* ------------------------------------------------------------------ */

const STEPS = [
  ["Details", "done"],
  ["Choose", "done"],
  ["Review", "current"],
];

function TripHeader({ destination, totalDays, dateText, partyText, travelType, budgetText, totalBudget, interests, onEditDetails }) {
  const total = formatCurrency(totalBudget);
  const heroImage = getDestinationBannerImage(destination);
  const tiles = [
    [FiUsers, "Travellers", partyText],
    [FiCompass, "Travel style", travelType],
    [FiCreditCard, "Budget", budgetText],
    [FiTag, "Trip total", total],
  ];
  return (
    <>
      <header className="create-trip-hero">
        <img
          className="create-trip-hero-img"
          src={heroImage}
          alt={`${destination.name} banner`}
          onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = DEFAULT_DESTINATION_BANNER_URL; }}
        />
        <div className="create-trip-hero-shade" aria-hidden="true" />
        <div className="create-trip-wrap create-trip-hero-inner">
          <div className="back-row"><BackButton to="/trip-options" tone="dark" /></div>
          <div className="create-trip-hero-top">
            <ol className="create-trip-steps" aria-label="Progress">
              {STEPS.map(([label, state]) => (
                <li key={label} className={`is-${state}`} aria-current={state === "current" ? "step" : undefined}>
                  <span className="create-trip-step-dot" aria-hidden="true">{state === "done" ? <FiCheck /> : null}</span>
                  {label}
                </li>
              ))}
            </ol>
            <button type="button" className="create-trip-glass" onClick={onEditDetails}>
              <FiEdit2 aria-hidden="true" />
              Edit details
            </button>
          </div>

          <p className="create-trip-kicker"><FiCompass aria-hidden="true" /> STEP 3 OF 3 · REVIEW</p>
          <h1>Review your trip to <em>{destination.name}</em></h1>
          <ul className="create-trip-facts" aria-label="Trip at a glance">
            <li><FiCalendar aria-hidden="true" />{dateText}</li>
            <li><FiClock aria-hidden="true" />{daysLabel(totalDays)}</li>
            <li><FiUsers aria-hidden="true" />{partyText}</li>
          </ul>
        </div>
      </header>

      <section className="create-trip-wrap create-trip-summary" aria-label="Trip summary">
        <dl className="create-trip-tiles">
          {tiles.map(([Icon, label, value]) => (
            <div key={label} className={`create-trip-tile${label === "Trip total" ? " is-total" : ""}`}>
              <span className="create-trip-tile-icon" aria-hidden="true"><Icon /></span>
              <div>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            </div>
          ))}
        </dl>
        {interests.length > 0 && (
          <div className="create-trip-interests">
            <span>Your interests</span>
            <ul className="create-trip-tags" aria-label="Your interests">
              {interests.map((interest) => <li key={interest}>{interest}</li>)}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* What you picked                                                      */
/* ------------------------------------------------------------------ */

function CardHead({ id, title, children }) {
  return (
    <div className="create-trip-card-head">
      <h3 id={id} className="create-trip-card-title">{title}</h3>
      {children}
    </div>
  );
}

function ChangeButton({ onClick, label }) {
  return (
    <button type="button" className="create-trip-change" onClick={onClick} aria-label={label}>
      Change
    </button>
  );
}

// Same values and fallbacks as the old "Going" / "Return" rows.
function legSummary(leg, ticket, isReturn) {
  const departFallback = isReturn ? (ticket?.returnDepartTime || ticket?.departTime) : ticket?.departTime;
  const arriveFallback = isReturn ? (ticket?.returnArriveTime || ticket?.arriveTime) : ticket?.arriveTime;
  const priceFallback = isReturn
    ? (optionalNumber(ticket?.returnPrice) ?? optionalNumber(ticket?.price))
    : optionalNumber(ticket?.price);
  const reportFallback = isReturn ? ticket?.returnReportPoint : ticket?.reportPoint;
  const offset = optionalNumber(leg?.arriveDayOffset) ?? 0;
  return {
    date: leg?.date ? formatTripDate(leg.date) : "Date not set",
    depart: leg?.departTime || departFallback || "Time not listed",
    arrive: leg?.arriveTime || arriveFallback || "Time not listed",
    arrivesOn: offset > 0 ? formatTripDate(addTripDays(leg.date, leg.arriveDayOffset)) : "",
    price: optionalNumber(leg?.price) ?? priceFallback ?? 0,
    reportPoint: leg?.reportPoint || reportFallback || "",
  };
}

function LegRow({ label, ticket, leg, isReturn }) {
  const info = legSummary(leg, ticket, isReturn);
  return (
    <div className="create-trip-leg">
      <small className="create-trip-label">{label}</small>
      <strong className="create-trip-leg-name">{ticket ? ticketLabel(ticket) : "Not selected"}</strong>
      <p className="create-trip-leg-when">
        <span>{info.date}</span>
        <span>{info.depart} → {info.arrive}</span>
      </p>
      <ul className="create-trip-chips">
        {info.arrivesOn && <li>arrives {info.arrivesOn}</li>}
        <li>{formatCurrency(info.price)} / traveller</li>
        {info.reportPoint && <li>Report at {info.reportPoint}</li>}
      </ul>
    </div>
  );
}

function GettingThereCard({ pickup, ticket, returnTicket, outbound, returnLeg, onChangeTransport, onChangeStart }) {
  const ownTransport = Boolean(pickup?.ownTransport);
  const hasDoor = !ownTransport && (ticket?.pickupType === "door" || returnTicket?.pickupType === "door") && Boolean(pickup?.address?.line);
  const hasPickup = ownTransport || Boolean(pickup?.cityName);
  return (
    <article className="create-trip-card" aria-labelledby="create-trip-transport-title">
      <CardHead id="create-trip-transport-title" title="Getting there">
        {/* Own transport has no tickets to change on the options page. */}
        {!ownTransport && <ChangeButton onClick={onChangeTransport} label="Change transport" />}
      </CardHead>

      {hasPickup && (
        <div className="create-trip-pickup">
          <div>
            <small className="create-trip-label">Pickup</small>
            <strong>{ownTransport ? "Own travel" : `From ${pickup.cityName}`}</strong>
            {ownTransport && <p>You&apos;re arranging your own intercity transport.</p>}
            {hasDoor && (
              <p>
                {[pickup.address.line, pickup.address.landmark, pickup.address.pincode ? `PIN ${pickup.address.pincode}` : ""].filter(Boolean).join(" · ")}
                {pickup.contactPhone ? ` · ${pickup.contactPhone}` : ""}
              </p>
            )}
          </div>
          {/* TODO(ask): the starting city is edited on the details page, so this one Change goes there. */}
          <ChangeButton onClick={onChangeStart} label="Change starting city" />
        </div>
      )}

      {!ownTransport && (
        <div className="create-trip-legs">
          <LegRow label="Going" ticket={ticket} leg={outbound} isReturn={false} />
          <LegRow label="Return" ticket={returnTicket} leg={returnLeg} isReturn />
        </div>
      )}
    </article>
  );
}

// Photo gallery of one hotel (own state, so it resets when another hotel is chosen). Nothing moves on its own.
function HotelGallery({ hotel, fallback }) {
  const photos = hotelImages(hotel);
  const [index, setIndex] = useState(0);
  const list = photos.length ? photos : [fallback];
  const current = list[Math.min(index, list.length - 1)];
  return (
    <div className="create-trip-gallery">
      <img
        className="create-trip-photo"
        src={current}
        alt={hotel.name}
        onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallback; }}
      />
      {list.length > 1 && (
        <div className="create-trip-thumbs">
          {list.map((src, i) => (
            <button
              type="button"
              key={src}
              className={i === index ? "is-active" : ""}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              aria-label={`Photo ${i + 1}`}
            >
              <img src={src} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function StayCard({ hotel, totalDays, partyText, roomTypeId, rooms, mealPlan, foodSelections = [], onViewStay, onChange }) {
  const room = (hotel.rooms || []).find((item) => item.id === roomTypeId);
  const foodNames = foodSelectionNames(hotel, foodSelections);
  return (
    <article className="create-trip-card" aria-labelledby="create-trip-stay-title">
      <CardHead id="create-trip-stay-title" title="Stay">
        <ChangeButton onClick={onChange} label="Change stay" />
      </CardHead>

      <div className="create-trip-stay">
        <HotelGallery key={hotel.id} hotel={hotel} fallback={FALLBACK_HOTEL_IMAGE} />

        <div className="create-trip-stay-info">
          <h4>{hotel.name}</h4>
          <ul className="create-trip-chips">
            {hotel.stars ? <li aria-label={`${hotel.stars} Star`}>{"★".repeat(hotel.stars)}</li> : null}
            <li>{hotel.type}</li>
            {/* TODO(ask): hotel rating and per-person price were shown by the old Your stay card, so they are kept. */}
            {hotel.rating ? <li><FiStar aria-hidden="true" />{hotel.rating}</li> : null}
            <li>{Number(totalDays) === 1 ? "No overnight stay" : `${rooms || 1} × ${room?.label || "room"}`}</li>
            {room && <li>{describeBeds(roomBeds(room))}</li>}
            <li>{daysLabel(totalDays)}</li>
            <li>{partyText}</li>
          </ul>

          <div className="create-trip-meals">
            <small className="create-trip-label">Meals</small>
            <strong>{mealPlan || hotel.mealPlan || "Room only"}</strong>
            <span>{foodNames.length ? foodNames.join(", ") : "No extra food selections"}</span>
          </div>

          <div className="create-trip-stay-foot">
            <p className="create-trip-from">
              <small>From</small>
              <strong>{hotel.price}</strong>
              <span>/ person / day</span>
            </p>
            <button type="button" className="create-trip-btn create-trip-btn-outline" onClick={onViewStay} aria-label={`View photos of ${hotel.name}`}>
              <FiImage aria-hidden="true" />
              View stay
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Your days                                                            */
/* ------------------------------------------------------------------ */

function DaySelector({ itinerary, activeDay, onSelect, startDate }) {
  return (
    <nav className="create-trip-day-tabs" aria-label="Choose a day">
      {itinerary.map((item) => {
        const date = shortDate(startDate, item.day - 1);
        return (
          <button
            type="button"
            key={item.day}
            className={activeDay === item.day ? "is-active" : ""}
            aria-current={activeDay === item.day ? "true" : undefined}
            onClick={() => onSelect(item.day)}
          >
            <strong>Day {item.day}</strong>
            {date && <small>{date}</small>}
          </button>
        );
      })}
    </nav>
  );
}

// A place row: name, a short list of what you will do there, and a button to see its photo.
function PlaceStop({ item, onViewPlace }) {
  const hasActivities = item.activities.length > 0;
  return (
    <div className="create-trip-place">
      {item.image && (
        <button type="button" className="create-trip-place-thumb" onClick={() => onViewPlace(item)} aria-label={`View photo of ${item.title}`}>
          <img src={item.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.parentElement.hidden = true; }} />
        </button>
      )}
      <div className="create-trip-place-body">
        <div className="create-trip-place-head">
          <strong>{item.title}</strong>
          <button type="button" className="create-trip-view" onClick={() => onViewPlace(item)} aria-label={`View photo of ${item.title}`}>
            <FiImage aria-hidden="true" />
            View place
          </button>
        </div>
        {hasActivities ? (
          <>
            <ul className="create-trip-acts" aria-label={`Activities at ${item.title}`}>
              {item.activities.map((activity) => (
                <li key={activity.id || activity.name}>
                  <span>{activity.name}</span>
                  {activity.costPerPerson > 0 && <small>{formatCurrency(activity.costPerPerson)} / person</small>}
                </li>
              ))}
            </ul>
            {item.entryCostPerPerson > 0 && <p className="create-trip-entry">Entry {formatCurrency(item.entryCostPerPerson)} / person</p>}
          </>
        ) : (
          <>
            <ul className="create-trip-acts" aria-label={`Visit at ${item.title}`}>
              <li className="is-visit-only">
                <span>{item.entryCostPerPerson > 0 ? "Entry fee" : "Visit only"}</span>
                {item.entryCostPerPerson > 0 ? <small>{formatCurrency(item.entryCostPerPerson)} / person</small> : <small>Free</small>}
              </li>
            </ul>
            {item.description && <p className="create-trip-place-line">{item.description}</p>}
          </>
        )}
      </div>
    </div>
  );
}

function ActiveDayCard({ day, onViewPlace }) {
  return (
    <div className="create-trip-day">
      <div className="create-trip-day-head">
        <h4>{day.title}</h4>
        <span className="create-trip-day-count"><FiMapPin aria-hidden="true" />{day.activityCount} {day.activityCount === 1 ? "place" : "places"}</span>
      </div>

      {day.note && <p role="status" className="create-trip-note">{day.note}</p>}

      {day.schedule.length > 0 && (
        <>
          <h5 className="create-trip-glance">Your day at a glance</h5>
          <ol className="create-trip-timeline">
            {day.schedule.map((item, itemIndex) => {
              const Icon = item.icon || FiMapPin;
              const isPlace = Boolean(item.placeId);
              return (
                <li key={`${item.time}-${itemIndex}`} className={isPlace ? "is-place" : ""}>
                  <time className="create-trip-time">{item.time}</time>
                  <span className="create-trip-dot" aria-hidden="true"><Icon /></span>
                  {isPlace ? (
                    <PlaceStop item={item} onViewPlace={onViewPlace} />
                  ) : (
                    <div className="create-trip-timeline-body">
                      <strong>{item.title}</strong>
                      <p>{item.text}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

function DaysCard({ itinerary, activeDay, currentDay, notes, onSelectDay, onViewPlace, startDate }) {
  return (
    <section className="create-trip-card" aria-labelledby="create-trip-days-title">
      {/* TODO(ask): no Change button here, because it is not clear which page edits the interests behind the days. */}
      <CardHead id="create-trip-days-title" title="Your days" />
      {currentDay ? (
        <>
          <DaySelector itinerary={itinerary} activeDay={activeDay} onSelect={onSelectDay} startDate={startDate} />
          <ActiveDayCard day={currentDay} onViewPlace={onViewPlace} />
        </>
      ) : (
        <p className="create-trip-empty">No itinerary is available yet. Your trip details are saved.</p>
      )}
      {notes.map(({ type, text }, index) => (
        <p role="status" className="create-trip-note" key={`${type}-${index}-${text}`}>{text}</p>
      ))}
    </section>
  );
}

// Only what cards above do not already show: the stay preference, and the transport preference when no ticket or own travel is shown.
function PreferencesDetails({ stay, ticket, transport, pickup }) {
  const showTransport = !pickup?.ownTransport && !ticket;
  return (
    <details className="create-trip-prefs">
      <summary>Trip preferences</summary>
      <dl className="create-trip-prefs-list">
        <div>
          <dt>Stay</dt>
          <dd>{stay}</dd>
        </div>
        {showTransport && (
          <div>
            <dt>Transport</dt>
            <dd>{transport}</dd>
          </div>
        )}
      </dl>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* Photo viewer (View stay / View place)                                */
/* ------------------------------------------------------------------ */

function PhotoViewer({ viewer, onClose }) {
  const [index, setIndex] = useState(0);
  const closeRef = useRef(null);
  const { photos, fallback } = viewer;
  const count = photos.length;
  const go = (step) => setIndex((current) => (current + step + count) % count);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && count > 1) go(1);
      if (event.key === "ArrowLeft" && count > 1) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="create-trip-viewer" role="dialog" aria-modal="true" aria-label={`${viewer.title} photos`} onClick={onClose}>
      <div className="create-trip-viewer-card" onClick={(event) => event.stopPropagation()}>
        <div className="create-trip-viewer-head">
          <div>
            <small>{viewer.subtitle}</small>
            <h3>{viewer.title}</h3>
          </div>
          <button type="button" ref={closeRef} className="create-trip-icon-btn" onClick={onClose} aria-label="Close photos">
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="create-trip-viewer-stage">
          <img
            src={photos[index]}
            alt={`${viewer.title}, photo ${index + 1} of ${count}`}
            onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = fallback; }}
          />
          {count > 1 && (
            <>
              <button type="button" className="create-trip-viewer-nav is-prev" onClick={() => go(-1)} aria-label="Previous photo"><FiChevronLeft aria-hidden="true" /></button>
              <button type="button" className="create-trip-viewer-nav is-next" onClick={() => go(1)} aria-label="Next photo"><FiChevronRight aria-hidden="true" /></button>
              <span className="create-trip-viewer-count">{index + 1} / {count}</span>
            </>
          )}
        </div>

        {count > 1 && (
          <div className="create-trip-thumbs create-trip-viewer-thumbs">
            {photos.map((src, i) => (
              <button type="button" key={src} className={i === index ? "is-active" : ""} aria-pressed={i === index} onClick={() => setIndex(i)} aria-label={`Photo ${i + 1}`}>
                <img src={src} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Price summary                                                        */
/* ------------------------------------------------------------------ */

const BREAKDOWN_ROWS = [
  ["stay", "Hotel / Stay", "Actual cost"],
  ["transportOutbound", "Transport · Going", "Actual cost"],
  ["transportReturn", "Transport · Return", "Actual cost"],
  ["food", "Food", "Actual cost"],
  ["activities", "Activities", "Selected interests"],
];

function PriceRow({ label, note, amount }) {
  return (
    <div className="create-trip-row">
      <dt><span>{label}</span><small>{note}</small></dt>
      <dd>{formatCurrency(amount)}</dd>
    </div>
  );
}

function PriceRows({ costBreakdown, adults, kids, kidAges, budgetBreakdown }) {
  if (!costBreakdown) return null;
  return (
    <>
      <dl className="create-trip-rows">
        <PriceRow label="Adult share" note={`${adults} adult${adults === 1 ? "" : "s"}`} amount={costBreakdown.adults} />
        {kids > 0 && (
          <PriceRow label="Kids' share" note={`${kids} kid${kids === 1 ? "" : "s"} · age ${kidAges.join(", ")}`} amount={costBreakdown.kids} />
        )}
      </dl>
      <dl className="create-trip-rows">
        {BREAKDOWN_ROWS.map(([key, label, note]) => (
          <PriceRow key={key} label={label} note={note} amount={budgetBreakdown[key]} />
        ))}
        {budgetBreakdown.doorPickup > 0 && (
          <PriceRow label="Door pickup" note="Going + return" amount={budgetBreakdown.doorPickup} />
        )}
      </dl>
    </>
  );
}

// Trip total against the chosen budget range. Hidden when the range has no readable upper limit.
function BudgetBar({ totalBudget, budgetCap, budgetText, withinBudget }) {
  if (!Number.isFinite(budgetCap) || budgetCap <= 0) return null;
  const ratio = Math.round((Number(totalBudget) / budgetCap) * 1000) / 10;
  const fill = Number.isFinite(ratio) ? Math.min(100, Math.max(0, ratio)) : 0;
  return (
    <div className="create-trip-bar-wrap">
      <div
        className={`create-trip-meter${withinBudget ? "" : " is-over"}`}
        role="progressbar"
        aria-label="Trip total against budget"
        aria-valuemin={0}
        aria-valuemax={budgetCap}
        aria-valuenow={Math.min(Number(totalBudget), budgetCap)}
        aria-valuetext={`${formatCurrency(totalBudget)}, budget ${budgetText}`}
      >
        <span style={{ width: `${fill}%` }} />
      </div>
      <small>{budgetText}</small>
    </div>
  );
}

function PriceBody({ trip }) {
  return (
    <>
      <div className="create-trip-total">
        <small>Trip total</small>
        <strong>{formatCurrency(trip.totalBudget)}</strong>
      </div>
      <BudgetBar
        totalBudget={trip.totalBudget}
        budgetCap={trip.budgetCap}
        budgetText={trip.budgetText}
        withinBudget={trip.withinBudget}
      />
      <PriceRows
        costBreakdown={trip.costBreakdown}
        adults={trip.adults}
        kids={trip.kids}
        kidAges={trip.kidAges}
        budgetBreakdown={trip.budgetBreakdown}
      />
    </>
  );
}

function OverBudgetNote({ trip }) {
  if (trip.withinBudget || !trip.overBudgetMessage) return null;
  return <p role="alert" className="create-trip-over">{trip.overBudgetMessage}</p>;
}

/* ------------------------------------------------------------------ */
/* Phones: sticky bottom bar and breakdown sheet                        */
/* ------------------------------------------------------------------ */

function BreakdownSheet({ open, onClose, trip }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="create-trip-sheet"
      aria-labelledby="create-trip-sheet-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="create-trip-sheet-body">
        <div className="create-trip-card-head">
          <h2 id="create-trip-sheet-title" className="create-trip-card-title">Price summary</h2>
          <button type="button" className="create-trip-icon-btn" onClick={onClose} aria-label="Close">
            <FiX aria-hidden="true" />
          </button>
        </div>
        <PriceBody trip={trip} />
        <OverBudgetNote trip={trip} />
      </div>
    </dialog>
  );
}

function MobileBar({ trip }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <>
      <div className="create-trip-bottom-bar">
        <div className="create-trip-bottom-total">
          <small>Trip total</small>
          <strong>{formatCurrency(trip.totalBudget)}</strong>
          <button type="button" className="create-trip-link" onClick={() => setSheetOpen(true)}>View breakdown</button>
        </div>
        <button
          type="button"
          className="create-trip-btn create-trip-btn-primary"
          disabled={!trip.withinBudget}
          onClick={trip.continueToBooking}
        >
          Continue to booking
          <FiArrowRight aria-hidden="true" />
        </button>
      </div>
      <BreakdownSheet open={sheetOpen} onClose={() => setSheetOpen(false)} trip={trip} />
    </>
  );
}