// AccountWishlist: /account/wishlist. The saved destinations (same list as the heart drawer in the navbar).
import { Link } from "react-router-dom";
import { useWishlist } from "../../context/WishlistContext";
import { useDestinations, destinationPath } from "../../services/destinationService";

export default function AccountWishlist() {
  const { wishlist, loading, error, removeFromWishlist } = useWishlist();
  const { getById } = useDestinations();
  const items = wishlist
    .map((saved) => ({ saved, destination: getById(saved.id) }))
    .filter(({ destination }) => destination && destination.published !== false);

  return (
    <section className="account-card">
      <div className="account-section-heading"><div><span>SAVED FOR LATER</span><h2>Wishlist ({items.length})</h2></div><Link to="/destinations">Find destinations</Link></div>
      {error && <p className="account-message error" role="alert">{error}</p>}
      {loading ? <p className="account-empty" role="status">Loading your wishlist...</p>
        : items.length === 0 ? <p className="account-empty">You have not saved any destination yet. Tap the heart on a destination to save it here.</p>
        : (
          <div className="account-wish-grid">
            {items.map(({ saved, destination }) => (
              <article className="account-wish-card" key={saved.id}>
                <Link to={destinationPath(destination)}><img src={destination.image || saved.image} alt={destination.name} /></Link>
                <div>
                  <strong>{destination.name}</strong>
                  <div>
                    <Link className="account-linkbtn" to={destinationPath(destination)}>Open</Link>{" "}
                    <button type="button" className="account-btn danger" onClick={() => removeFromWishlist(saved.id)}>Remove</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
    </section>
  );
}
