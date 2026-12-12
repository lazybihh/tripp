import { hotelMatchesStay, hotelStars } from "./plannerService.js";
import { resolvePlaceActivityKeys } from "../../shared/migratePlaces.js";

// Trip creation snapshot helpers used by the review and booking flow.

export const FALLBACK_PLACE_IMAGE =
  "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=900&q=85";

export const FALLBACK_HOTEL_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=90";

export const EMPTY_PICKUP = {
  ownTransport: false,
  cityId: "",
  cityName: "",
  address: { line: "", landmark: "", pincode: "" },
  pointId: "",
  contactPhone: "",
};

export const createEmptyPickup = (overrides = {}) => ({
  ...EMPTY_PICKUP,
  ...overrides,
  address: { ...EMPTY_PICKUP.address, ...(overrides?.address || {}) },
});

// Not the same as utils/format.js formatCurrency (that one rounds and prints "Unavailable"), so it stays local.
import { currencySymbol } from "./siteSettings.js";
export const formatCurrency = (number) =>
  `${currencySymbol()}${Number(number || 0).toLocaleString("en-IN")}`;

export const findManagedDestination = (publishedDestinations, tripData) =>
  publishedDestinations.find((item) =>
    item.id === tripData?.destinationId ||
    item.slug === tripData?.destination ||
    item.name.toLowerCase() === String(tripData?.destination || "").toLowerCase()
  );

// The destination shape the page works with (call only when the destination is plannable).
export const toPlannableDestination = (managedDestination) => ({
  ...managedDestination,
  country: managedDestination.country || managedDestination.state || "",
  images: [managedDestination.image].filter(Boolean),
  planner: managedDestination.planner,
  places: managedDestination.planner.places,
  hotels: managedDestination.planner.hotels,
});

export const getSelectedCategorySlides = (destination, selectedActivities) => {
  if (!Array.isArray(selectedActivities) || !selectedActivities.length) return [];

  const places = destination?.planner?.places || [];
  const interests = destination?.planner?.interests || [];
  const selectedKeys = resolvePlaceActivityKeys(destination, selectedActivities);
  const seenCategories = new Set();
  const slides = [];

  selectedKeys.forEach((key) => {
    const separator = key.indexOf(":");
    const place = places.find((item) =>
      String(item.id || item.name) === (separator < 0 ? key : key.slice(0, separator))
    );
    if (!place) return;

    const activity = separator < 0
      ? null
      : (place.activities || []).find((item) => String(item.id) === key.slice(separator + 1));
    const categoryName = activity?.interest || place.interest;
    if (!categoryName || seenCategories.has(categoryName)) return;
    seenCategories.add(categoryName);

    const category = interests.find((item) => item.name === categoryName);
    if (typeof category?.image === "string" && category.image.trim()) {
      slides.push({ category: categoryName, image: category.image });
    }
  });

  return slides;
};

export const pickStayHotels = (destination, stay) => {
  const hotels = destination?.planner?.hotels || [];
  const candidates = hotels.filter((hotel) => hotelMatchesStay(hotel, stay));
  return candidates.length ? candidates : hotels;
};

// The hotel the customer chose, or the cheapest one; adds stars and a display price.
export const pickSelectedHotel = (stayHotels, wantedHotelId) => {
  const hotel =
    stayHotels.find((item) => item.id === wantedHotelId) ||
    stayHotels.reduce(
      (cheapest, item) =>
        !cheapest ||
        Number(item.pricePerPersonPerDay ?? item.pricePerNight) <
          Number(cheapest.pricePerPersonPerDay ?? cheapest.pricePerNight)
          ? item
          : cheapest,
      null
    );
  return hotel
    ? {
        ...hotel,
        stars: hotelStars(hotel),
        price: formatCurrency(hotel.pricePerPersonPerDay ?? hotel.pricePerNight),
      }
    : null;
};

export const ticketLabel = (ticket) => `${ticket.name}${ticket.className ? ` · ${ticket.className}` : ""}`;

// The saved copy of the trip: everything the booking pages need (icons removed so it can be stored as JSON).
export const buildTripSnapshot = ({
  tripData, adults, kids, kidAges, travellers, managedDestination, destination,
  selectedHotel, selectedTicket, selectedTicketKey, selectedReturnTicketKey, outboundLeg, returnLeg, ticketCost, totalBudget, itinerary, unscheduled,
}) =>
  !tripData || !selectedHotel
    ? tripData
    : {
        ...tripData,
        adults,
        kids,
        kidAges,
        travellers,
        destinationId: managedDestination.id,
        country: tripData.country || destination.country,
        image:
          tripData.image ||
          destination.images[0] ||
          destination.planner.places?.[0]?.image ||
          FALLBACK_PLACE_IMAGE,
        hotel: selectedHotel,
        transportOption: selectedTicketKey,
        outbound: outboundLeg || tripData.outbound,
        return: returnLeg || tripData.return,
        transportName: selectedTicket?.name || "",
        transportClass: selectedTicket?.className || "",
        transportPrice: selectedTicket ? ticketCost(selectedTicket) : 0,
        totalBudget,
        unscheduled,
        itinerary: itinerary.map(({ schedule, ...day }) => ({
          ...day,
          schedule: schedule.map((activity) =>
            Object.fromEntries(
              Object.entries(activity).filter(([key]) => key !== "icon")
            )
          ),
        })),
      };
