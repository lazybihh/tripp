// WishlistContext: Application module for context/WishlistContext.jsx.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthContext";
import { wishlistService } from "../services/wishlistService";

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { customer, loading: authLoading } = useAuth();
  const accountId = customer?.id || null;
  const [wishlistData, setWishlistData] = useState({ accountId: null, items: [] });
  const [loadedAccountId, setLoadedAccountId] = useState(undefined);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [error, setError] = useState("");
  const loading = authLoading || !hasLoaded || loadedAccountId !== accountId;
  const wishlist = useMemo(
    () => wishlistData.accountId === accountId ? wishlistData.items : [],
    [accountId, wishlistData]
  );

  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;

    wishlistService.list(customer)
      .then((items) => {
        if (!active) return;
        setWishlistData({ accountId, items });
        setError("");
      })
      .catch((cause) => {
        if (!active) return;
        setWishlistData({ accountId, items: wishlistService.getLocal(accountId) });
        setError(cause.message || "Could not load your wishlist.");
      })
      .finally(() => {
        if (active) {
          setLoadedAccountId(accountId);
          setHasLoaded(true);
        }
      });

    return () => { active = false; };
  }, [accountId, authLoading, customer]);

  const mutate = useCallback(async (action) => {
    setError("");
    try {
      setWishlistData({ accountId, items: await action() });
      return true;
    } catch (cause) {
      setError(cause.message || "Could not update your wishlist.");
      setWishlistOpen(true);
      return false;
    }
  }, [accountId]);

  const addToWishlist = useCallback(
    (item) => mutate(() => wishlistService.add(item, customer)),
    [customer, mutate]
  );
  const removeFromWishlist = useCallback(
    (id) => mutate(() => wishlistService.remove(id, customer)),
    [customer, mutate]
  );
  const toggleWishlist = useCallback(
    (item) => wishlist.some((saved) => String(saved.id) === String(item.id))
      ? removeFromWishlist(item.id)
      : addToWishlist(item),
    [addToWishlist, removeFromWishlist, wishlist]
  );
  const clearWishlist = useCallback(
    () => mutate(() => wishlistService.clear(customer)),
    [customer, mutate]
  );
  const isWishlisted = useCallback(
    (id) => wishlist.some((item) => String(item.id) === String(id)),
    [wishlist]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistOpen,
        loading,
        error,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        clearWishlist,
        isWishlisted,
        openWishlist: () => setWishlistOpen(true),
        closeWishlist: () => setWishlistOpen(false),
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside WishlistProvider.");
  return context;
};
