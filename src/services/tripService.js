// Purpose: Manages admin trip packages and customer trip-planner drafts.
import { storage, createCollection, makeId } from "./storage";
import { API_MODE, api } from "./api";
/* ---------------------------------------------------------
   TRIPS      (admin trip packages)  { id, name, location, duration, price, status }
   Old records keep their numeric ids; new ones get string ids.
--------------------------------------------------------- */
const DEFAULT_TRIPS = [
  { id: 1, name: "Dubai Escape", location: "Dubai", duration: "5 Days / 4 Nights", price: "₹45,000", status: "Active" },
  { id: 2, name: "Paris Tour", location: "Paris", duration: "7 Days / 6 Nights", price: "₹85,000", status: "Active" },
  { id: 3, name: "Bali Adventure", location: "Bali", duration: "6 Days / 5 Nights", price: "₹62,000", status: "Active" },
];
const TRIPS_KEY = "adminTrips";
const tripStore = createCollection(TRIPS_KEY, { idPrefix: "TR", endpoint: "/trips" });

const localTripsService = {
  ...tripStore,
  async list() {
    if (storage.getRaw(TRIPS_KEY) === null) return DEFAULT_TRIPS; // never saved yet
    return tripStore.list();
  },
  async get(id) {
    return (await this.list()).find((trip) => String(trip.id) === String(id)) || null;
  },
  async create(data) {
    const current = await this.list();
    const row = { ...data, id: makeId("TR"), createdAt: new Date().toISOString() };
    storage.setJSON(TRIPS_KEY, [...current, row]);
    return row;
  },
  async update(id, patch) {
    const current = await this.list();
    if (!current.some((trip) => String(trip.id) === String(id))) throw new Error("This trip no longer exists.");
    const next = current.map((trip) => (String(trip.id) === String(id) ? { ...trip, ...patch, id: trip.id } : trip));
    storage.setJSON(TRIPS_KEY, next);
    return next.find((trip) => String(trip.id) === String(id));
  },
  async remove(id) {
    storage.setJSON(TRIPS_KEY, (await this.list()).filter((trip) => String(trip.id) !== String(id)));
  },
};

export const tripsService = API_MODE ? tripStore : localTripsService;

const LAST_PICKUP_KEY = "tripperLastPickupCity";
export const pickupCityStorage = {
  get(customerId) {
    if (customerId) {
      const perUser = storage.getRaw(`${LAST_PICKUP_KEY}:${customerId}`);
      if (perUser) return perUser;
    }
    return storage.getRaw(LAST_PICKUP_KEY) || "";
  },
  set(cityId, customerId) {
    if (!cityId) return;
    try {
      if (customerId) storage.setRaw(`${LAST_PICKUP_KEY}:${customerId}`, cityId);
      else storage.setRaw(LAST_PICKUP_KEY, cityId);
    } catch {
      // ignore storage quota errors
    }
  },
};

/* ---------------------------------------------------------
   TRIP PLANNER DRAFT  (the trip being planned right now)
   The browser copy is an offline cache; signed-in customers also sync it
   with the customer-owned draft endpoint.
--------------------------------------------------------- */
export const tripDraftService = {
  getLocal(customerId) {
    if (API_MODE) {
      const ownerId = storage.getRaw("tripperTripCustomerId");
      if (customerId && ownerId && ownerId !== customerId) return null;
      if (!customerId && ownerId) return storage.getJSON("tripperTrip:guest", null);
    }
    return storage.getJSON("tripperTrip", null);
  },
  async get(customerId) {
    const localDraft = this.getLocal(customerId);
    if (!API_MODE) return localDraft;
    if (!customerId) return localDraft;

    let remoteDraft;
    try {
      remoteDraft = await api("/trip-drafts/mine");
    } catch (error) {
      if (error.status === 401) return this.getLocal(null);
      throw error;
    }

    if (remoteDraft !== null && (!remoteDraft || typeof remoteDraft !== "object" || !("data" in remoteDraft))) {
      throw new Error("The server returned an invalid trip draft.");
    }
    if (remoteDraft?.data) {
      if (typeof remoteDraft.data !== "object" || Array.isArray(remoteDraft.data)) {
        throw new Error("The server returned an invalid trip draft.");
      }
      storage.setJSON("tripperTrip", remoteDraft.data);
      storage.setRaw("tripperTripCustomerId", customerId);
      return remoteDraft.data;
    }

    if (!localDraft) return null;
    return this.set(localDraft, customerId);
  },
  saveLocal(trip, customerId) {
    const ownerId = storage.getRaw("tripperTripCustomerId");
    const existing = this.getLocal(customerId);
    const draft = { ...(existing || {}), ...trip };
    if (API_MODE && !customerId && ownerId) {
      storage.setJSON("tripperTrip:guest", draft);
      return draft;
    }
    storage.setJSON("tripperTrip", draft);
    if (API_MODE && customerId) storage.setRaw("tripperTripCustomerId", customerId);
    return draft;
  },
  async sync(draft, customerId) {
    if (!API_MODE || !customerId) return draft;
    const saved = await api("/trip-drafts/mine", { method: "PUT", body: { data: draft } });
    return saved?.data || draft;
  },
  async set(trip, customerId) {
    return this.sync(this.saveLocal(trip, customerId), customerId);
  },
  async clear(customerId) {
    const ownerId = storage.getRaw("tripperTripCustomerId");
    if (API_MODE && customerId && ownerId && ownerId !== customerId) return;
    if (API_MODE && !customerId && ownerId) {
      storage.remove("tripperTrip:guest");
      return;
    }
    storage.remove("tripperTrip");
    storage.remove("tripperTripCustomerId");
    if (!API_MODE || !customerId || (ownerId && ownerId !== customerId)) return;
    try {
      await api("/trip-drafts/mine", { method: "DELETE" });
    } catch (error) {
      if (error.status !== 401) throw error;
    }
  },
};
