// WishlistDrawer: Application module for components/WishlistDrawer.jsx.
import { Link } from "react-router-dom";
import {
  FiX,
  FiHeart,
  FiTrash2,
  FiArrowUpRight,
  FiMapPin,
  FiStar,
  FiCompass,
} from "react-icons/fi";

import { useWishlist } from "../context/WishlistContext";

import "./WishlistDrawer.css";
import { useContent } from "../hooks/useAsync";
import { wishlistContentService as pageContentService } from "../services/wishlistService";
import { useDestinations, destinationPath } from "../services/destinationService";

const WishlistDrawer = () => {
  const { t } = useContent(pageContentService);
  const {
    wishlist,
    wishlistOpen,
    loading,
    error,
    closeWishlist,
    removeFromWishlist,
  } = useWishlist();
  const { getById } = useDestinations();
  const destinations = wishlist
    .map((item) => getById(item.id))
    .filter((destination) => destination && destination.published !== false);

  return (
    <>
      {/* BACKDROP */}
      <div
        className={`wishlist-backdrop ${
          wishlistOpen ? "show" : ""
        }`}
        onClick={closeWishlist}
      />

      {/* DRAWER */}
      <aside
        className={`wishlist-drawer ${
          wishlistOpen ? "open" : ""
        }`}
      >
        {/* HEADER */}
        <div className="wishlist-drawer-header">

          <div>
            <span className="wishlist-drawer-label">
              {t("wishlist.main.text1")}
            </span>

            <h2>
              {t("wishlist.main.text2")}
              <span>{destinations.length}</span>
            </h2>
          </div>

          <button
            className="wishlist-close"
            onClick={closeWishlist}
            aria-label={t("wishlist.main.tip1")}
          >
            <FiX />
          </button>

        </div>

        {/* CONTENT */}
        <div className="wishlist-drawer-content">

          {error && <p role="alert" className="wishlist-error">{error}</p>}

          {loading ? (
            <p role="status">Loading wishlist...</p>
          ) : destinations.length === 0 ? (
            <div className="wishlist-drawer-empty">

              <div className="wishlist-empty-icon">
                <FiHeart />
              </div>

              <h3>
                {t("wishlist.main.text3")}
                <br />
                <em>{t("wishlist.main.text4")}</em>
              </h3>

              <p>
                {t("wishlist.main.text5")}
              </p>

              {t("wishlist.main.text6") && (<Link
                to={t("wishlist.main.link1")}
                onClick={closeWishlist}
                className="wishlist-explore-btn"
              >
                <FiCompass />
                {t("wishlist.main.text6")}
                <FiArrowUpRight />
              </Link>)}

            </div>
          ) : (
            <div className="wishlist-items">

              {destinations.map((item) => (
                <div
                  className="wishlist-drawer-item"
                  key={item.id}
                >

                  {/* IMAGE */}
                  <Link
                    to={destinationPath(item)}
                    onClick={closeWishlist}
                    className="wishlist-item-image"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                    />
                  </Link>

                  {/* INFO */}
                  <div className="wishlist-item-info">

                    <div className="wishlist-item-top">

                      <div>
                        <span className="wishlist-item-category">
                          {item.category}
                        </span>

                        <Link
                          to={destinationPath(item)}
                          onClick={closeWishlist}
                        >
                          <h3>{item.name}</h3>
                        </Link>
                      </div>

                      <button
                        className="wishlist-delete"
                        onClick={() =>
                          removeFromWishlist(item.id)
                        }
                        aria-label={`Remove ${item.name}`}
                      >
                        <FiTrash2 />
                      </button>

                    </div>

                    <div className="wishlist-item-location">
                      <FiMapPin />
                      {item.state}
                    </div>

                    <div className="wishlist-item-bottom">

                      <span className="wishlist-item-rating">
                        <FiStar />
                        {item.rating}
                      </span>

                      {t("wishlist.main.text7") && (<Link
                        to={destinationPath(item)}
                        onClick={closeWishlist}
                        className="wishlist-item-view"
                      >
                        {t("wishlist.main.text7")}
                        <FiArrowUpRight />
                      </Link>)}

                    </div>

                  </div>

                </div>
              ))}

            </div>
          )}

        </div>

        {/* FOOTER */}
        {wishlist.length > 0 && (
          <div className="wishlist-drawer-footer">

            {t("wishlist.main.text8") && (<Link
              to={t("wishlist.main.link2")}
              onClick={closeWishlist}
              className="drawer-explore-link"
            >
              <FiCompass />
              {t("wishlist.main.text8")}
            </Link>)}

            {t("wishlist.main.text9") && (<Link
              to={t("wishlist.main.link3")}
              onClick={closeWishlist}
              className="drawer-plan-btn"
            >
              {t("wishlist.main.text9")}
              <FiArrowUpRight />
            </Link>)}

          </div>
        )}

      </aside>
    </>
  );
};

export default WishlistDrawer;