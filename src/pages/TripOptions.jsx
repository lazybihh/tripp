// TripOptions.jsx - Stay and ticket selection: option/budget logic (useTripOptions) plus the option components.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  FiAlertCircle, FiArrowRight, FiCalendar, FiCheck, FiChevronLeft, FiChevronRight, FiClock, FiCoffee, FiCompass,
  FiHome, FiLock, FiMaximize2, FiX, FiMapPin, FiMinus, FiMoon, FiNavigation, FiPlus, FiSearch, FiSliders, FiStar, FiSun,
  FiSunrise, FiSunset, FiTag, FiUsers,
} from "react-icons/fi";
import { FaBed, FaBus, FaCar, FaPlane, FaShip, FaTrain } from "react-icons/fa";

import "./TripOptions.css";

import BackButton from "../components/BackButton";

import { DEFAULT_DESTINATION_BANNER_URL, getDestinationBannerImage, useDestinations } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import { useAuth } from "../context/AuthContext";
import { tripDraftService } from "../services/tripService";
import {
  getBudgetCap,
  getCheapestTripSelection,
  generateTripSchedule,
  tripScheduleContext,
  getHotelRoomTypes,
  getMaxDate,
  getMinDate,
  getPackageEstimate,
  getPartyUnits,
  hotelMealMenu,
  mealPlanOf,
  mealsCoveredOf,
  dietForFoodSelections,
  getTripCostBreakdown,
  isBudgetTierAvailable,
  isPlannable,
  hotelImages,
  hotelStars,
  STAR_LEVELS,
  transportForPickup,
  transportOptionKey,
  transportOptions,
  normalizeBestTime,
} from "../services/plannerService.js";
import { describePartyText, formatTripDate } from "../services/format";
import { optionalNumber, resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";
import { activityQuote, ticketQuote } from "../../shared/planner/tickets.js";
import {
  bedPlaces, bestRoomSetup, describeBeds, hotelBedPolicy, roomBeds, roomGuestLimit, roomQuote, roomsForParty,
} from "../../shared/planner/beds.js";
import {
  createEmptyPickup,
  findManagedDestination,
  toPlannableDestination,
  FALLBACK_HOTEL_IMAGE,
} from "../services/createTripModel.js";

const DEFAULT_BUDGET = "₹10,000 – ₹25,000";
const OWN_PICKUP = "__own__";

// Rounds to whole units; differs from createTripModel.js formatCurrency, so it stays local.
import { currencySymbol } from "../services/siteSettings.js";
const formatCurrency = (value) =>
  `${currencySymbol()}${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;
const optionFare = (ticket, isReturn = false) => optionalNumber(isReturn ? ticket?.returnPrice : ticket?.price) ?? optionalNumber(ticket?.price) ?? 0;
// The saved diet when it is still valid for this hotel, else Veg (the first generated item).
const dietSelectionFor = (hotel, selected = [], rules) => {
  const menu = hotelMealMenu(hotel, rules);
  if (!menu.length) return [];
  const ids = Array.isArray(selected) ? selected : [];
  const valid = menu.filter((item) => ids.includes(item.id)).map((item) => item.id);
  return valid.length ? valid : [menu[0].id];
};

const datePlusDays = (value, offset) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  date.setDate(date.getDate() + (optionalNumber(offset) ?? 0));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const ticketMatchesDate = (ticket, isoDate) => {
  if (!isoDate) return true;
  if (Array.isArray(ticket?.availableDates) && ticket.availableDates.length > 0) {
    return ticket.availableDates.includes(isoDate);
  }
  if (Array.isArray(ticket?.daysOfWeek) && ticket.daysOfWeek.length > 0) {
    const parsed = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return true;
    return ticket.daysOfWeek.includes(parsed.getDay());
  }
  return true;
};

const nearestDateForTicket = (ticket, baseIsoDate, minIsoDate, maxIsoDate) => {
  if (!baseIsoDate) return "";
  // Exact dates can be months away, so read them directly instead of only looking 14 days around.
  const available = Array.isArray(ticket?.availableDates) ? ticket.availableDates : [];
  if (available.length) {
    const distance = (iso) => Math.abs(new Date(`${iso}T00:00:00`) - new Date(`${baseIsoDate}T00:00:00`));
    const nearest = available
      .filter((iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso) &&
        (!minIsoDate || iso >= minIsoDate) && (!maxIsoDate || iso <= maxIsoDate))
      .sort((first, second) => distance(first) - distance(second))[0];
    if (nearest) return nearest;
  }
  for (let delta = 1; delta <= 14; delta += 1) {
    for (const sign of [1, -1]) {
      const candidate = datePlusDays(baseIsoDate, delta * sign);
      if (minIsoDate && candidate < minIsoDate) continue;
      if (maxIsoDate && candidate > maxIsoDate) continue;
      if (ticketMatchesDate(ticket, candidate)) return candidate;
    }
  }
  return "";
};

// The budget tier label to show: the saved one when it exists in the rules, else the first tier.
const resolveBudgetPreference = (tripData, budgetTiers) => {
  const requestedBudget = tripData?.budgetPreference || tripData?.budget || DEFAULT_BUDGET;
  return budgetTiers.some((tier) => tier.label === requestedBudget)
    ? requestedBudget
    : budgetTiers[0]?.label || requestedBudget;
};

function useTripOptions() {
  const navigate = useNavigate();
  const { publishedDestinations } = useDestinations();
  const { customer, loading: authLoading } = useAuth();
  const { rules } = usePlannerRules();
  const [tripData, setTripData] = useState(null);
  const [selectedHotelId, setSelectedHotelId] = useState("");
  const [selectedTicketKey, setSelectedTicketKey] = useState("");
  const [selectedReturnKey, setSelectedReturnKey] = useState("");
  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState("");
  // null means "add the beds the group needs". A number means the traveller picked the count.
  const [extraBedsChoice, setExtraBedsChoice] = useState(null);
  const [roomsCount, setRoomsCount] = useState(0);
  const [foodSelections, setFoodSelections] = useState(null);
  const [pickupState, setPickupState] = useState(null);
  const [pickupTouched, setPickupTouched] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;
    tripDraftService
      .get(customer?.id)
      .then((savedTrip) => {
        if (!active) return;
        if (!savedTrip) {
          navigate("/trip-plan");
          return;
        }
        setTripData(savedTrip);
      })
      .catch((cause) => {
        if (!active) return;
        setDraftError(cause.message || "Could not load your saved trip.");
        const localTrip = tripDraftService.getLocal(customer?.id);
        if (localTrip) setTripData(localTrip);
        else navigate("/trip-plan");
      });
    return () => {
      active = false;
    };
  }, [authLoading, customer?.id, navigate]);

  const managedDestination = findManagedDestination(publishedDestinations, tripData);
  const destination = useMemo(() => {
    if (!isPlannable(managedDestination)) return null;
    return toPlannableDestination(managedDestination);
  }, [managedDestination]);

  useEffect(() => {
    if (tripData && !isPlannable(managedDestination)) navigate("/trip-plan");
  }, [managedDestination, navigate, tripData]);

  const hotels = useMemo(
    () => destination?.planner?.hotels || [],
    [destination]
  );
  const budgetTiers = Array.isArray(rules.budgetTiers) ? rules.budgetTiers : [];
  const budgetPreference = resolveBudgetPreference(tripData, budgetTiers);
  const adults = Math.max(1, Number(tripData?.adults ?? tripData?.travellers) || 1);
  const kids = Math.max(0, Number(tripData?.kids) || 0);
  const kidAges = Array.isArray(tripData?.kidAges) ? tripData.kidAges : [];
  const partyLabel = describePartyText(adults, kids, kidAges);
  const pickupCities = useMemo(
    () => (Array.isArray(rules.pickupCities) ? rules.pickupCities : []),
    [rules.pickupCities]
  );
  const pickup = useMemo(() => {
    const base = createEmptyPickup(pickupState || tripData?.pickup);
    const matchedCity = pickupCities.find((city) => city.id === base.cityId);
    return {
      ...base,
      cityName: base.ownTransport ? "" : (base.cityName || matchedCity?.name || ""),
      contactPhone: base.contactPhone || customer?.phone || "",
    };
  }, [pickupState, tripData?.pickup, pickupCities, customer?.phone]);
  const ownTransport = Boolean(pickup.ownTransport);
  const pickupCityId = ownTransport ? "" : String(pickup.cityId || "");
  const pickupCityName = ownTransport ? "" : String(pickup.cityName || "");
  const updatePickup = (patch) => {
    setPickupTouched(true);
    setPickupState((current) => {
      const base = createEmptyPickup(current || tripData?.pickup);
      return createEmptyPickup({
        ...base,
        ...patch,
        address: { ...base.address, ...(patch?.address || {}) },
      });
    });
  };

  const eligibleTransport = useMemo(
    () => transportForPickup(destination?.planner?.transport || [], pickupCityId, ownTransport),
    [destination, pickupCityId, ownTransport]
  );
  const tickets = useMemo(
    () =>
      eligibleTransport
        .filter((item) => !item.direction || ["both", "checkin"].includes(item.direction))
        .flatMap(transportOptions),
    [eligibleTransport]
  );
  const returnTickets = useMemo(
    () =>
      eligibleTransport
        .filter((item) => !item.direction || ["both", "checkout"].includes(item.direction))
        .flatMap(transportOptions),
    [eligibleTransport]
  );
  const ticketCost = (option) => {
    const price = optionalNumber(option?.price) ?? 0;
    const party = getPartyUnits(tripData || {}, rules);
    return party ? ticketQuote(option?.pricing, price, party).total : 0;
  };
  // Display-only estimates ("from" prices) use the cheapest stay and transport. They are never
  // written into the draft as the visitor's choice.
  const cheapestPair = useMemo(() => destination
    ? getCheapestTripSelection(destination, {
        ...tripData,
        activities: tripData?.activities || [],
        foodSelections: tripData?.foodSelections || [],
      }, rules)
    : null, [destination, rules, tripData]);

  // Restore only choices the draft actually holds. Nothing is chosen for a fresh trip.
  useEffect(() => {
    if (!tripData || !destination) return;
    setSelectedHotelId((current) => current || String(tripData.hotel?.id || tripData.hotel || ""));
    setSelectedTicketKey((current) => current || tripData.outbound?.transportOption || tripData.transportOption || "");
    setSelectedReturnKey((current) => current || tripData.return?.transportOption || "");
    setSelectedRoomTypeId((current) => current || tripData.roomTypeId || "");
    setRoomsCount((current) => current || optionalNumber(tripData.rooms) || 0);
    setExtraBedsChoice((current) => current ?? optionalNumber(tripData.extraBeds) ?? null);
    const targetHotel = hotels.find((hotel) => String(hotel.id) === String(tripData.hotel?.id || tripData.hotel));
    setFoodSelections((current) => current ?? dietSelectionFor(targetHotel, tripData.foodSelections || [], rules));
  }, [destination, hotels, tripData, rules]);

  const selectedHotel =
    hotels.find((hotel) => String(hotel.id) === String(selectedHotelId)) ||
    null;
  const selectedTicket = ownTransport
    ? null
    : tickets.find((ticket) => transportOptionKey(ticket) === selectedTicketKey) ||
      null;
  const selectedReturnTicket = ownTransport
    ? null
    : returnTickets.find((ticket) => transportOptionKey(ticket) === selectedReturnKey) ||
      null;
  const needsDoorPickup = !ownTransport && (selectedTicket?.pickupType === "door" || selectedReturnTicket?.pickupType === "door");
  const needsPickupDetails = !ownTransport && (needsDoorPickup ||
    [selectedTicket, selectedReturnTicket].some((ticket) => ticket?.pickupType === "point") && !pickup.pointId);
  const pickupErrors = useMemo(() => {
    if (!needsPickupDetails) return {};
    const errors = {};
    if (needsDoorPickup) {
      const line = String(pickup.address?.line || "").trim();
      const landmark = String(pickup.address?.landmark || "").trim();
      const pincode = String(pickup.address?.pincode || "").trim();
      const phone = String(pickup.contactPhone || "").trim();
      if (line.length < 10 || line.length > 200) errors.line = "Enter a full address (10–200 characters).";
      if (landmark.length > 100) errors.landmark = "Landmark must be 100 characters or less.";
      if (!/^\d{6}$/.test(pincode)) errors.pincode = "Enter a valid 6-digit PIN code.";
      if (!/^[+\d][\d\s()-]{6,20}$/.test(phone)) errors.contactPhone = "Enter a valid contact phone number.";
    }
    if ([selectedTicket, selectedReturnTicket].some((ticket) => ticket?.pickupType === "point") && !pickup.pointId) errors.pointId = "Choose a pickup point.";
    return errors;
  }, [needsPickupDetails, needsDoorPickup, pickup, selectedTicket, selectedReturnTicket]);
  const pickupValid = !needsPickupDetails || Object.keys(pickupErrors).length === 0;
  const activeRooms = getHotelRoomTypes(selectedHotel);
  const partyForRooms = getPartyUnits(tripData || {}, rules);
  const recommendedRoom = bestRoomSetup(selectedHotel, activeRooms, partyForRooms);
  // Fall back to the first bookable room, so the price, the bed rule and the saved draft always
  // point at a real room even when an old draft has no room type in it.
  const selectedRoom = activeRooms.find((room) => room.id === selectedRoomTypeId) ||
    activeRooms.find((room) => room.id === tripData?.roomTypeId) ||
    recommendedRoom?.room || activeRooms[0] || null;
  const needsOvernightRoom = Number(tripData?.days) > 1;
  const minimumRooms = !needsOvernightRoom ? 0 : selectedRoom && partyForRooms
    ? Math.max(1, roomsForParty(selectedHotel, selectedRoom, partyForRooms).rooms)
    : 1;
  const partySignature = `${adults}:${kids}:${kidAges.join(",")}`;
  const lastPartyRef = useRef("");
  useEffect(() => {
    if (!tripData) return;
    if (lastPartyRef.current && lastPartyRef.current !== partySignature) {
      setRoomsCount(minimumRooms);
    }
    lastPartyRef.current = partySignature;
  }, [partySignature, minimumRooms, tripData]);
  const defaultRooms = recommendedRoom?.room.id === selectedRoom?.id ? recommendedRoom?.count : minimumRooms;
  const activeRoomsCount = needsOvernightRoom ? Math.max(minimumRooms, optionalNumber(roomsCount || tripData?.rooms) || defaultRooms || minimumRooms) : 0;
  const roomSetup = needsOvernightRoom && selectedRoom && partyForRooms ? roomQuote(selectedHotel, selectedRoom, partyForRooms, activeRoomsCount) : null;
  const neededExtraBeds = roomSetup?.minExtras ?? 0;
  const maxExtraBeds = roomSetup?.maxExtras ?? 0;
  const activeExtraBeds = Math.min(maxExtraBeds, Math.max(neededExtraBeds,
    Number.isInteger(extraBedsChoice) ? extraBedsChoice : neededExtraBeds));
  // Always a valid diet id for the selected hotel: old drafts that stored a removed
  // food-menu id resolve to Veg instead of failing the trip validation.
  const activeFoodSelections = useMemo(
    () => dietSelectionFor(selectedHotel, foodSelections ?? tripData?.foodSelections ?? [], rules),
    [selectedHotel, foodSelections, tripData?.foodSelections, rules]
  );
  const currentHotelId = selectedHotel?.id;
  const currentTicketKey = selectedTicket ? transportOptionKey(selectedTicket) : "";
  const breakdown =
    destination && currentHotelId && selectedRoom && (ownTransport || (currentTicketKey && selectedReturnTicket))
      ? getTripCostBreakdown(
          destination,
          {
            ...tripData,
            pickup,
            hotel: currentHotelId,
            transport: ownTransport ? "Any" : selectedTicket.mode,
            roomTypeId: selectedRoom?.id,
            rooms: activeRoomsCount,
            extraBeds: activeExtraBeds,
            foodSelections: activeFoodSelections,
            // With own travel, drop any transport leg left over from an earlier draft or
            // package booking, so no intercity fare is charged.
            ...(ownTransport ? {
              transportOption: "",
              outbound: undefined,
              return: undefined,
            } : {
              outbound: { transportOption: currentTicketKey },
              return: { transportOption: transportOptionKey(selectedReturnTicket) },
            }),
          },
          rules
        )
      : null;
  const total = breakdown?.total ?? Infinity;
  const selectedBudget = budgetPreference;
  const budgetCap = getBudgetCap(selectedBudget, rules);
  const canContinue = Boolean(selectedHotel && (ownTransport || (selectedTicket && selectedReturnTicket)) && (!needsOvernightRoom || selectedRoom)) && Number.isFinite(total) && total <= budgetCap;
  const starsAvailable = STAR_LEVELS.filter((stars) =>
    hotels.some((hotel) => hotelStars(hotel) === stars)
  );
  const [starFilter, setStarFilter] = useState(0);
  const [stayTypeFilter, setStayTypeFilter] = useState("All");
  const [mealFilter, setMealFilter] = useState("All");
  const [amenityFilter, setAmenityFilter] = useState("All");
  const [minimumRating, setMinimumRating] = useState(0);
  const [staySort, setStaySort] = useState("recommended");
  const recommendedHotelId = destination?.planner?.recommendedPackage?.hotelId || "";
  const amenityOptions = [...new Set(hotels.flatMap((hotel) => hotel.inclusions || []))].sort();
  const hotelEstimateMap = useMemo(() => new Map(hotels.map((hotel) => {
    const estimate = getHotelRoomTypes(hotel).map((room) => {
      const minimum = Math.max(1, roomsForParty(hotel, room, partyForRooms || getPartyUnits(tripData || {}, rules)).rooms);
      const currentRoom = String(hotel.id) === String(currentHotelId) && room.id === selectedRoom?.id;
      const roomCount = currentRoom ? Math.max(minimum, activeRoomsCount)
        : bestRoomSetup(hotel, [room], partyForRooms)?.count ?? minimum;
      const foodSelections = dietSelectionFor(
        hotel,
        String(hotel.id) === String(currentHotelId) ? activeFoodSelections : [],
        rules
      );
      return getTripCostBreakdown(destination, {
        ...tripData, hotel: hotel.id, roomTypeId: room.id, rooms: roomCount,
        extraBeds: currentRoom ? activeExtraBeds : undefined,
        foodSelections,
        outbound: { transportOption: currentTicketKey || (cheapestPair?.outbound ? transportOptionKey(cheapestPair.outbound) : "") },
        return: { transportOption: selectedReturnKey || (cheapestPair?.returnLeg ? transportOptionKey(cheapestPair.returnLeg) : "") },
      }, rules)?.total ?? Infinity;
    }).sort((a, b) => a - b)[0] ?? Infinity;
    return [String(hotel.id), estimate];
  })), [hotels, destination, tripData, activeFoodSelections, currentHotelId, selectedRoom?.id, activeRoomsCount, activeExtraBeds,
    currentTicketKey, selectedReturnKey, cheapestPair, rules, partyForRooms]);
  const hotelEstimate = (hotel) => hotelEstimateMap.get(String(hotel.id)) ?? Infinity;
  const stayPriceMax = { all: Infinity, 10000: 10000, 25000: 25000, 50000: 50000 };
  const [stayPriceFilter, setStayPriceFilter] = useState("all");

  useEffect(() => {
    if (!tripData || !destination || !selectedHotel || (!ownTransport && (!selectedTicket || !selectedReturnTicket))) return undefined;
    const timer = window.setTimeout(() => {
      const draft = {
        ...tripData,
        pickup,
        hotel: { id: selectedHotel.id },
        roomTypeId: selectedRoom?.id || "",
        rooms: needsOvernightRoom ? activeRoomsCount : 0,
        extraBeds: needsOvernightRoom ? activeExtraBeds : 0,
        mealPlan: selectedHotel.mealPlan || "Room only",
        foodSelections: activeFoodSelections,
        ...(ownTransport ? {
          transport: "Any",
          transportOption: "",
          outbound: undefined,
          return: undefined,
        } : {
          outbound: { transportOption: currentTicketKey },
          return: { transportOption: transportOptionKey(selectedReturnTicket) },
        }),
        ...(Number.isFinite(total) ? { totalBudget: total } : {}),
      };
      tripDraftService.set(draft, customer?.id).catch((cause) => setDraftError(cause.message || "Could not save your trip choices."));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [tripData, destination, pickup, ownTransport, selectedHotel, selectedTicket, selectedReturnTicket, selectedRoom?.id,
    needsOvernightRoom, activeRoomsCount, activeExtraBeds, activeFoodSelections, currentTicketKey, total, customer?.id]);

  const visibleHotels = hotels
    .filter((hotel) => (!starFilter || hotelStars(hotel) === starFilter) &&
      (stayTypeFilter === "All" || hotel.type === stayTypeFilter) &&
      (mealFilter === "All" || (hotel.mealPlan || "Room only") === mealFilter) &&
      (!amenityFilter || amenityFilter === "All" || (hotel.inclusions || []).includes(amenityFilter)) &&
      (Number(hotel.rating) || 0) >= minimumRating &&
      hotelEstimate(hotel) <= stayPriceMax[stayPriceFilter])
    .sort((a, b) => staySort === "rating"
      ? Number(b.rating || 0) - Number(a.rating || 0)
      : staySort === "cheapest" ? hotelEstimate(a) - hotelEstimate(b)
        : ((String(a.id) === String(recommendedHotelId) ? -1 : 0) - (String(b.id) === String(recommendedHotelId) ? -1 : 0)) ||
          Number(b.rating || 0) - Number(a.rating || 0));
  const selectHotel = (hotelId) => {
    const nextHotel = hotels.find((hotel) => String(hotel.id) === String(hotelId));
    setSelectedHotelId(String(hotelId));
    const best = bestRoomSetup(nextHotel, getHotelRoomTypes(nextHotel), partyForRooms);
    const firstRoom = best?.room || getHotelRoomTypes(nextHotel)[0];
    setSelectedRoomTypeId(firstRoom?.id || "");
    setExtraBedsChoice(null);
    setRoomsCount(best?.count ?? 1);
    // Keep the traveller's veg / non-veg choice when they switch hotels.
    const diet = selectedHotel ? dietForFoodSelections(selectedHotel, foodSelections || []) : "veg";
    setFoodSelections(dietSelectionFor(nextHotel, [`${nextHotel?.id}-${diet}`], rules));
  };
  const selectOutboundTicket = (key) => {
    setSelectedTicketKey(key);
    if (returnTickets.some((ticket) => transportOptionKey(ticket) === key)) {
      setSelectedReturnKey(key);
      return;
    }
    const defaultReturn = [...returnTickets].sort((a, b) =>
      optionFare(a, true) - optionFare(b, true)
    )[0];
    setSelectedReturnKey(defaultReturn ? transportOptionKey(defaultReturn) : "");
  };
  // The recommended package the admin saved for this destination.
  const packageEstimate = useMemo(
    () => (destination ? getPackageEstimate(destination, rules) : null),
    [destination, rules]
  );
  const packageTrip = packageEstimate?.ok ? packageEstimate.trip : null;
  const savedPackageDate = destination?.planner?.recommendedPackage?.date || "";
  const packageDate = /^\d{4}-\d{2}-\d{2}$/.test(savedPackageDate)
    ? savedPackageDate
    : packageTrip?.date || "";
  const packageApplied = Boolean(packageTrip && tripData &&
    String(tripData.hotel?.id || "") === String(packageTrip.hotel?.id || "") &&
    packageTrip.date && tripData.date === packageTrip.date);
  const persistTrip = (nextTrip) => {
    if (!nextTrip) return;
    tripDraftService
      .set(nextTrip, customer?.id)
      .catch((cause) => setDraftError(cause.message || "Could not save your trip choices."));
  };
  // A date change clears any selected ticket that does not run on the new date.
  const changeTripDate = (nextTripDate, options = {}) => {
    if (!nextTripDate || !tripData) return;
    const returnDate = datePlusDays(nextTripDate, Math.max(0, Number(tripData.days || 1) - 1));
    const resetTransport = Boolean(options.resetTransport);
    const outboundKey = options.keepOutbound !== undefined
      ? options.keepOutbound
      : resetTransport ? "" : selectedTicketKey;
    const returnKey = options.keepReturn !== undefined
      ? options.keepReturn
      : resetTransport ? "" : selectedReturnKey;
    const outboundTicket = tickets.find((ticket) => transportOptionKey(ticket) === outboundKey);
    const returnTicket = returnTickets.find((ticket) => transportOptionKey(ticket) === returnKey);
    const nextOutboundKey = outboundTicket && ticketMatchesDate(outboundTicket, nextTripDate) ? outboundKey : "";
    const nextReturnKey = returnTicket && ticketMatchesDate(returnTicket, returnDate) ? returnKey : "";
    setSelectedTicketKey(nextOutboundKey);
    setSelectedReturnKey(nextReturnKey);
    // The draft must lose the old tickets too, or the restore effect brings them back.
    const nextTrip = {
      ...tripData,
      date: nextTripDate,
      ...(nextOutboundKey
        ? { outbound: { transportOption: nextOutboundKey }, transportOption: nextOutboundKey }
        : { outbound: undefined, transportOption: "" }),
      ...(nextReturnKey ? { return: { transportOption: nextReturnKey } } : { return: undefined }),
    };
    setTripData(nextTrip);
    persistTrip(nextTrip);
  };
  const changeTravelDate = (nextTripDate, ticketKey, isReturnLeg = false) => {
    if (!nextTripDate) return;
    if (isReturnLeg) changeTripDate(nextTripDate, { keepReturn: ticketKey });
    else {
      changeTripDate(nextTripDate, { keepOutbound: ticketKey });
      selectOutboundTicket(ticketKey);
    }
  };
  // "Starting from": a new city changes the transport list, so old picks are cleared.
  const changePickupCity = (value) => {
    if (!tripData) return;
    const own = value === OWN_PICKUP;
    const city = pickupCities.find((item) => item.id === value) || null;
    const nextPickup = createEmptyPickup({
      ...(pickupState || tripData.pickup),
      ownTransport: own,
      cityId: own ? "" : city?.id || "",
      cityName: own ? "" : city?.name || "",
    });
    setPickupTouched(true);
    setPickupState(nextPickup);
    setSelectedTicketKey("");
    setSelectedReturnKey("");
    const nextTrip = { ...tripData, pickup: nextPickup };
    setTripData(nextTrip);
    persistTrip(nextTrip);
  };
  // "Add package": fills the stay, the places and both transport legs from the package.
  const applyPackage = () => {
    if (!packageTrip || !tripData) return;
    const nextPickup = createEmptyPickup({
      ...(pickupState || tripData.pickup),
      ...packageTrip.pickup,
    });
    const nextBudget = budgetTiers.some((tier) => tier.label === packageTrip.budgetPreference)
      ? packageTrip.budgetPreference
      : selectedBudget;
    const packageDay = packageTrip.date || tripData.date;
    const packageReturnDate = datePlusDays(packageDay, Math.max(0, Number(packageTrip.days || 1) - 1));
    // The package can start in another city, so read its own transport list first.
    const packageRoutes = transportForPickup(
      destination?.planner?.transport || [],
      packageTrip.pickup?.ownTransport ? "" : packageTrip.pickup?.cityId || "",
      Boolean(packageTrip.pickup?.ownTransport)
    );
    const packageTickets = packageRoutes
      .filter((item) => !item.direction || ["both", "checkin"].includes(item.direction))
      .flatMap(transportOptions);
    const packageReturnTickets = packageRoutes
      .filter((item) => !item.direction || ["both", "checkout"].includes(item.direction))
      .flatMap(transportOptions);
    const outboundList = packageTickets.length ? packageTickets : tickets;
    const returnList = packageReturnTickets.length ? packageReturnTickets : returnTickets;
    const outboundTicket = outboundList.find((ticket) => transportOptionKey(ticket) === packageTrip.outbound?.transportOption);
    const returnTicket = returnList.find((ticket) => transportOptionKey(ticket) === packageTrip.return?.transportOption);
    // The saved ticket may not run on the package date. Then take the cheapest one that does.
    const cheapestOn = (list, date, returnLeg = false) => [...list]
      .filter((ticket) => ticketMatchesDate(ticket, date))
      .sort((first, second) => optionFare(first, returnLeg) - optionFare(second, returnLeg))[0] || null;
    const outboundChoice = outboundTicket && ticketMatchesDate(outboundTicket, packageDay)
      ? outboundTicket : cheapestOn(outboundList, packageDay);
    const returnChoice = returnTicket && ticketMatchesDate(returnTicket, packageReturnDate)
      ? returnTicket : cheapestOn(returnList, packageReturnDate, true);
    const outboundKey = outboundChoice ? transportOptionKey(outboundChoice) : "";
    const returnKey = returnChoice ? transportOptionKey(returnChoice) : "";
    const nextTrip = {
      ...tripData,
      date: packageDay,
      days: packageTrip.days || tripData.days,
      rooms: 0,
      budget: nextBudget,
      budgetPreference: nextBudget,
      pickup: nextPickup,
      stay: packageTrip.stay || tripData.stay,
      transport: packageTrip.transport || "Any",
      hotel: { id: packageTrip.hotel?.id || "" },
      roomTypeId: packageTrip.roomTypeId || "",
      mealPlan: packageTrip.mealPlan || "",
      foodSelections: packageTrip.foodSelections || [],
      activities: packageTrip.activities || [],
      interests: packageTrip.interests || [],
      outbound: outboundKey ? { transportOption: outboundKey } : undefined,
      return: returnKey ? { transportOption: returnKey } : undefined,
    };
    setPickupTouched(true);
    setPickupState(nextPickup);
    setSelectedHotelId(String(packageTrip.hotel?.id || ""));
    setSelectedRoomTypeId(packageTrip.roomTypeId || "");
    setRoomsCount(0);
    setFoodSelections(packageTrip.foodSelections || []);
    setSelectedTicketKey(outboundKey);
    setSelectedReturnKey(returnKey);
    setTripData(nextTrip);
    persistTrip(nextTrip);
  };
  const tripPlanPath = "/trip-plan?edit=1";

  const updateBudget = async (tier) => {
    if (saving || !isBudgetTierAvailable(tier.label, Number.isFinite(total) ? total : 0, rules)) return;
    setSaving(true);
    try {
      const updatedTrip = {
        ...tripData,
        budget: tier.label,
        budgetPreference: tier.label,
        ...(Number.isFinite(total) ? { totalBudget: total } : {}),
      };
      await tripDraftService.set(updatedTrip, customer?.id);
      setTripData(updatedTrip);
      setDraftError("");
    } catch (cause) {
      setDraftError(cause.message || "Could not update your trip budget.");
    } finally {
      setSaving(false);
    }
  };

  const raiseBudget = () => {
    const index = budgetTiers.findIndex((tier) => tier.label === selectedBudget);
    const nextTier = index >= 0 ? budgetTiers[index + 1] : null;
    if (nextTier) updateBudget(nextTier);
  };

  const updateActivities = (activities) => {
    const resolved = resolvePlaceActivityKeys(destination, activities);
    const places = destination?.planner?.places || [];
    const interests = [...new Set(places.filter((place) => resolved.includes(String(place.id || place.name || "")) ||
      (place.activities || []).some((activity) => resolved.includes(`${place.id}:${activity.id}`)))
      .map((place) => place.interest).filter(Boolean))];
    setTripData((previous) => ({ ...previous, activities: resolved, interests }));
  };

  const continueToReview = async () => {
    if (!canContinue || saving) return;
    setSaving(true);
    try {
      await tripDraftService.set(
        {
          ...tripData,
          pickup,
          stay: selectedHotel.type,
          transport: ownTransport ? "Any" : selectedTicket.mode,
          budget: selectedBudget,
          budgetPreference: selectedBudget,
          hotel: { id: selectedHotel.id },
          roomTypeId: needsOvernightRoom ? selectedRoom?.id || "" : "",
          rooms: needsOvernightRoom ? activeRoomsCount : 0,
          mealPlan: selectedHotel.mealPlan || "Room only",
          foodSelections: activeFoodSelections,
          ...(ownTransport ? {
            outbound: undefined,
            return: undefined,
            transportOption: "",
            transportName: "",
            transportClass: "",
            transportPrice: 0,
          } : {
            outbound: {
              transportOption: currentTicketKey,
              date: tripData.date,
              name: selectedTicket.name || "",
              mode: selectedTicket.mode || "",
              className: selectedTicket.className || "",
              departTime: selectedTicket.departTime || "",
              arriveTime: selectedTicket.arriveTime || "",
              arriveDayOffset: optionalNumber(selectedTicket.arriveDayOffset) ?? 0,
              price: optionalNumber(selectedTicket.price) ?? 0,
            },
            return: {
              transportOption: transportOptionKey(selectedReturnTicket),
              date: datePlusDays(tripData.date, Math.max(0, Number(tripData.days || 1) - 1)),
              name: selectedReturnTicket.name || "",
              mode: selectedReturnTicket.mode || "",
              className: selectedReturnTicket.className || "",
              departTime: selectedReturnTicket.returnDepartTime || selectedReturnTicket.departTime || "",
              arriveTime: selectedReturnTicket.returnArriveTime || selectedReturnTicket.arriveTime || "",
              arriveDayOffset: optionalNumber(selectedReturnTicket.returnArriveDayOffset) ?? 0,
              price: optionFare(selectedReturnTicket, true),
            },
            transportOption: currentTicketKey,
            transportName: selectedTicket.name || "",
            transportClass: selectedTicket.className || "",
            transportPrice: ticketCost(selectedTicket),
          }),
          totalBudget: total,
        },
        customer?.id
      );
      setDraftError("");
      navigate("/create-trip");
    } catch (cause) {
      setDraftError(cause.message || "Could not save your trip choices.");
    } finally {
      setSaving(false);
    }
  };

  // The same trip context the review page builds, so the activity lock and the final itinerary agree.
  const scheduleContext = tripScheduleContext({
    outbound: ownTransport || !selectedTicket ? null : {
      mode: selectedTicket.mode || "",
      arriveTime: selectedTicket.arriveTime || "",
      arriveDayOffset: optionalNumber(selectedTicket.arriveDayOffset) ?? 0,
    },
    returnLeg: ownTransport || !selectedReturnTicket ? null : {
      mode: selectedReturnTicket.mode || "",
      departTime: selectedReturnTicket.returnDepartTime || selectedReturnTicket.departTime || "",
    },
    ownTransport,
    tripData,
  });

  return {
    navigate, tripPlanPath, tripData, destination, draftError, saving, hotels, tickets, returnTickets, rules, kids, partyLabel, ticketCost,
    scheduleContext,
    pickup, ownTransport, pickupCityId, pickupCityName, updatePickup, needsDoorPickup, needsPickupDetails, pickupErrors, pickupValid, pickupTouched,
    selectedHotel, selectedTicket, currentHotelId, currentTicketKey, breakdown, total, selectedBudget,
    recommendedHotelId, hotelEstimate,
    selectedReturnTicket, selectedReturnKey, setSelectedReturnKey, selectedRoom, activeRooms, minimumRooms, partyForRooms,
    activeRoomsCount, setRoomsCount, setSelectedRoomTypeId, activeFoodSelections, setFoodSelections,
    extraBeds: activeExtraBeds, minExtraBeds: neededExtraBeds, maxExtraBeds, setExtraBeds: setExtraBedsChoice,
    stayQuote: roomSetup && roomQuote(selectedHotel, selectedRoom, partyForRooms, activeRoomsCount, activeExtraBeds),
    budgetTiers, canContinue, starsAvailable, starFilter, setStarFilter, visibleHotels,
    setSelectedHotelId: selectHotel, setSelectedTicketKey, selectOutboundTicket, changeTravelDate, changeTripDate, updateBudget, continueToReview,
    raiseBudget, updateActivities, pickupCities, changePickupCity,
    packageTrip, packageEstimate, packageDate, packageApplied, applyPackage,
    stayTypeFilter, setStayTypeFilter, mealFilter, setMealFilter, amenityFilter, setAmenityFilter,
    amenityOptions, minimumRating, setMinimumRating, staySort, setStaySort, stayPriceFilter, setStayPriceFilter,
  };
}

/* ---------------------------------------------------------
   SMALL HELPERS FOR THE PAGE DESIGN
--------------------------------------------------------- */

const modeIcon = (mode = "") => {
  const value = String(mode).toLowerCase();
  if (/flight|air|plane/.test(value)) return FaPlane;
  if (/train|rail/.test(value)) return FaTrain;
  if (/bus|coach/.test(value)) return FaBus;
  if (/car|cab|taxi|rental|drive/.test(value)) return FaCar;
  if (/ship|ferry|boat|cruise/.test(value)) return FaShip;
  return FiNavigation;
};

const ratingWord = (rating) => {
  const value = Number(rating);
  if (value >= 4.5) return "Excellent";
  if (value >= 4) return "Very good";
  if (value >= 3.5) return "Good";
  return "Pleasant";
};

const TIME_FILTERS = [
  ["All", null],
  ["Morning", FiSunrise],
  ["Afternoon", FiSun],
  ["Evening", FiSunset],
  ["Night", FiMoon],
];

const TRIP_STEPS = ["Details", "Choose", "Review"];

function TripSteps() {
  return (
    <ol className="to-steps" aria-label="Trip planning steps">
      {TRIP_STEPS.map((label, index) => (
        <li
          key={label}
          className={index < 1 ? "is-done" : index === 1 ? "is-current" : ""}
          aria-current={index === 1 ? "step" : undefined}
        >
          <span>{index < 1 ? <FiCheck aria-hidden="true" /> : index + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}

/* ---------------------------------------------------------
   PAGE
--------------------------------------------------------- */

const TripOptions = () => {
  const options = useTripOptions();
  const [activeTab, setActiveTab] = useState("stays");
  const [transportDirection, setTransportDirection] = useState("going");
  const [pickupModalOpen, setPickupModalOpen] = useState(false);
  const [roomsOpen, setRoomsOpen] = useState(false);
  const [pendingPackageDate, setPendingPackageDate] = useState("");
  const tabsRef = useRef(null);
  const { navigate, tripPlanPath, tripData, destination, draftError } = options;
  const closePickupModal = useCallback(() => setPickupModalOpen(false), []);

  if (!tripData || !destination) {
    return (
      <main className="to-page">
        <div className="to-loading" role="status">
          <span className="to-loading-plane" aria-hidden="true"><FiNavigation /></span>
          <strong>Getting your trip ready</strong>
          <small>Finding stays, transport and things to do…</small>
        </div>
      </main>
    );
  }

  const days = Math.max(1, Number(tripData.days) || 1);
  const dayTrip = days === 1;
  const returnDate = datePlusDays(tripData.date, days - 1);
  const noOptions = options.hotels.length === 0 || (!options.ownTransport && (options.tickets.length === 0 || options.returnTickets.length === 0));
  const missingTransportForCity = options.hotels.length > 0 && !options.ownTransport && (options.tickets.length === 0 || options.returnTickets.length === 0);
  const budgetCap = getBudgetCap(options.selectedBudget, options.rules);
  const selectedActivityKeys = tripData.activities || [];
  const heroImage = getDestinationBannerImage(destination);
  const dateText = dayTrip
    ? formatTripDate(tripData.date)
    : `${formatTripDate(tripData.date)} → ${formatTripDate(returnDate)}`;
  const packageHotel = options.hotels.find(
    (hotel) => String(hotel.id) === String(options.packageTrip?.hotel?.id || "")
  );
  const packagePhoto = packageHotel ? hotelImages(packageHotel)[0] || "" : "";

  const startReview = () => {
    if (!options.canContinue || options.saving) return;
    if (options.needsPickupDetails) setPickupModalOpen(true);
    else options.continueToReview();
  };
  const savePickupAndContinue = () => {
    if (!options.pickupValid) {
      options.setPickupTouched(true);
      window.requestAnimationFrame(() => document.querySelector(".to-pickup-err")?.closest("label")?.querySelector("input, select")?.focus());
      return;
    }
    setPickupModalOpen(false);
    options.continueToReview();
  };
  const continueDisabledReason = !options.selectedHotel
    ? "Choose a stay to continue."
    : (!options.ownTransport && !options.selectedTicket)
      ? "Choose outbound transport to continue."
      : (!options.ownTransport && !options.selectedReturnTicket)
        ? "Choose return transport to continue."
        : !dayTrip && !options.selectedRoom
          ? "Choose a room to continue."
          : "Choose options within your budget to continue.";

  const tabs = [
    ["stays", "Stays", FiHome, `${options.hotels.length}`],
    ["transport", "Transport", FiNavigation, options.ownTransport ? "Own travel" : `${options.tickets.length}`],
    ["activities", "Places & Activities", FiMapPin, selectedActivityKeys.length ? `${selectedActivityKeys.length} picked` : "Optional"],
  ];

  return (
    <main className="to-page">
      {/* ---------- HERO ---------- */}
      <header className="to-hero">
        <img className="to-hero-img" src={heroImage} alt={`${destination.name} banner`} onLoad={(event) => { const image = event.currentTarget; image.parentElement.style.setProperty("--banner-ratio", `${image.naturalWidth} / ${image.naturalHeight}`); }} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = DEFAULT_DESTINATION_BANNER_URL; }} />
        <div className="to-hero-shade" aria-hidden="true" />
        <div className="to-hero-inner">
          <div className="to-hero-top">
            <BackButton to="/trip-plan?edit=1" tone="dark" label="Edit trip details" />
            <TripSteps />
          </div>

          <p className="to-kicker"><FiCompass aria-hidden="true" /> STEP 2 OF 3 · CHOOSE</p>
          <h1>Build your trip to <em>{destination.name}</em></h1>
          <p className="to-lede">
            {tripData.hotel?.id
              ? "We added the recommended package. Change anything below."
              : "Choose your stay and transport to continue."}
          </p>

          <ul className="to-facts" aria-label="Your trip details">
            {(options.ownTransport || options.pickupCityName) && (
              <li><FiNavigation aria-hidden="true" />{options.ownTransport ? "Own travel" : `From ${options.pickupCityName}`}</li>
            )}
            <li><FiMapPin aria-hidden="true" />{destination.name}{destination.state ? `, ${destination.state}` : ""}</li>
            <li><FiCalendar aria-hidden="true" />{dateText}</li>
            <li><FiClock aria-hidden="true" />{days} day{days === 1 ? "" : "s"}</li>
            <li><FiUsers aria-hidden="true" />{options.partyLabel}</li>
          </ul>
        </div>
      </header>

      <div className="to-shell">
        {/* ---------- WHAT YOU'RE GETTING ---------- */}
        <section className="to-strip" aria-label="Starting point, date and recommended package">
          <div className="to-strip-card">
            <span className="to-strip-thumb is-icon"><FiNavigation aria-hidden="true" /></span>
            <label className="to-strip-text">
              <small>Starting from</small>
              <select
                className="to-strip-select"
                aria-label="Starting city"
                value={options.ownTransport ? OWN_PICKUP : options.pickupCityId}
                onChange={(event) => options.changePickupCity(event.target.value)}
              >
                {options.pickupCities.map((city) => (
                  <option key={city.id} value={city.id}>{city.state ? `${city.name}, ${city.state}` : city.name}</option>
                ))}
                <option value={OWN_PICKUP}>My own travel</option>
              </select>
              <span>{destination.name}{destination.state ? `, ${destination.state}` : ""}</span>
            </label>
          </div>

          <div className="to-strip-card">
            <span className="to-strip-thumb is-icon"><FiCalendar aria-hidden="true" /></span>
            <label className="to-strip-text">
              <small>Date</small>
              <input
                className="to-strip-date"
                type="date"
                aria-label="Trip start date"
                value={tripData.date || ""}
                min={getMinDate(options.rules)}
                max={getMaxDate(options.rules)}
                onChange={(event) => {
                  const value = event.target.value;
                  if (!value) return;
                  if (options.packageApplied && options.packageDate && value !== options.packageDate) {
                    setPendingPackageDate(value);
                    return;
                  }
                  options.changeTripDate(value);
                }}
              />
              <span>{dayTrip ? "Day trip" : `Return ${formatTripDate(returnDate)} · ${days} day${days === 1 ? "" : "s"}`}</span>
            </label>
          </div>

          <div className="to-strip-card is-package">
            <span className="to-strip-thumb">
              {packagePhoto ? <img src={packagePhoto} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <FiCompass aria-hidden="true" />}
            </span>
            <span className="to-strip-text">
              <small>Recommended package</small>
              <strong>{options.packageTrip?.hotel?.name || `${destination.name} package`}</strong>
              <span>
                {options.packageTrip
                  ? `${formatTripDate(options.packageTrip.date)} · ${options.packageTrip.days} day${options.packageTrip.days === 1 ? "" : "s"} · ${formatCurrency(options.packageEstimate.total)}`
                  : "No package for this destination yet"}
              </span>
            </span>
            <button
              type="button"
              className="to-strip-change"
              disabled={!options.packageTrip || options.packageApplied}
              onClick={options.applyPackage}
            >
              {options.packageApplied ? "Added" : "Add package"}
            </button>
          </div>
        </section>

        {pendingPackageDate && (
          <div className="to-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPendingPackageDate(""); }}>
            <section className="to-date-modal" role="dialog" aria-modal="true" aria-labelledby="to-package-date-title">
              <header>
                <div>
                  <small>PACKAGE DATE</small>
                  <h2 id="to-package-date-title">Use your own date?</h2>
                </div>
                <button type="button" aria-label="Close" onClick={() => setPendingPackageDate("")}>×</button>
              </header>
              <p className="to-date-modal-copy">
                Your package date is <strong>{formatTripDate(options.packageDate)}</strong>. You picked{" "}
                <strong>{formatTripDate(pendingPackageDate)}</strong>.
              </p>
              <p className="to-date-modal-question">Your package date is {formatTripDate(options.packageDate)}. Do you want your own custom trip?</p>
              <footer>
                <button type="button" className="to-modal-back" onClick={() => setPendingPackageDate("")}>No, keep package date</button>
                <button
                  type="button"
                  className="to-modal-save"
                  onClick={() => {
                    options.changeTripDate(pendingPackageDate, { resetTransport: true });
                    setPendingPackageDate("");
                  }}
                >
                  Yes, my own trip <FiArrowRight aria-hidden="true" />
                </button>
              </footer>
            </section>
          </div>
        )}

        {draftError && <p role="alert" className="to-error"><FiAlertCircle aria-hidden="true" /> {draftError}</p>}

        {noOptions ? (
          <section className="to-empty">
            <span aria-hidden="true"><FiHome /></span>
            <h2>No options for this combination</h2>
            <p>
              {missingTransportForCity
                ? `No transport from ${options.pickupCityName || "this city"} yet. Go back and try another pickup city, or choose your own travel.`
                : "No options available for your choice. Go back and change your trip form"}
            </p>
            <button type="button" onClick={() => navigate(tripPlanPath)}>Back to form</button>
          </section>
        ) : (
          <div className="to-layout">
            <div className="to-main">
              {/* ---------- BUDGET ---------- */}
              <section className="to-budget" aria-label="Budget">
                <div className="to-budget-head">
                  <div>
                    <small>Your budget</small>
                    <strong>{options.selectedBudget}</strong>
                  </div>
                  <p>A higher budget unlocks pricier stays, transport and activities.</p>
                </div>
                <select className="to-dd-select to-budget-select" aria-label="Budget range" value={options.selectedBudget} disabled={options.saving}
                  onChange={(event) => { const tier = options.budgetTiers.find((item) => item.label === event.target.value); if (tier) options.updateBudget(tier); }}>
                  {options.budgetTiers.map((tier) => (
                    <option key={tier.label} value={tier.label} disabled={!isBudgetTierAvailable(tier.label, Number.isFinite(options.total) ? options.total : 0, options.rules)}>{tier.label}</option>
                  ))}
                </select>
                <div className="to-budget-tiers" role="group" aria-label="Budget range">
                  {options.budgetTiers.map((tier) => (
                    <button
                      type="button"
                      key={tier.label}
                      className={tier.label === options.selectedBudget ? "active" : ""}
                      aria-pressed={tier.label === options.selectedBudget}
                      disabled={options.saving || !isBudgetTierAvailable(tier.label, Number.isFinite(options.total) ? options.total : 0, options.rules)}
                      onClick={() => options.updateBudget(tier)}
                    >
                      {tier.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* ---------- TABS ---------- */}
              <nav ref={tabsRef} className="to-tabs" role="tablist" aria-label="Trip options">
                {tabs.map(([id, label, Icon, note]) => (
                  <button
                    type="button"
                    key={id}
                    role="tab"
                    aria-selected={activeTab === id}
                    className={activeTab === id ? "active" : ""}
                    onClick={() => setActiveTab(id)}
                  >
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                    <em>{note}</em>
                  </button>
                ))}
              </nav>

              {activeTab === "stays" && (
                <StaySection
                  starsAvailable={options.starsAvailable}
                  starFilter={options.starFilter}
                  onStarFilter={options.setStarFilter}
                  visibleHotels={options.visibleHotels}
                  currentHotelId={options.currentHotelId}
                  onSelectHotel={(hotelId) => { options.setSelectedHotelId(hotelId); setRoomsOpen(true); }}
                  roomsOpen={roomsOpen}
                  onEditRooms={() => setRoomsOpen(true)}
                  onCloseRooms={() => setRoomsOpen(false)}
                  recommendedHotelId={options.recommendedHotelId}
                  stayTypeFilter={options.stayTypeFilter}
                  onStayTypeFilter={options.setStayTypeFilter}
                  mealFilter={options.mealFilter}
                  onMealFilter={options.setMealFilter}
                  mealOptions={[...new Set(options.hotels.map((hotel) => hotel.mealPlan || "Room only"))]}
                  amenityFilter={options.amenityFilter}
                  onAmenityFilter={options.setAmenityFilter}
                  amenityOptions={options.amenityOptions}
                  minimumRating={options.minimumRating}
                  onMinimumRating={options.setMinimumRating}
                  staySort={options.staySort}
                  onStaySort={options.setStaySort}
                  stayPriceFilter={options.stayPriceFilter}
                  onStayPriceFilter={options.setStayPriceFilter}
                  hotelEstimate={options.hotelEstimate}
                  budgetCap={budgetCap}
                  totalHotels={options.hotels.length}
                  renderDetails={() => (
                    <StaySelectionDetails
                      hotel={options.selectedHotel}
                      dayTrip={dayTrip}
                      nights={Math.max(0, Number(tripData.days) - 1)}
                      quote={options.stayQuote}
                      party={options.partyForRooms}
                      rooms={options.activeRooms}
                      selectedRoom={options.selectedRoom}
                      roomCount={options.activeRoomsCount}
                      minimumRooms={options.minimumRooms}
                      extraBeds={options.extraBeds}
                      minExtraBeds={options.minExtraBeds}
                      maxExtraBeds={options.maxExtraBeds}
                      foodSelections={options.activeFoodSelections}
                      onExtraBedsChange={options.setExtraBeds}
                      onSelectRoom={(roomId) => {
                        const room = options.activeRooms.find((item) => item.id === roomId);
                        const best = room && bestRoomSetup(options.selectedHotel, [room], options.partyForRooms);
                        options.setSelectedRoomTypeId(roomId);
                        options.setRoomsCount(best?.count ?? 1);
                        options.setExtraBeds(null);
                      }}
                      onRoomsChange={options.setRoomsCount}
                      onFoodChange={options.setFoodSelections}
                      rules={options.rules}
                    />
                  )}
                />
              )}

              {activeTab === "transport" && (
                <section className="to-panel">
                  {options.ownTransport ? (
                    <div className="to-own-travel">
                      <FiNavigation aria-hidden="true" />
                      <div>
                        <strong>You&apos;re arranging your own travel.</strong>
                        <p>Stay and activities are unchanged.</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="to-legs" role="tablist" aria-label="Transport direction">
                        <button type="button" role="tab" aria-selected={transportDirection === "going"} className={transportDirection === "going" ? "active" : ""} onClick={() => setTransportDirection("going")}>
                          <small>{options.pickupCityName ? `${options.pickupCityName} → ${destination.name}` : "Check-in · Going"}</small>
                          <strong>{formatTripDate(tripData.date)}</strong>
                          <span>{options.selectedTicket ? options.selectedTicket.name : "Not selected"}</span>
                        </button>
                        <FiArrowRight className="to-legs-arrow" aria-hidden="true" />
                        <button type="button" role="tab" aria-selected={transportDirection === "return"} className={transportDirection === "return" ? "active" : ""} onClick={() => setTransportDirection("return")}>
                          <small>{options.pickupCityName ? `${destination.name} → ${options.pickupCityName}` : "Check-out · Return"}</small>
                          <strong>{formatTripDate(returnDate)}</strong>
                          <span>{options.selectedReturnTicket ? options.selectedReturnTicket.name : "Not selected"}</span>
                        </button>
                      </div>
                      {transportDirection === "going" ? (
                        <TicketSection
                          key="going"
                          tickets={options.tickets}
                          party={options.partyForRooms}
                          currentTicketKey={options.currentTicketKey}
                          onSelectTicket={options.selectOutboundTicket}
                          onChangeTravelDate={options.changeTravelDate}
                          tripDate={tripData.date}
                          tripDays={Number(tripData.days) || 1}
                          minDate={getMinDate(options.rules)}
                          maxDate={getMaxDate(options.rules)}
                          isReturn={false}
                          pickupCityName={options.pickupCityName}
                          destinationName={destination.name}
                        />
                      ) : (
                        <TicketSection
                          key="return"
                          tickets={options.returnTickets}
                          party={options.partyForRooms}
                          currentTicketKey={options.selectedReturnTicket ? transportOptionKey(options.selectedReturnTicket) : ""}
                          onSelectTicket={options.setSelectedReturnKey}
                          onChangeTravelDate={options.changeTravelDate}
                          tripDate={returnDate}
                          tripDays={Number(tripData.days) || 1}
                          minDate={getMinDate(options.rules)}
                          maxDate={getMaxDate(options.rules)}
                          isReturn
                          pickupCityName={options.pickupCityName}
                          destinationName={destination.name}
                        />
                      )}
                    </>
                  )}
                </section>
              )}

              {activeTab === "activities" && (
                <ActivityOptionsSection
                  destination={destination}
                  tripData={tripData}
                  rules={options.rules}
                  scheduleContext={options.scheduleContext}
                  budgetCap={budgetCap}
                  currentTotal={options.total}
                  onChange={options.updateActivities}
                  onRaiseBudget={options.raiseBudget}
                />
              )}
            </div>

          </div>
        )}
      </div>

      {/* Keep the live total and next step reachable at every viewport size. */}
      {!noOptions && (
        <div className="to-mobilebar">
          <div>
            <small>Trip total</small>
            <strong>{Number.isFinite(options.total) ? formatCurrency(options.total) : "Choose a stay and transport to see your total"}</strong>
            {Number.isFinite(options.total) && options.total > budgetCap && <span className="to-over-budget-note">Over your budget</span>}
          </div>
          <button type="button" disabled={!options.canContinue || options.saving} title={!options.canContinue ? continueDisabledReason : undefined} onClick={startReview}>
            {options.saving ? "Saving..." : "Continue to review"} <FiArrowRight aria-hidden="true" />
          </button>
        </div>
      )}
      {pickupModalOpen && <PickupDetailsModal pickup={options.pickup} pickupCityName={options.pickupCityName}
        pickupErrors={options.pickupTouched ? options.pickupErrors : {}} tickets={[options.selectedTicket, options.selectedReturnTicket].filter((ticket) => ticket?.pickupType === "point")}
        onChange={options.updatePickup} onClose={closePickupModal} onContinue={savePickupAndContinue} saving={options.saving} />}
    </main>
  );
};

export default TripOptions;

/* ---------------------------------------------------------
   STAYS
--------------------------------------------------------- */

// One hotel listing. The selected hotel opens its room and meal choices right underneath.
// Full-photo popup, same look as the destination page. Used by every "View" button.
function PhotoViewer({ photos, title, start = 0, onClose }) {
  const [index, setIndex] = useState(start);
  const touchX = useRef(null);
  const count = photos.length;
  const step = useCallback((by) => setIndex((i) => (i + by + count) % count), [count]);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") closeRef.current();
      else if (event.key === "ArrowRight" && count > 1) step(1);
      else if (event.key === "ArrowLeft" && count > 1) step(-1);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", onKey); };
  }, [step, count]);
  return createPortal(
    <div className="to-page to-lightbox" role="dialog" aria-modal="true" aria-label={`${title} photo`} onClick={onClose}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - (touchX.current ?? 0); if (Math.abs(dx) > 50 && count > 1) step(dx > 0 ? -1 : 1); }}>
      <button type="button" className="to-lb-close" aria-label="Close photo" onClick={onClose}><FiX /></button>
      {count > 1 && <button type="button" className="to-lb-nav to-lb-prev" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); step(-1); }}><FiChevronLeft /></button>}
      <figure className="to-lb-figure" onClick={(e) => e.stopPropagation()}>
        <img src={photos[index]} alt={title} />
        <figcaption>{title}{count > 1 ? ` · ${index + 1}/${count}` : ""}</figcaption>
      </figure>
      {count > 1 && <button type="button" className="to-lb-nav to-lb-next" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); step(1); }}><FiChevronRight /></button>}
    </div>,
    document.body
  );
}

function HotelOptionCard({ hotel, selected, onSelect, onEditRooms, recommended = false, overBudget = 0, estimate, children }) {
  const photos = hotelImages(hotel);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [viewing, setViewing] = useState(false);
  const image = photos[photoIndex] || FALLBACK_HOTEL_IMAGE;
  const stars = hotelStars(hotel);
  const rooms = getHotelRoomTypes(hotel).filter((room) => room.available !== false);
  const cheapestRoom = rooms.length ? Math.min(...rooms.map((room) => Number(room.pricePerRoomPerNight) || 0)) : 0;
  const cheapestRoomType = rooms.length
    ? rooms.reduce((best, room) => !best || (Number(room.pricePerRoomPerNight) || 0) < (Number(best.pricePerRoomPerNight) || 0) ? room : best, null)
    : null;
  const cheapestBeds = cheapestRoomType ? roomBeds(cheapestRoomType) : null;
  const inclusions = Array.isArray(hotel.inclusions) ? hotel.inclusions : [];
  const rating = Number(hotel.rating) > 0 ? Number(hotel.rating).toFixed(1) : "";

  return (
    <article className={`to-hotel${selected ? " is-selected" : ""}${overBudget > 0 ? " is-over" : ""}`}>
      <div className="to-hotel-main">
        <div className="to-hotel-media">
          <img
            src={image}
            alt={hotel.name}
            loading="lazy"
            onError={(event) => { event.currentTarget.src = FALLBACK_HOTEL_IMAGE; }}
          />
          <button type="button" className="to-view-btn" onClick={() => setViewing(true)} aria-label={`View ${hotel.name} photos`}><FiMaximize2 aria-hidden="true" /> View</button>
          {viewing && <PhotoViewer photos={photos.length ? photos : [image]} title={hotel.name} start={photoIndex} onClose={() => setViewing(false)} />}
          {recommended && <span className="to-ribbon is-recommended"><FiStar aria-hidden="true" /> Recommended</span>}
          <span className="to-hotel-type">{hotel.type || "Hotel"}</span>
          {photos.length > 1 && (
            <div className="to-thumbs" aria-label={`${hotel.name} photos`}>
              {photos.slice(0, 5).map((src, index) => (
                <button
                  type="button"
                  key={src}
                  className={index === photoIndex ? "active" : ""}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={index === photoIndex}
                  onClick={() => setPhotoIndex(index)}
                >
                  <img src={src} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="to-hotel-body">
          <div className="to-hotel-top">
            <div>
              <span className="to-stars" aria-label={`${stars} stars`}>{"★".repeat(stars)}<small>{stars}-star</small></span>
              <h3>{hotel.name}</h3>
            </div>
            {rating && (
              <div className="to-score" aria-label={`Guest rating ${rating}`}>
                <b>{rating}</b>
                <span>{ratingWord(rating)}</span>
              </div>
            )}
          </div>

          <p className="to-hotel-rooms">
            {rooms.length
              ? <>{rooms.length} room type{rooms.length === 1 ? "" : "s"} · from <strong>{formatCurrency(cheapestRoom)}</strong> / room / night</>
              : "Standard 2-person room"}
          </p>
          {cheapestBeds && (
            <p className="to-hotel-beds">
              <FaBed aria-hidden="true" />
              {describeBeds(cheapestBeds)} · sleeps {bedPlaces(cheapestBeds)}
            </p>
          )}

          <ul className="to-chips">
            <li><FiCoffee aria-hidden="true" />{hotel.mealPlan || "Room only"}</li>
            {inclusions.slice(0, 4).map((item) => <li key={item}><FiCheck aria-hidden="true" />{item}</li>)}
            {inclusions.length > 4 && <li className="is-more">+{inclusions.length - 4} more</li>}
          </ul>

          <div className="to-hotel-foot">
            <div className="to-price">
              <small>From, with this stay</small>
              <strong>{Number.isFinite(estimate) ? formatCurrency(estimate) : "—"}</strong>
              {overBudget > 0 && <span className="to-over"><FiAlertCircle aria-hidden="true" /> +{formatCurrency(overBudget)} over budget</span>}
            </div>
            <button
              type="button"
              className="to-select"
              aria-pressed={selected}
              disabled={overBudget > 0 && !selected}
              onClick={onSelect}
            >
              {selected ? <><FiCheck aria-hidden="true" /> Selected</> : "Select stay"}
            </button>
            {selected && onEditRooms && <button type="button" className="to-rooms-edit" onClick={onEditRooms}>Room &amp; meal choices</button>}
          </div>
        </div>
      </div>
      {selected && children}
    </article>
  );
}

function StaySection({
  starsAvailable, starFilter, onStarFilter, visibleHotels, currentHotelId, onSelectHotel, recommendedHotelId,
  stayTypeFilter, onStayTypeFilter, mealFilter, onMealFilter, mealOptions = [], amenityFilter, onAmenityFilter, amenityOptions,
  minimumRating, onMinimumRating, staySort, onStaySort, stayPriceFilter, onStayPriceFilter, hotelEstimate, budgetCap,
  totalHotels, renderDetails, roomsOpen = false, onEditRooms, onCloseRooms,
}) {
  useEffect(() => {
    if (!roomsOpen) return undefined;
    const onKey = (event) => { if (event.key === "Escape") onCloseRooms?.(); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", onKey); };
  }, [roomsOpen, onCloseRooms]);

  return (
    <section className="to-panel">
      <div className="to-panel-head">
        <div>
          <span>STAY</span>
          <h2>Choose your stay</h2>
        </div>
        <p>{visibleHotels.length} of {totalHotels} stays</p>
      </div>

      <div className="to-filterbar">
        <label className="to-dd"><span>Stars</span>
          <select value={starFilter} onChange={(event) => onStarFilter(Number(event.target.value))}>
            <option value={0}>All stars</option>
            {starsAvailable.map((stars) => <option key={stars} value={stars}>{stars} ★</option>)}
          </select>
        </label>
        <label className="to-dd"><span>Type</span>
          <select value={stayTypeFilter} onChange={(event) => onStayTypeFilter(event.target.value)}>
            {["All", "Hotel", "Villa", "Resort", "Hostel"].map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
        <div className="to-chiprow" role="group" aria-label="Hotel star rating">
          <button type="button" aria-pressed={starFilter === 0} className={starFilter === 0 ? "active" : ""} onClick={() => onStarFilter(0)}>All stars</button>
          {starsAvailable.map((stars) => (
            <button type="button" key={stars} aria-pressed={starFilter === stars} className={starFilter === stars ? "active" : ""} onClick={() => onStarFilter(stars)}>
              {stars} ★
            </button>
          ))}
        </div>
        <div className="to-chiprow" role="group" aria-label="Stay type">
          {["All", "Hotel", "Villa", "Resort", "Hostel"].map((type) => (
            <button type="button" key={type} aria-pressed={stayTypeFilter === type} className={stayTypeFilter === type ? "active" : ""} onClick={() => onStayTypeFilter(type)}>{type}</button>
          ))}
        </div>
        <label className="to-sort">
          <span>Sort</span>
          <select value={staySort} onChange={(event) => onStaySort(event.target.value)}>
            <option value="recommended">Recommended</option>
            <option value="cheapest">Cheapest</option>
            <option value="rating">Rating</option>
          </select>
        </label>
        <details className="to-more-filters">
          <summary><FiSliders aria-hidden="true" /> More filters</summary>
          <div className="to-more-grid">
            <label>Meal plan<select value={mealFilter} onChange={(event) => onMealFilter(event.target.value)}><option>All</option>{mealOptions.map((meal) => <option key={meal}>{meal}</option>)}</select></label>
            <label>Amenity<select value={amenityFilter} onChange={(event) => onAmenityFilter(event.target.value)}><option>All</option>{amenityOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>Guest rating<select value={minimumRating} onChange={(event) => onMinimumRating(Number(event.target.value))}><option value="0">Any rating</option>{[3, 4, 4.5].map((rating) => <option key={rating} value={rating}>{rating}+ stars</option>)}</select></label>
            <label>Price<select value={stayPriceFilter} onChange={(event) => onStayPriceFilter(event.target.value)}><option value="all">Any price</option><option value="10000">Up to ₹10,000 total</option><option value="25000">Up to ₹25,000 total</option><option value="50000">Up to ₹50,000 total</option></select></label>
          </div>
        </details>
      </div>

      <div className="to-list to-stays-list">
        {visibleHotels.map((hotel) => (
          <HotelOptionCard
            key={hotel.id}
            hotel={hotel}
            selected={String(hotel.id) === String(currentHotelId)}
            recommended={Boolean(recommendedHotelId) && String(hotel.id) === String(recommendedHotelId)}
            overBudget={Math.max(0, hotelEstimate(hotel) - budgetCap)}
            estimate={hotelEstimate(hotel)}
            onSelect={() => (String(hotel.id) === String(currentHotelId) ? onEditRooms?.() : onSelectHotel(hotel.id))}
            onEditRooms={onEditRooms}
          />
        ))}
        {visibleHotels.length === 0 && (
          <p className="to-nothing"><FiSearch aria-hidden="true" /> No stays match these filters. Try clearing one.</p>
        )}
      </div>
      {roomsOpen && currentHotelId && createPortal(
        <div className="to-page to-modal-backdrop" onClick={onCloseRooms}>
          <div className="to-rooms-modal" role="dialog" aria-modal="true" aria-label="Your room and meal choices" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="to-rooms-close" aria-label="Close" onClick={onCloseRooms}><FiX aria-hidden="true" /></button>
            <div className="to-selected-custom">{renderDetails()}</div>
            <div className="to-rooms-foot"><button type="button" className="to-modal-save" onClick={onCloseRooms}><FiCheck aria-hidden="true" /> Done</button></div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}

// The room, number of rooms and meals for the selected hotel (shown inside its card).
function StaySelectionDetails({
  hotel, dayTrip = false, nights, quote, party, rooms, selectedRoom, roomCount, minimumRooms, extraBeds = 0, minExtraBeds = 0, maxExtraBeds = 0,
  foodSelections, onSelectRoom, onRoomsChange, onExtraBedsChange, onFoodChange, rules,
}) {
  if (!hotel) return null;
  const policy = hotelBedPolicy(hotel, selectedRoom);
  const extraBedCost = quote?.extraCost ?? 0;
  const menu = hotelMealMenu(hotel, rules);
  const mealPlan = mealPlanOf(hotel);
  const mealsCovered = mealsCoveredOf(hotel);
  const veg = menu.find((item) => item.diet === "veg");
  const nonVeg = menu.find((item) => item.diet === "nonveg");
  const nonVegDifference = nonVeg && veg
    ? Math.round(Number(nonVeg.pricePerPersonPerDay) || 0) - Math.round(Number(veg.pricePerPersonPerDay) || 0)
    : 0;
  const setRooms = (value) => onRoomsChange(Math.max(minimumRooms, Math.min(50, Number(value) || minimumRooms)));

  return (
    <div className="to-custom">
      <h4>{dayTrip ? "Day trip, no overnight stay" : "Your room and meal choices"}</h4>

      {quote && <div className="to-family-quote">
        <strong>{formatCurrency(quote.nightly * nights)} for {nights} {nights === 1 ? "night" : "nights"}</strong>
        <span>{roomCount} {roomCount === 1 ? "room" : "rooms"}{quote.extras > 0 ? ` · ${quote.extras} extra ${quote.extras === 1 ? "bed" : "beds"} included` : ""}{quote.shared > 0 ? ` · ${quote.shared} sharing free` : ""}</span>
      </div>}
      <div className="to-custom-grid">
        <fieldset className="to-rooms" disabled={dayTrip}>
          <legend>Room type</legend>
          {rooms.map((room) => {
            const beds = roomBeds(room);
            const places = bedPlaces(beds);
            return (
            <label key={room.id} className={`to-room${selectedRoom?.id === room.id ? " is-on" : ""}${room.available === false ? " is-off" : ""}`}>
              <input
                type="radio"
                name={`room-${hotel.id}`}
                checked={selectedRoom?.id === room.id}
                disabled={room.available === false || (party && roomsForParty(hotel, room, party).rooms > 50)}
                onChange={() => onSelectRoom(room.id)}
              />
              <span className="to-room-text">
                <b>{room.label}</b>
                <small>
                  <FiUsers aria-hidden="true" />
                  Up to {roomGuestLimit(hotel, room)} guests, including children
                  {room.available === false ? " · unavailable" : ""}
                </small>
                <small className="to-room-beds"><FaBed aria-hidden="true" /> {places ? describeBeds(beds) : "No beds set"}</small>
                {(hotel.sharingChildrenPerRoom ?? 1) > 0 && (
                  <small className="to-room-kids">
                    <FiUsers aria-hidden="true" /> A child up to {policy.freeBedAge} shares free
                  </small>
                )}
              </span>
              <span className="to-room-price">{formatCurrency(room.pricePerRoomPerNight)}<small>/ room / night</small></span>
            </label>
            );
          })}
        </fieldset>

        <div className="to-stepper-box">
          <span className="to-legend">{dayTrip ? "Rooms" : "Number of rooms"}</span>
          <div className="to-stepper">
            <button type="button" aria-label="Fewer rooms" disabled={dayTrip || roomCount <= minimumRooms} onClick={() => setRooms(roomCount - 1)}><FiMinus aria-hidden="true" /></button>
            <output aria-live="polite">{roomCount}</output>
            <button type="button" aria-label="More rooms" disabled={dayTrip || roomCount >= 50} onClick={() => setRooms(roomCount + 1)}><FiPlus aria-hidden="true" /></button>
          </div>
          {!dayTrip && <small>Your group needs at least {minimumRooms} room{minimumRooms === 1 ? "" : "s"}.</small>}
        </div>
      </div>

      {!dayTrip && (
        <div className="to-bed-notes">
          <p className="to-bed-rule">
            <FaBed aria-hidden="true" />
            {(hotel.sharingChildrenPerRoom ?? 1) > 0 ? `Free bed sharing for children up to age ${policy.freeBedAge}` : "Each guest needs a sleeping spot"}
            <span>
              {policy.extraBedsPerRoom > 0
                ? `Up to ${policy.extraBedsPerRoom} extra bed${policy.extraBedsPerRoom === 1 ? "" : "s"} per room${
                  policy.childExtraBedPricePerNight != null ? ` · ${formatCurrency(policy.childExtraBedPricePerNight)} child / ${formatCurrency(policy.extraBedPricePerNight)} standard per night` : policy.extraBedPricePerNight > 0 ? ` at ${formatCurrency(policy.extraBedPricePerNight)} / night` : " at no extra cost"
                }`
                : "No extra beds in these rooms"}
            </span>
          </p>
          {policy.extraBedsPerRoom > 0 && (
            <div className={`to-bed-extra${extraBeds > 0 ? " is-on" : ""}`}>
              <FaBed aria-hidden="true" />
              <span className="to-bed-extra-text">
                Extra beds
                <small>
                  {minExtraBeds > 0
                    ? `${minExtraBeds} needed for your group`
                    : maxExtraBeds > 0 ? "Optional, up to the hotel limit" : "Not available"}
                </small>
              </span>
              <div className="to-bed-stepper">
                <button
                  type="button"
                  aria-label="One less extra bed"
                  disabled={extraBeds <= minExtraBeds}
                  onClick={() => onExtraBedsChange(extraBeds - 1)}
                >−</button>
                <output aria-live="polite">{extraBeds}</output>
                <button
                  type="button"
                  aria-label="One more extra bed"
                  disabled={extraBeds >= maxExtraBeds}
                  onClick={() => onExtraBedsChange(extraBeds + 1)}
                >+</button>
              </div>
              <b>{extraBeds === 0 ? "Not added" : extraBedCost > 0 ? `${formatCurrency(extraBedCost)} / night` : "Free"}</b>
            </div>
          )}
        </div>
      )}

      <p className="to-mealplan">
        <FiCoffee aria-hidden="true" /> Meal plan: <strong>{mealPlan}</strong>
        {mealsCovered && mealsCovered.toLowerCase() !== mealPlan.toLowerCase() && <span> · {mealsCovered}</span>}
        <span>{hotel.inclusions?.length ? ` · Includes ${hotel.inclusions.join(", ")}` : ""}</span>
      </p>

      {menu.length > 0 && (
        <div className="to-diet">
          <span className="to-legend">Meal preference <em>· prices are per person per day</em></span>
          <div className="to-diet-toggle" role="radiogroup" aria-label="Meal preference">
            {menu.map((item) => {
              const chosen = foodSelections.includes(item.id);
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  key={item.id}
                  className={`to-diet-option${chosen ? " is-on" : ""}`}
                  onClick={() => onFoodChange([item.id])}
                >
                  <span>{item.name}</span>
                  <small>{formatCurrency(item.pricePerPersonPerDay)} / person / day</small>
                </button>
              );
            })}
          </div>
          {nonVegDifference !== 0 && (
            <small className="to-diet-note">
              {nonVegDifference > 0
                ? `Non-veg +${formatCurrency(nonVegDifference)}`
                : `Non-veg −${formatCurrency(Math.abs(nonVegDifference))}`} / person / day
            </small>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------
   TRANSPORT
--------------------------------------------------------- */

function TicketSection({
  tickets, party, currentTicketKey, onSelectTicket, onChangeTravelDate, tripDate, tripDays = 1,
  minDate = "", maxDate = "", isReturn = false,
  pickupCityName = "", destinationName = "",
}) {
  const [modeFilter, setModeFilter] = useState("All");
  const [timeFilter, setTimeFilter] = useState("All");
  const [sort, setSort] = useState("price");
  const [pendingDateSwitch, setPendingDateSwitch] = useState(null);
  const modes = [...new Set(tickets.map((ticket) => ticket.mode).filter(Boolean))];
  const getTime = (ticket, arrival = false) => {
    const value = isReturn
      ? arrival ? ticket.returnArriveTime || ticket.arriveTime : ticket.returnDepartTime || ticket.departTime
      : arrival ? ticket.arriveTime : ticket.departTime;
    const [hour = 0, minute = 0] = String(value || "").split(":").map(Number);
    return hour * 60 + minute;
  };
  const getDuration = (ticket) => {
    const depart = getTime(ticket);
    const arrive = getTime(ticket, true) + (optionalNumber(isReturn ? ticket.returnArriveDayOffset : ticket.arriveDayOffset) ?? 0) * 1440;
    return arrive > depart ? arrive - depart : Infinity;
  };
  const filteredTickets = tickets.filter((ticket) => {
    if (modeFilter !== "All" && ticket.mode !== modeFilter) return false;
    if (timeFilter === "All") return true;
    if (!(isReturn ? ticket.returnDepartTime || ticket.departTime : ticket.departTime)) return true;
    const hour = Math.floor(getTime(ticket) / 60);
    return timeFilter === "Morning" ? hour >= 5 && hour < 12 : timeFilter === "Afternoon" ? hour >= 12 && hour < 17 : timeFilter === "Evening" ? hour >= 17 && hour < 21 : hour >= 21 || hour < 5;
  }).sort((a, b) => sort === "duration" ? getDuration(a) - getDuration(b)
    : sort === "time" ? getTime(a) - getTime(b)
      : optionFare(a, isReturn) - optionFare(b, isReturn));

  const visibleTickets = filteredTickets.filter((ticket) => ticketMatchesDate(ticket, tripDate));
  const otherDateItems = filteredTickets
    .filter((ticket) => !ticketMatchesDate(ticket, tripDate))
    .map((ticket) => {
      const nextLegDate = nearestDateForTicket(ticket, tripDate, minDate, maxDate);
      if (!nextLegDate) return null;
      const nextTripDate = isReturn ? datePlusDays(nextLegDate, -Math.max(0, tripDays - 1)) : nextLegDate;
      if (minDate && nextTripDate < minDate) return null;
      if (maxDate && nextTripDate > maxDate) return null;
      return { ticket, nextLegDate, nextTripDate };
    })
    .filter(Boolean);

  const renderTicketCard = (ticket, { isOtherDate = false, nextLegDate = "", nextTripDate = "" } = {}) => {
    const key = transportOptionKey(ticket);
    const selected = !isOtherDate && key === currentTicketKey;
    const depart = isReturn ? ticket.returnDepartTime || ticket.departTime : ticket.departTime;
    const arrive = isReturn ? ticket.returnArriveTime || ticket.arriveTime : ticket.arriveTime;
    const dayOffset = optionalNumber(isReturn ? ticket.returnArriveDayOffset : ticket.arriveDayOffset) ?? 0;
    const duration = getDuration(ticket);
    const Icon = modeIcon(ticket.mode);
    const reportPoint = isReturn ? ticket.returnReportPoint : ticket.reportPoint;
    const cardDate = isOtherDate ? nextLegDate : tripDate;
    const rate = isReturn ? ticket.returnPricing ?? ticket.pricing : ticket.pricing;
    const fare = party ? ticketQuote(rate, optionFare(ticket, isReturn), party) : { total: optionFare(ticket, isReturn) };

    return (
      <button
        type="button"
        key={`${key}-${isOtherDate ? nextLegDate : "main"}`}
        className={`to-ticket${selected ? " is-selected" : ""}${isOtherDate ? " is-other-date" : ""}`}
        aria-pressed={selected}
        disabled={Boolean(fare.message)}
        onClick={() => {
          if (isOtherDate) setPendingDateSwitch({ ticket, key, nextLegDate, nextTripDate });
          else onSelectTicket(key);
        }}
      >
        <span className="to-ticket-main">
          <span className="to-ticket-head">
            <span className="to-ticket-icon"><Icon aria-hidden="true" /></span>
            <span className="to-ticket-name">
              <strong>{ticket.name}</strong>
              <small>{ticket.className || "Standard"} · {ticket.mode}</small>
            </span>
            {isOtherDate
              ? <span className="to-ribbon is-other-date"><FiCalendar aria-hidden="true" /> {formatTripDate(nextLegDate)}</span>
              : null}
          </span>

          {(reportPoint || ticket.pickupType === "door") && (
            <span className="to-ticket-report">
              <FiMapPin aria-hidden="true" />
              <span>
                {reportPoint
                  ? <>Report at <b>{reportPoint}</b></>
                  : <><b>Door pickup available</b>{optionalNumber(ticket.doorPickupFee) > 0 ? ` (+${formatCurrency(ticket.doorPickupFee)})` : ""}</>}
                {depart ? <> · Departs <b>{depart}</b></> : null}
              </span>
            </span>
          )}

          {(depart || arrive) ? (
            <span className="to-ticket-route">
              <span className="to-stop"><b>{depart || "—"}</b><small>Depart</small></span>
              <span className="to-track" aria-hidden="true">
                <i />
                <em>{Number.isFinite(duration) ? `${Math.floor(duration / 60)}h ${duration % 60}m` : ""}</em>
                <i />
              </span>
              <span className="to-stop is-end"><b>{arrive || "—"}</b><small>{dayOffset > 0 ? `Arrive +${dayOffset}d` : "Arrive"}</small></span>
            </span>
          ) : (
            <span className="to-ticket-date">{cardDate ? formatTripDate(cardDate) : "Date not set"}</span>
          )}

          {(depart || arrive) && (
            <small className="to-ticket-date">
              {cardDate ? formatTripDate(cardDate) : "Date not set"}
              {dayOffset > 0 ? ` · Arrives ${formatTripDate(datePlusDays(cardDate, dayOffset))}` : ""}
            </small>
          )}
        </span>

        <span className="to-ticket-side">
          <small>
            {!ticket.pickupId
              ? "Local · group fare"
              : pickupCityName && destinationName
                ? (isReturn ? `${destinationName} → ${pickupCityName}` : `${pickupCityName} → ${destinationName}`)
                : "Group fare"}
          </small>
          <strong>{fare.message || formatCurrency(fare.total)}</strong>
          <span className="to-ticket-cta">
            {isOtherDate ? "Use this date" : selected ? <><FiCheck aria-hidden="true" /> Selected</> : "Select"}
          </span>
        </span>
      </button>
    );
  };

  return (
    <>
      <div className="to-panel-head">
        <div>
          <span>TRANSPORT{tripDate ? ` · ${formatTripDate(tripDate).toUpperCase()}` : ""}</span>
          <h2>{isReturn ? "Pick your ride home" : "Pick how you get there"}</h2>
        </div>
        <p>{visibleTickets.length} option{visibleTickets.length === 1 ? "" : "s"} on this date</p>
      </div>

      <div className="to-filterbar">
        {modes.length > 1 && (
          <label className="to-dd"><span>Mode</span>
            <select value={modeFilter} onChange={(event) => setModeFilter(event.target.value)}>
              {["All", ...modes].map((mode) => <option key={mode} value={mode}>{mode}</option>)}
            </select>
          </label>
        )}
        {modes.length > 1 && (
          <div className="to-chiprow" role="group" aria-label="Transport mode">
            {["All", ...modes].map((mode) => (
              <button type="button" key={mode} aria-pressed={modeFilter === mode} className={modeFilter === mode ? "active" : ""} onClick={() => setModeFilter(mode)}>{mode}</button>
            ))}
          </div>
        )}
        <label className="to-dd"><span>Time</span>
          <select value={timeFilter} onChange={(event) => setTimeFilter(event.target.value)}>
            {TIME_FILTERS.map(([time]) => <option key={time} value={time}>{time === "All" ? "Any time" : time}</option>)}
          </select>
        </label>
        <div className="to-chiprow" role="group" aria-label="Departure time">
          {TIME_FILTERS.map(([time, Icon]) => (
            <button type="button" key={time} aria-pressed={timeFilter === time} className={timeFilter === time ? "active" : ""} onClick={() => setTimeFilter(time)}>
              {Icon && <Icon aria-hidden="true" />}{time === "All" ? "Any time" : time}
            </button>
          ))}
        </div>
        <label className="to-sort">
          <span>Sort</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="price">Price</option>
            <option value="duration">Duration</option>
            <option value="time">Departure time</option>
          </select>
        </label>
      </div>

      <div className="to-list to-transport-list">
        {visibleTickets.map((ticket) => renderTicketCard(ticket))}
        {visibleTickets.length === 0 && (
          <p className="to-nothing"><FiSearch aria-hidden="true" /> No transport runs on {tripDate ? formatTripDate(tripDate) : "this date"} for these filters.</p>
        )}
      </div>

      {otherDateItems.length > 0 && (
        <div className="to-other-dates">
          <div className="to-other-dates-head">
            <div>
              <span>OTHER DATES</span>
              <h3>Available on nearby dates</h3>
            </div>
            <p>Select one to switch your travel date and move it to the top.</p>
          </div>
          <div className="to-list to-transport-list">
            {otherDateItems.map((item) => renderTicketCard(item.ticket, {
              isOtherDate: true,
              nextLegDate: item.nextLegDate,
              nextTripDate: item.nextTripDate,
            }))}
          </div>
        </div>
      )}

      {pendingDateSwitch && (
        <div className="to-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPendingDateSwitch(null); }}>
          <section className="to-date-modal" role="dialog" aria-modal="true" aria-labelledby="to-date-modal-title">
            <header>
              <div>
                <small>TRAVEL DATE CHANGE</small>
                <h2 id="to-date-modal-title">Change travel date for this transport?</h2>
              </div>
              <button type="button" aria-label="Close" onClick={() => setPendingDateSwitch(null)}>×</button>
            </header>
            <p className="to-date-modal-copy">
              <strong>{pendingDateSwitch.ticket.name}</strong> ({pendingDateSwitch.ticket.className || pendingDateSwitch.ticket.mode}) runs on{" "}
              <strong>{formatTripDate(pendingDateSwitch.nextLegDate)}</strong> instead of{" "}
              <strong>{formatTripDate(tripDate)}</strong>.
              {isReturn ? ` Switching updates your trip start date to ${formatTripDate(pendingDateSwitch.nextTripDate)}.` : ""}
            </p>
            <p className="to-date-modal-question">Do you want to change your travel date according to this transport?</p>
            <footer>
              <button type="button" className="to-modal-back" onClick={() => setPendingDateSwitch(null)}>No, keep current date</button>
              <button
                type="button"
                className="to-modal-save"
                onClick={() => {
                  onChangeTravelDate?.(pendingDateSwitch.nextTripDate, pendingDateSwitch.key, isReturn);
                  setPendingDateSwitch(null);
                }}
              >
                Yes, change date <FiArrowRight aria-hidden="true" />
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

function PickupDetailsCard({ pickup, pickupCityName, errors = {}, onChange }) {
  return (
    <div className="to-pickup-card">
      <div className="to-pickup-head">
        <div>
          <strong>Pickup details</strong>
          <small>Required for door pickup · City: {pickupCityName || "Selected city"}</small>
        </div>
      </div>
      <div className="to-pickup-grid">
        <label className="to-pickup-field to-pickup-full">
          <span>Address line *</span>
          <input
            type="text"
            value={pickup.address?.line || ""}
            maxLength={200}
            placeholder="House/flat no., building, street"
            onChange={(event) => onChange({ address: { line: event.target.value } })}
          />
          {errors.line && <small className="to-pickup-err" role="alert">{errors.line}</small>}
        </label>
        <label className="to-pickup-field">
          <span>Landmark / entrance (optional)</span>
          <input
            type="text"
            value={pickup.address?.landmark || ""}
            maxLength={100}
            placeholder="Near metro gate, hotel lobby, etc."
            onChange={(event) => onChange({ address: { landmark: event.target.value } })}
          />
          {errors.landmark && <small className="to-pickup-err" role="alert">{errors.landmark}</small>}
        </label>
        <label className="to-pickup-field">
          <span>PIN code *</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pickup.address?.pincode || ""}
            placeholder="6-digit PIN"
            onChange={(event) => onChange({ address: { pincode: event.target.value.replace(/\D/g, "").slice(0, 6) } })}
          />
          {errors.pincode && <small className="to-pickup-err" role="alert">{errors.pincode}</small>}
        </label>
        <label className="to-pickup-field">
          <span>Contact phone *</span>
          <input
            type="tel"
            value={pickup.contactPhone || ""}
            maxLength={20}
            placeholder="+91 9876543210"
            onChange={(event) => onChange({ contactPhone: event.target.value })}
          />
          {errors.contactPhone && <small className="to-pickup-err" role="alert">{errors.contactPhone}</small>}
        </label>
      </div>
    </div>
  );
}

function PickupDetailsModal({ pickup, pickupCityName, pickupErrors, tickets, onChange, onClose, onContinue, saving }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = "hidden";
    const initialFocus = dialogRef.current?.querySelector(".to-pickup-field input, .to-pickup-field select") ||
      dialogRef.current?.querySelector("button");
    initialFocus?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const controls = [...dialogRef.current.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex='-1'])")];
      if (!controls.length) return;
      const first = controls[0]; const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);
  const pickupPoints = [...new Map(tickets.flatMap((ticket) => (ticket.pickupPoints || []).map((point) => [point.id, point]))).values()];
  return (
    <div className="to-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="to-pickup-modal" role="dialog" aria-modal="true" aria-labelledby="to-pickup-title" ref={dialogRef}>
        <header><div><small>Transport pickup</small><h2 id="to-pickup-title">Pickup details</h2></div><button type="button" aria-label="Close pickup details" onClick={onClose}>×</button></header>
        <p className="to-pickup-confirmed">Pickup city confirmed: <strong>{pickupCityName || "Selected city"}</strong></p>
        {pickupPoints.length > 0 && <label className="to-pickup-field to-pickup-point"><span>Pickup point *</span>
          <select value={pickup.pointId || ""} onChange={(event) => onChange({ pointId: event.target.value })}>
            <option value="">Choose a pickup point</option>{pickupPoints.map((point) => <option key={point.id} value={point.id}>{point.name}</option>)}
          </select>{pickupErrors.pointId && <small className="to-pickup-err" role="alert">{pickupErrors.pointId}</small>}
        </label>}
        {(tickets.some((ticket) => ticket.pickupType === "door") || pickupPoints.length === 0) && <PickupDetailsCard pickup={pickup} pickupCityName={pickupCityName} errors={pickupErrors} onChange={onChange} />}
        <footer><button type="button" className="to-modal-back" onClick={onClose}>Back to plan</button><button type="button" className="to-modal-save" disabled={saving} onClick={onContinue}>{saving ? "Saving…" : "Save & continue"} <FiArrowRight aria-hidden="true" /></button></footer>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------
   PLACES AND ACTIVITIES
--------------------------------------------------------- */

const BEST_TIME_ICON = {
  Morning: FiSunrise,
  Afternoon: FiSun,
  Evening: FiSunset,
  Night: FiMoon,
};

function ActivityOptionsSection({ destination, tripData, rules, budgetCap, currentTotal, onChange, onRaiseBudget, scheduleContext }) {
  const [previewPlace, setPreviewPlace] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const places = destination?.planner?.places || [];
  const activities = resolvePlaceActivityKeys(destination, tripData?.activities || []);
  const categories = ["All", ...(destination?.planner?.interests || []).map((interest) => interest.name)];
  const party = getPartyUnits(tripData || {}, rules);
  const quoteActivities = (keys) => party ? activityQuote(destination, { activities: keys }, party) : { total: 0 };
  const existingActivityTotal = quoteActivities(activities).total;
  const overBudget = (quote) => Number.isFinite(currentTotal)
    ? Math.max(0, currentTotal + quote.total - existingActivityTotal - budgetCap) : 0;
  const selectedPlaces = (keys) => places.filter((place) => {
    const key = String(place.id || place.name || "");
    return keys.includes(key) || (place.activities || []).some((item) => keys.includes(`${key}:${item.id}`));
  });
  const canSchedule = (keys) => {
    const selected = selectedPlaces(keys);
    const interests = [...new Set(selected.map((place) => place.interest).filter(Boolean))];
    const result = generateTripSchedule(destination, Number(tripData?.days) || 1, interests, rules, keys,
      scheduleContext || tripScheduleContext({ tripData }));
    const unscheduled = new Set((result.unscheduled || []).map((place) => String(place.id || place.name || "")));
    return selected.every((place) => !unscheduled.has(String(place.id || place.name || "")));
  };
  const hasBudgetLocked = places.some((place) => {
    const placeId = String(place.id || place.name || "");
    if (activities.includes(placeId)) return false;
    return (place.activities?.length ? place.activities : [null]).some((activity) => {
      const key = activity ? `${placeId}:${activity.id}` : placeId;
      if (activities.includes(key)) return false;
      const proposed = [...activities, key];
      if (!canSchedule(proposed)) return false;
      const quote = quoteActivities(proposed);
      return !quote.message && overBudget(quote) > 0;
    });
  });
  const toggle = (key, placeId) => {
    const isPlaceVisitOnly = key === placeId;
    if (!isPlaceVisitOnly && activities.includes(placeId)) return;
    if (activities.includes(key)) {
      onChange(activities.filter((item) => item !== key));
      return;
    }
    const base = isPlaceVisitOnly
      ? activities.filter((item) => item !== placeId && !item.startsWith(`${placeId}:`))
      : activities;
    const next = [...base, key];
    if (!quoteActivities(next).message && canSchedule(next)) onChange(next);
  };
  const visiblePlaces = places.filter((place) => (!place.activities?.length ? filter === "All" || place.interest === filter : place.activities.some((activity) => filter === "All" || activity.interest === filter)) &&
    `${place.name} ${place.description || ""} ${(place.activities || []).map((activity) => `${activity.name} ${activity.description || ""}`).join(" ")}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <section className="to-panel">
      <div className="to-panel-head">
        <div>
          <span>PLACES & ACTIVITIES</span>
          <h2>Choose what to do</h2>
        </div>
        <p>{activities.length} selected</p>
      </div>

      <div className="to-filterbar">
        <label className="to-search">
          <FiSearch aria-hidden="true" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search places or activities" aria-label="Search places or activities" />
        </label>
        <label className="to-dd"><span>Category</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <div className="to-chiprow" role="group" aria-label="Interest">
          {categories.map((category) => (
            <button type="button" key={category} aria-pressed={filter === category} className={filter === category ? "active" : ""} onClick={() => setFilter(category)}>{category}</button>
          ))}
        </div>
      </div>

      {hasBudgetLocked && (
        <div className="to-upsell">
          <span><FiTag aria-hidden="true" /></span>
          <div>
            <strong>Raise your budget to unlock more experiences</strong>
            <small>Some activities are just over your current budget.</small>
          </div>
          <button type="button" onClick={onRaiseBudget}>Raise budget</button>
        </div>
      )}

      {previewPlace && <PhotoViewer photos={[previewPlace.image]} title={previewPlace.name} onClose={() => setPreviewPlace(null)} />}
      <div className="to-places">
        {visiblePlaces.map((place) => {
          const placeId = String(place.id || place.name || "");
          const isVisitOnly = activities.includes(placeId);
          const visitLabel = place.admissionPricing?.mode === "free" ||
            (!place.admissionPricing && !Number(place.entryCostPerPerson)) ? "Visit only" : "Entry ticket";
          const activityRows = (place.activities || []).filter((activity) => filter === "All" || activity.interest === filter);
          const rows = [null, ...activityRows];
          const pickedHere = (isVisitOnly ? 1 : 0) + activityRows.filter((activity) => activities.includes(`${placeId}:${activity.id}`)).length;
          const bestTime = normalizeBestTime(place.bestTimeOfDay) || normalizeBestTime(place.bestTime);
          const showBestTime = bestTime && bestTime !== "Any";
          const BestTimeIcon = BEST_TIME_ICON[bestTime] || FiClock;
          return (
            <article key={placeId} className={`to-place${pickedHere ? " has-picks" : ""}`}>
              <div className="to-place-media">
                {place.image
                  ? <img src={place.image} alt={place.name} loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                  : <span aria-hidden="true"><FiMapPin /></span>}
                {place.image && <button type="button" className="to-view-btn" onClick={() => setPreviewPlace(place)} aria-label={`View ${place.name} photo`}><FiMaximize2 aria-hidden="true" /> View</button>}
                {place.interest && <em>{place.interest}</em>}
                {pickedHere > 0 && <b><FiCheck aria-hidden="true" /> {isVisitOnly ? visitLabel : `${pickedHere} added`}</b>}
              </div>
              <div className="to-place-body">
                <h3>{place.name}</h3>
                {place.description && <p>{place.description}</p>}
                {(Number(place.durationHours) > 0 || showBestTime) && (
                  <div className="to-place-meta">
                    {showBestTime && (
                      <span className={`to-place-daytime is-${bestTime.toLowerCase()}`}>
                        <BestTimeIcon aria-hidden="true" /> {bestTime}
                      </span>
                    )}
                    {Number(place.durationHours) > 0 && (
                      <small className="to-place-time">
                        <FiClock aria-hidden="true" /> About {place.durationHours} hour{Number(place.durationHours) === 1 ? "" : "s"}
                      </small>
                    )}
                  </div>
                )}

                <div className="to-acts">
                  {rows.map((activity) => {
                    const key = activity ? `${placeId}:${activity.id}` : placeId;
                    const checked = activities.includes(key);
                    const visitOnlyBlocked = Boolean(activity && isVisitOnly);
                    const proposed = activity
                      ? [...activities, key]
                      : [...activities.filter((item) => item !== placeId && !item.startsWith(`${placeId}:`)), placeId];
                    const scheduleFits = checked || (!visitOnlyBlocked && canSchedule(proposed));
                    const nextQuote = quoteActivities(proposed);
                    const itemQuote = quoteActivities([key]);
                    const pricing = activity?.pricing ?? (!activity ? place.admissionPricing : undefined);
                    const notice = itemQuote.message || (!checked && nextQuote.message);
                    const overBy = overBudget(nextQuote);
                    const budgetLocked = !notice && !checked && !visitOnlyBlocked && scheduleFits && overBy > 0;
                    const locked = !checked && (notice || visitOnlyBlocked || !scheduleFits || budgetLocked);
                    return (
                      <div className={`to-act${checked ? " is-on" : ""}${locked ? " is-locked" : ""}${!activity ? " is-visit-only" : ""}`} key={key}>
                        <label>
                          <input type="checkbox" checked={checked} disabled={locked} onChange={() => toggle(key, placeId)} />
                          <span className="to-act-check" aria-hidden="true"><FiCheck /></span>
                          <span className="to-act-name">
                            {activity ? activity.name : visitLabel}
                          </span>
                          <span className="to-act-price">{notice ? "Unavailable" : pricing?.mode === "venue" ? "Pay at venue" :
                            itemQuote.total > 0 ? <>{formatCurrency(itemQuote.total)}<small> for your group</small></> : "Free"}</span>
                        </label>
                        {locked && (
                          <p className="to-act-lock">
                            <FiLock aria-hidden="true" />
                            {notice || (visitOnlyBlocked
                              ? `${visitLabel} selected — uncheck ${visitLabel} to choose activities`
                              : budgetLocked
                                ? `+${formatCurrency(overBy)} over your budget`
                                : "Does not fit this schedule")}
                            {budgetLocked && <button type="button" onClick={onRaiseBudget}>Raise budget to unlock</button>}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
        {visiblePlaces.length === 0 && (
          <p className="to-nothing"><FiSearch aria-hidden="true" /> {places.length ? "No places match your search." : "No places have been added for this destination yet."}</p>
        )}
      </div>
    </section>
  );
}
