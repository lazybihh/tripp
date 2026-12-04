// CreateTrip.jsx - Saved-trip review: trip loading and cost logic (useCreateTrip) plus the itinerary components.

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiCompass, FiNavigation, FiStar, FiArrowRight, FiHome, FiUsers, FiCalendar, FiClock, FiMapPin, FiHeart } from "react-icons/fi";

import "./CreateTrip.css";

import { useDestinations, destinationPath } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import { tripDraftService } from "../services/tripService";
import { optionalNumber } from "../../shared/migratePlaces.js";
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
  getSelectedCategorySlides,
} from "../services/createTripModel.js";

const addTripDays = (value, days = 0) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  date.setDate(date.getDate() + Math.max(0, Number(days) || 0));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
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
  const enabledTimeSlots = (rules.timeSlots || []).filter((slot) => slot.enabled);
  const timeSlot = enabledTimeSlots.find((slot) => slot.id === tripData?.timeOfDay) ||
    enabledTimeSlots[0];
  const partyText = describePartyText(adults, kids, kidAges);
  const categorySlides = useMemo(
    () => getSelectedCategorySlides(destination, tripData?.activities),
    [destination, tripData?.activities]
  );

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
    () => generateTripSchedule(destination, totalDays, interests, rules, timeSlot?.id, tripData?.activities,
      tripScheduleContext({ outbound: outboundLeg, returnLeg, ownTransport, tripData })),
    [destination, interests, rules, timeSlot?.id, totalDays, tripData, outboundLeg, returnLeg, ownTransport]
  );

  const tripSnapshot = buildTripSnapshot({
    tripData, adults, kids, kidAges, travellers, timeSlot, managedDestination, destination,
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

  const viewStay = () => {
    if (managedDestination) navigate(destinationPath(managedDestination));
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
    totalDays, adults, kids, kidAges, partyText, budgetText, travelType, stay, transport, timeSlot,
    interests, costBreakdown, totalBudget, withinBudget, overBudgetMessage, budgetBreakdown,
    ticketCost, itinerary, notes, currentDay, activeDay, setActiveDay, viewStay, continueToBooking,
    categorySlides,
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

  return (
    <main className="create-trip-page">
      {trip.draftError && <p role="alert" className="trip-draft-error">{trip.draftError}</p>}

      <TripHero
        destination={destination}
        categorySlides={trip.categorySlides}
        totalDays={trip.totalDays}
        date={tripData.date}
        partyText={trip.partyText}
        travelType={trip.travelType}
        budgetText={trip.budgetText}
        interests={trip.interests}
      />

      <section className="create-trip-content">
        <aside className="trip-left-column">
          <BudgetPanel
            budgetText={trip.budgetText}
            totalBudget={trip.totalBudget}
            costBreakdown={trip.costBreakdown}
            adults={trip.adults}
            kids={trip.kids}
            kidAges={trip.kidAges}
            withinBudget={trip.withinBudget}
            overBudgetMessage={trip.overBudgetMessage}
            budgetBreakdown={trip.budgetBreakdown}
          />
          <HotelPanel
            hotel={selectedHotel}
            destination={destination}
            stay={trip.stay}
            partyText={trip.partyText}
            onViewStay={trip.viewStay}
          />
          <ReviewChoicesPanel
            hotel={selectedHotel}
            ticket={selectedTicket}
            ticketCost={trip.ticketCost}
            totalDays={trip.totalDays}
            partyText={trip.partyText}
            pickup={tripData.pickup}
            roomTypeId={tripData.roomTypeId}
            rooms={tripData.rooms}
            mealPlan={tripData.mealPlan}
            foodSelections={tripData.foodSelections}
            outbound={trip.outboundLeg}
            returnLeg={trip.returnLeg}
            returnTicket={trip.selectedReturnTicket}
            onChangeOptions={() => navigate("/trip-options")}
            onChangeDetails={() => navigate("/trip-plan?edit=1")}
          />
          <details className="review-preferences"><summary>Trip preferences</summary><PreferencePanel
            stay={trip.stay}
            ticket={selectedTicket}
            transport={trip.transport}
            pickup={tripData.pickup}
          /></details>
        </aside>

        <div className="trip-right-column">
          <ItineraryHeader
            totalDays={trip.totalDays}
            destinationName={destination.name}
            interestCount={trip.interests.length}
          />
          {trip.interests.length > 0 && (
            <SelectedInterests interests={trip.interests} />
          )}
          <div className="trip-day-jump"><DaySelector
            itinerary={trip.itinerary}
            totalDays={trip.totalDays}
            activeDay={trip.activeDay}
            onSelect={trip.setActiveDay}
          /></div>
          {trip.currentDay ? <ActiveDayCard day={trip.currentDay} /> : <p className="trip-empty-state">No itinerary is available yet. Your trip details are saved.</p>}
          {trip.notes.filter((note) => note.type !== "day1").map(({ type, text }, index) => (
            <p role={type === "warning" ? "alert" : "status"} className={type === "warning" ? "trip-draft-error" : undefined} key={`${index}-${text}`}>{text}</p>
          ))}
          <SaveTripSection
            destinationName={destination.name}
            withinBudget={trip.withinBudget}
            onContinue={trip.continueToBooking}
          />
        </div>
      </section>
      <div className="review-bottom-bar"><span><small>Trip total</small><strong>{formatCurrency(trip.totalBudget)}</strong></span><button type="button" disabled={!trip.withinBudget} onClick={trip.continueToBooking}>Continue to booking <FiArrowRight /></button></div>
    </main>
  );
};

export default CreateTrip;

// BudgetPanel.jsx — planned budget total and cost breakdown card on the review page.

const BREAKDOWN_ROWS = [
  ["stay", "Hotel / Stay", "Actual cost"],
  ["transportOutbound", "Transport · Going", "Actual cost"],
  ["transportReturn", "Transport · Return", "Actual cost"],
  ["food", "Food", "Actual cost"],
  ["activities", "Activities", "Selected interests"],
];

function BudgetPanel({
  budgetText, totalBudget, costBreakdown, adults, kids, kidAges, withinBudget, overBudgetMessage, budgetBreakdown,
}) {
  return (
    <div className="trip-panel budget-panel">
      <div className="panel-heading">
        <div>
          <span>YOUR BUDGET</span>
          <h2>{budgetText}</h2>
        </div>
        <div className="panel-logo">
          <FiNavigation />
        </div>
      </div>

      <div className="budget-total">
        <small>Planned trip budget</small>
        <strong>{formatCurrency(totalBudget)}</strong>
      </div>

      {costBreakdown && (
        <div className="budget-row">
          <div>
            <span>Adult share</span>
            <small>{adults} adult{adults === 1 ? "" : "s"}</small>
          </div>
          <strong>{formatCurrency(costBreakdown.adults)}</strong>
        </div>
      )}
      {kids > 0 && costBreakdown && (
        <div className="budget-row">
          <div>
            <span>Kids' share</span>
            <small>{kids} kid{kids === 1 ? "" : "s"} · age {kidAges.join(", ")}</small>
          </div>
          <strong>{formatCurrency(costBreakdown.kids)}</strong>
        </div>
      )}
      {!withinBudget && (
        <p role="alert" className="trip-draft-error">
          {overBudgetMessage}
        </p>
      )}

      <div className="budget-list">
        {BREAKDOWN_ROWS.map(([key, label, note]) => (
          <div className="budget-row" key={key}>
            <div>
              <span>{label}</span>
              <small>{note}</small>
            </div>
            <strong>{formatCurrency(budgetBreakdown[key])}</strong>
          </div>
        ))}
        {budgetBreakdown.doorPickup > 0 && (
          <div className="budget-row">
            <div>
              <span>Door pickup</span>
              <small>Going + return</small>
            </div>
            <strong>{formatCurrency(budgetBreakdown.doorPickup)}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

// ChoicesAndPreferences.jsx — "YOUR CHOICES" and "TRIP PREFERENCES" cards in the review page's left column.

function ReviewChoicesPanel({ hotel, ticket, ticketCost, returnTicket, pickup, roomTypeId, rooms, mealPlan, foodSelections = [], outbound, returnLeg, totalDays, partyText, onChangeOptions, onChangeDetails }) {
  const room = (hotel.rooms || []).find((item) => item.id === roomTypeId);
  const foodNames = foodSelectionNames(hotel, foodSelections);
  const ownTransport = Boolean(pickup?.ownTransport);
  const hasDoor = !ownTransport && (ticket?.pickupType === "door" || returnTicket?.pickupType === "door") && Boolean(pickup?.address?.line);
  return (
    <div className="trip-panel review-choices-panel">
      <div className="panel-top-line">
        <span>YOUR CHOICES</span>
        <FiNavigation />
      </div>
      {(ownTransport || pickup?.cityName) && (
        <div className="review-choice">
          <small>Pickup</small>
          <strong>{ownTransport ? "Own travel" : `From ${pickup.cityName}`}</strong>
          {ownTransport && <span>You&apos;re arranging your own intercity transport.</span>}
          {hasDoor && (
            <span>
              {[pickup.address.line, pickup.address.landmark, pickup.address.pincode ? `PIN ${pickup.address.pincode}` : ""].filter(Boolean).join(" · ")}
              {pickup.contactPhone ? ` · ${pickup.contactPhone}` : ""}
            </span>
          )}
        </div>
      )}
      <div className="review-choice">
        <small>Stay</small>
        <strong>{hotel.name}</strong>
        <span>
          {"★".repeat(hotel.stars)} · {hotel.type} · {Number(totalDays) === 1 ? "No overnight stay" : `${rooms || 1} × ${room?.label || "room"}`} · {totalDays} days · {partyText}
        </span>
      </div>
      <div className="review-choice"><small>Meals</small><strong>{mealPlan || hotel.mealPlan || "Room only"}</strong><span>{foodNames.length ? foodNames.join(", ") : "No extra food selections"}</span></div>
      <div className="review-choice"><small>Going</small><strong>{ownTransport ? "Own travel" : (ticket ? ticketLabel(ticket) : "Not selected")}</strong>{!ownTransport && <span>{outbound?.date ? formatTripDate(outbound.date) : "Date not set"} · {outbound?.departTime || ticket?.departTime || "Time not listed"} → {outbound?.arriveTime || ticket?.arriveTime || "Time not listed"}{(optionalNumber(outbound?.arriveDayOffset) ?? 0) > 0 ? ` · arrives ${formatTripDate(addTripDays(outbound.date, outbound.arriveDayOffset))}` : ""} · {formatCurrency(optionalNumber(outbound?.price) ?? optionalNumber(ticket?.price) ?? 0)} / traveller{(outbound?.reportPoint || ticket?.reportPoint) ? ` · Report at ${outbound?.reportPoint || ticket?.reportPoint}` : ""}</span>}</div>
      <div className="review-choice"><small>Return</small><strong>{ownTransport ? "Own travel" : (returnTicket ? ticketLabel(returnTicket) : "Not selected")}</strong>{!ownTransport && <span>{returnLeg?.date ? formatTripDate(returnLeg.date) : "Date not set"} · {returnLeg?.departTime || returnTicket?.returnDepartTime || returnTicket?.departTime || "Time not listed"} → {returnLeg?.arriveTime || returnTicket?.returnArriveTime || returnTicket?.arriveTime || "Time not listed"}{(optionalNumber(returnLeg?.arriveDayOffset) ?? 0) > 0 ? ` · arrives ${formatTripDate(addTripDays(returnLeg.date, returnLeg.arriveDayOffset))}` : ""} · {formatCurrency(optionalNumber(returnLeg?.price) ?? optionalNumber(returnTicket?.returnPrice) ?? optionalNumber(returnTicket?.price) ?? 0)} / traveller{(returnLeg?.reportPoint || returnTicket?.returnReportPoint) ? ` · Report at ${returnLeg?.reportPoint || returnTicket?.returnReportPoint}` : ""}</span>}</div>
      <button type="button" className="review-change-button" onClick={onChangeOptions}>
        Change
      </button>
      <button type="button" className="review-change-link" onClick={onChangeDetails}>
        Change
      </button>
    </div>
  );
}

function PreferencePanel({ stay, ticket, transport, pickup }) {
  return (
    <div className="trip-panel preference-panel">
      <div className="panel-top-line">
        <span>TRIP PREFERENCES</span>
        <FiCompass />
      </div>
      <div className="preference-list">
        {(pickup?.ownTransport || pickup?.cityName) && (
          <div>
            <small>Starting from</small>
            <strong>{pickup.ownTransport ? "Own travel" : pickup.cityName}</strong>
          </div>
        )}
        <div>
          <small>Stay</small>
          <strong>{stay}</strong>
        </div>
        <div>
          <small>Transport</small>
          <strong>{pickup?.ownTransport ? "Own travel" : (ticket ? ticketLabel(ticket) : transport)}</strong>
        </div>
      </div>
    </div>
  );
}

// HotelGallery.jsx — photo gallery of one hotel on the "Review your trip" page.

// Photo gallery of one hotel (own state, so it resets when another hotel is chosen)
function HotelGallery({ hotel, fallback }) {
  const photos = hotelImages(hotel);
  const [index, setIndex] = useState(0);
  const list = photos.length ? photos : [fallback];
  const current = list[Math.min(index, list.length - 1)];
  return (
    <div className="hotel-gallery">
      <div className="hotel-image">
        <img src={current} alt={hotel.name} onError={(e) => { e.currentTarget.src = fallback; }} />
        <span className="hotel-rating"><FiStar />{hotel.rating}</span>
        <span className="hotel-price-tag">{hotel.price}<small> / person / day</small></span>
      </div>
      {list.length > 1 && (
        <div className="hotel-thumbs">
          {list.map((src, i) => (
            <button type="button" key={src} className={i === index ? "active" : ""} onClick={() => setIndex(i)} aria-label={`Photo ${i + 1}`}>
              <img src={src} alt="" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// HotelPanel.jsx — "YOUR STAY" card with the chosen hotel on the review page.

function HotelPanel({ hotel, destination, stay, partyText, onViewStay }) {
  return (
    <div className="trip-panel hotel-panel">
      <div className="panel-top-line">
        <span>YOUR STAY</span>
        <FiHome />
      </div>

      <HotelGallery key={hotel.id} hotel={hotel} fallback={FALLBACK_HOTEL_IMAGE} />

      <div className="hotel-content">
        <div className="hotel-title-row">
          <div>
            <h3>{hotel.name}</h3>
            <p>
              {"★".repeat(hotel.stars)} {hotel.stars} Star {hotel.type}
              {" • "}
              {destination.name}
            </p>
          </div>
          <div className="hotel-small-rating">
            <FiStar />
            {hotel.rating}
          </div>
        </div>

        <div className="hotel-meta">
          <span>
            <FiHome />
            {stay === "Any" ? "Flexible stay" : stay}
          </span>
          <span>
            <FiUsers />
            {partyText}
          </span>
        </div>

        <div className="hotel-bottom">
          <div>
            <small>From</small>
            <strong>{hotel.price}</strong>
            <span>/ person / day</span>
          </div>
          <button type="button" onClick={onViewStay}>
            View stay
            <FiArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}

// ItineraryPanels.jsx — itinerary header, interests, day picker, active day and the Booking button (right column).

const pad = (day) => String(day).padStart(2, "0");

function ItineraryHeader({ totalDays, destinationName, interestCount }) {
  return (
    <div className="itinerary-header">
      <div>
        <span>YOUR ITINERARY</span>
        <h2>{totalDays} days in {destinationName}</h2>
        <p>A personalized plan based on your budget, interests and travel style.</p>
      </div>
      <div className="itinerary-interest-count">
        <strong>{interestCount}</strong>
        <span>
          selected
          <br />
          interests
        </span>
      </div>
    </div>
  );
}

function SelectedInterests({ interests }) {
  return (
    <div className="selected-interests">
      <span>Your interests</span>
      <div>
        {interests.map((interest) => (
          <span key={interest} className="interest-tag">{interest}</span>
        ))}
      </div>
    </div>
  );
}

function DaySelector({ itinerary, totalDays, activeDay, onSelect }) {
  return (
    <div className="day-selector">
      <div className="day-selector-header">
        <span>DAY BY DAY</span>
        <small>{totalDays} days planned</small>
      </div>
      <div className="day-list">
        {itinerary.map((item) => (
          <button
            type="button"
            key={item.day}
            className={activeDay === item.day ? "active" : ""}
            onClick={() => onSelect(item.day)}
          >
            <small>DAY</small>
            <strong>{pad(item.day)}</strong>
          </button>
        ))}
      </div>
    </div>
  );
}

function ActiveDayCard({ day }) {
  return (
    <div className="active-day-card">
      <div className="active-day-top">
        <div>
          <span>DAY {pad(day.day)}</span>
          <h2>{day.title}</h2>
        </div>
        <div className="day-place-count">
          <FiMapPin />
          <span>{day.activityCount} activities</span>
        </div>
      </div>

      {day.note && <p role="status">{day.note}</p>}

      <div className="schedule">
        <div className="schedule-heading">
          <div>
            <span>SUGGESTED FLOW</span>
            <h3>Your day at a glance</h3>
          </div>
          <FiClock />
        </div>

        {day.schedule.map((item, itemIndex) => {
          const Icon = item.icon || FiMapPin;
          return (
            <div className="schedule-row" key={`${item.time}-${itemIndex}`}>
              <div className="schedule-time">{item.time}</div>
              <div className="schedule-icon">
                <Icon />
              </div>
              <div className="schedule-content">
                <span>{item.title}</span>
                <p>{item.text}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SaveTripSection({ destinationName, withinBudget, onContinue }) {
  return (
    <div className="save-trip-section">
      <div>
        <span>READY TO GO?</span>
        <h2>Your {destinationName} trip is ready.</h2>
        <p>You can edit your preferences anytime.</p>
      </div>
      <button type="button" className="booking-button" disabled={!withinBudget} onClick={onContinue}>
        <FiCalendar />
        <span>Booking</span>
        <FiArrowRight />
      </button>
    </div>
  );
}

// TripHero.jsx — hero image and "YOUR TRIP" summary card at the top of the review page.

function TripHero({ destination, categorySlides = [], totalDays, date, partyText, travelType, budgetText, interests = [] }) {
  const slides = categorySlides.length ? categorySlides : [{ category: destination.name, image: destination.image || destination.images?.[0] || FALLBACK_PLACE_IMAGE }];
  const [activeSlide, setActiveSlide] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return undefined;
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % slides.length), 5000);
    return () => window.clearInterval(timer);
  }, [slides.length]);
  const slide = slides[activeSlide % slides.length];
  return <section className="create-trip-hero"><div className="hero-image-box"><img key={slide.image} src={slide.image} alt={`${slide.category || destination.name} in ${destination.name}`} onError={(e) => { e.currentTarget.src = destination.image || FALLBACK_PLACE_IMAGE; }} /><div className="hero-image-overlay"/><div className="hero-image-content"><span>{destination.country || destination.name}</span><h1>Review your trip</h1><p>{destination.name} · {totalDays}-day personalised journey</p><div className="review-hero-chips">{[formatTripDate(date), `${totalDays} days`, partyText, travelType, budgetText].map((text)=><span key={text}>{text}</span>)}</div>{interests.length>0&&<div className="review-hero-interests">{interests.map((name)=><span key={name}>{name}</span>)}</div>}</div>{slides.length>1&&<div className="review-hero-controls" aria-label="Destination photos">{slides.map((item,index)=><button type="button" key={`${item.category}-${index}`} className={index===activeSlide?"active":""} onClick={()=>setActiveSlide(index)} aria-label={`Show ${item.category} photo`} aria-pressed={index===activeSlide}/>)}</div>}</div></section>;
}
