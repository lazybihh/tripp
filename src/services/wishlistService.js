// Purpose: Manages customer and guest wishlists in local storage or through the API.
import { storage, createPageService } from "./storage";
import { API_MODE, api } from "./api";
/* ---------------------------------------------------------
   WISHLIST   customer-owned destination references
--------------------------------------------------------- */
const GUEST_WISHLIST_KEY = "siteWishlist_v1:guest";
const wishlistKey = (customerId) => `siteWishlist_v1:${customerId || "guest"}`;
const readWishlist = (customerId) => {
  const rows = storage.getJSON(wishlistKey(customerId), []);
  return Array.isArray(rows) ? rows.filter((item) => item && item.id) : [];
};
const writeWishlist = (customerId, items) => storage.setJSON(wishlistKey(customerId), items);

export const wishlistService = {
  getLocal(customerId) {
    return readWishlist(customerId);
  },
  async list(customer) {
    if (!API_MODE || !customer) return readWishlist(API_MODE ? null : customer?.id);

    const guestItems = readWishlist(null);
    for (const item of guestItems) {
      await api("/wishlist", {
        method: "POST",
        body: { destinationId: item.id },
      });
    }
    if (guestItems.length) storage.remove(GUEST_WISHLIST_KEY);

    const items = await api("/wishlist/mine");
    if (!Array.isArray(items) || items.some((item) => typeof item?.destinationId !== "string")) {
      throw new Error("The server returned an invalid wishlist.");
    }
    const normalized = items.map((item) => ({ id: item.destinationId }));
    writeWishlist(customer.id, normalized);
    return normalized;
  },
  async add(item, customer) {
    const destinationId = String(item?.id || "");
    if (!destinationId) throw new Error("Choose a destination first.");
    if (API_MODE && customer) {
      await api("/wishlist", { method: "POST", body: { destinationId } });
      return this.list(customer);
    }
    const current = readWishlist(customer?.id);
    if (!current.some((saved) => saved.id === destinationId)) {
      writeWishlist(customer?.id, [...current, { id: destinationId }]);
    }
    return readWishlist(customer?.id);
  },
  async remove(destinationId, customer) {
    if (API_MODE && customer) {
      await api(`/wishlist/${encodeURIComponent(destinationId)}`, { method: "DELETE" });
      const items = (await this.list(customer)).filter((item) => item.id !== destinationId);
      writeWishlist(customer.id, items);
      return items;
    }
    const items = readWishlist(customer?.id).filter((item) => item.id !== destinationId);
    writeWishlist(customer?.id, items);
    return items;
  },
  async clear(customer) {
    if (API_MODE && customer) {
      await api("/wishlist/mine", { method: "DELETE" });
      writeWishlist(customer.id, []);
      return [];
    }
    storage.remove(wishlistKey(customer?.id));
    return [];
  },
  async has(destinationId, customer) {
    if (API_MODE && customer) {
      const result = await api(`/wishlist/check/${encodeURIComponent(destinationId)}`);
      if (typeof result?.wishlisted !== "boolean") {
        throw new Error("The server returned an invalid wishlist status.");
      }
      return result.wishlisted;
    }
    return readWishlist(customer?.id).some((item) => item.id === destinationId);
  },
};


// Editable wishlist drawer text is stored in its own WishlistContent model.
const wishlistContentDefaults = {
  "wishlist.main.text1": "YOUR COLLECTION",
  "wishlist.main.text2": "Wishlist",
  "wishlist.main.tip1": "Close wishlist",
  "wishlist.main.text3": "Nothing saved",
  "wishlist.main.text4": "yet.",
  "wishlist.main.text5": "Save destinations you love and they'll appear here.",
  "wishlist.main.link1": "/explore",
  "wishlist.main.text6": "Explore destinations",
  "wishlist.main.text7": "View",
  "wishlist.main.link2": "/explore",
  "wishlist.main.text8": "Discover more",
  "wishlist.main.link3": "/trip-plan",
  "wishlist.main.text9": "Plan my trip"
};
export const wishlistContentService = createPageService({
  endpoint: "/wishlist/content",
  defaults: wishlistContentDefaults,
  storageKey: "page:wishlist",
});
export default wishlistContentService;
