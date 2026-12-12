// Navbar: Application module for components/Navbar.jsx.

import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  FiHeart,
  FiMenu,
  FiX,
  FiUser,
  FiChevronDown,
  FiLogOut,
} from "react-icons/fi";

import { useWishlist } from "../context/WishlistContext";
import { useSiteSettings } from "../hooks/useSiteSettings";
import { useAuth } from "../context/AuthContext";

import "./Navbar.css";
import sharedDefaults from "../services/sharedDefaults";

const Navbar = () => {
  const t = (key) => sharedDefaults[key] ?? "";
  const { siteName } = useSiteSettings();
  const brand = siteName || `${t("navbar.main.text1")} ${t("navbar.main.text2")}`.trim();
  const { customer, loading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showNavbar, setShowNavbar] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  const {
    wishlist,
    openWishlist,
  } = useWishlist();

  const closeMenu = () => {
    setMenuOpen(false);
  };

  // the desktop account dropdown is a <details>: close it after a choice
  const closeAccountMenu = (event) => {
    event.currentTarget.closest("details")?.removeAttribute("open");
    closeMenu();
  };

  const handleLogout = async () => {
    try {
      await logout();
      closeMenu();
    } catch (error) {
      alert(error.message);
    }
  };

  /* ================= SCROLL NAVBAR ================= */

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // The navbar is always visible at the very top of the page
      if (currentScrollY <= 20) {
        setShowNavbar(true);
      }

      // Neeche scroll → navbar hide
      else if (currentScrollY > lastScrollY) {
        setShowNavbar(false);
        setMenuOpen(false);
      }

      // Upar scroll → navbar show
      else {
        setShowNavbar(true);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [lastScrollY]);

  return (
    <header
      className={`trip-navbar-wrap ${
        showNavbar
          ? "navbar-visible"
          : "navbar-hidden"
      }`}
    >
      <nav className="trip-navbar">

        {/* ================= LOGO ================= */}

        {brand && (<Link
          to={t("navbar.main.link1")}
          className="trip-logo"
          onClick={closeMenu}
        >
          <span className="trip-logo-icon">
            <svg
              viewBox="0 0 64 64"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="
                  M32 5
                  L38 26
                  L57 34
                  L57 40
                  L38 36
                  L38 53
                  L47 59
                  L47 62
                  L32 55
                  L17 62
                  L17 59
                  L26 53
                  L26 36
                  L7 40
                  L7 34
                  L26 26
                  Z
                "
                fill="currentColor"
              />
            </svg>
          </span>

          <span className="trip-logo-text">
            <strong>{brand}</strong>
          </span>
        </Link>)}


        {/* ================= DESKTOP NAV ================= */}

        <div className="trip-nav-links">

          {t("navbar.main.text3") && (<NavLink
            to={t("navbar.main.link2")}
            className={({ isActive }) =>
              `trip-nav-link ${
                isActive ? "active" : ""
              }`
            }
          >
            {t("navbar.main.text3")}
          </NavLink>)}


          {t("navbar.main.text4") && (<NavLink
            to={t("navbar.main.link3")}
            className={({ isActive }) =>
              `trip-nav-link ${
                isActive ? "active" : ""
              }`
            }
          >
            {t("navbar.main.text4")}
          </NavLink>)}


         

          {t("navbar.main.text5") && (<NavLink
            to={t("navbar.main.link4")}
            className={({ isActive }) =>
              `trip-nav-link ${
                isActive ? "active" : ""
              }`
            }
          >
            {t("navbar.main.text5")}
          </NavLink>)}


          {t("navbar.main.text6") && (<NavLink
            to={t("navbar.main.link5")}
            className={({ isActive }) =>
              `trip-nav-link plan-link ${
                isActive ? "active" : ""
              }`
            }
          >
            {t("navbar.main.text6")}
          </NavLink>)}

          {t("navbar.main.text13") && (<NavLink
            to={t("navbar.main.link12")}
            className={({ isActive }) =>
              `trip-nav-link ${isActive ? "active" : ""}`
            }
          >
            {t("navbar.main.text13")}
          </NavLink>)}

        </div>


        {/* ================= RIGHT SIDE ================= */}

        <div className="trip-nav-actions">

  



          {/* ================= WISHLIST ================= */}

          <button
            type="button"
            className="trip-icon-button wishlist-nav-button"
            onClick={openWishlist}
            aria-label={t("navbar.main.tip1")}
          >
            <FiHeart />

            {wishlist.length > 0 && (
              <span className="wishlist-count">
                {wishlist.length}
              </span>
            )}
          </button>


          {/* ================= PROFILE ================= */}

          {loading ? (
            <span className="customer-menu-loading" role="status">...</span>
          ) : customer ? (
            <details className="customer-menu">
              <summary className="customer-menu-button">
                <FiUser />
                <span>{customer.name.split(/\s+/)[0]}</span>
                <FiChevronDown />
              </summary>
              <div className="customer-menu-list">
                <Link to="/account" onClick={closeAccountMenu}>My Account</Link>
                <Link to="/account/bookings" onClick={closeAccountMenu}>My Bookings</Link>
                <Link to="/account/wishlist" onClick={closeAccountMenu}>Wishlist</Link>
                <button type="button" onClick={handleLogout}>
                  <FiLogOut /> Log out
                </button>
              </div>
            </details>
          ) : (
            <div className="customer-auth-links">
              <Link to="/login" onClick={closeMenu}>Login</Link>
              <Link to="/signup" onClick={closeMenu}>Register</Link>
            </div>
          )}

        </div>


        {/* ================= MOBILE BUTTON ================= */}

        <button
          type="button"
          className="trip-mobile-toggle"
          onClick={() =>
            setMenuOpen((prev) => !prev)
          }
          aria-label={t("navbar.main.tip3")}
        >
          {menuOpen ? (
            <FiX />
          ) : (
            <FiMenu />
          )}
        </button>

      </nav>


      {/* ================= MOBILE MENU ================= */}

      <div
        className={`trip-mobile-menu ${
          menuOpen ? "open" : ""
        }`}
      >

        {t("navbar.main.text7") && (<NavLink
          to={t("navbar.main.link7")}
          onClick={closeMenu}
          className="mobile-nav-link"
        >
          {t("navbar.main.text7")}
        </NavLink>)}


        {t("navbar.main.text8") && (<NavLink
          to={t("navbar.main.link8")}
          onClick={closeMenu}
          className="mobile-nav-link"
        >
          {t("navbar.main.text8")}
        </NavLink>)}


        {t("navbar.main.text9") && (<NavLink
          to={t("navbar.main.link9")}
          onClick={closeMenu}
          className="mobile-nav-link"
        >
          {t("navbar.main.text9")}
        </NavLink>)}


       


        {t("navbar.main.text14") && (<NavLink
          to={t("navbar.main.link13")}
          onClick={closeMenu}
          className="mobile-nav-link"
        >
          {t("navbar.main.text14")}
        </NavLink>)}


        {/* MOBILE WISHLIST */}

        {!customer && t("navbar.main.text11") && (<button
          type="button"
          onClick={() => {
            closeMenu();
            openWishlist();
          }}
          className="mobile-nav-link mobile-wishlist-button"
        >
          <FiHeart />

          <span>{t("navbar.main.text11")}</span>

          {wishlist.length > 0 && (
            <span className="mobile-wishlist-count">
              {wishlist.length}
            </span>
          )}
        </button>)}


        {/* PROFILE */}

        {loading ? (
          <span className="mobile-nav-link" role="status">Checking account...</span>
        ) : customer ? (
          <>
            <div className="mobile-customer-name">
              <FiUser />
              <strong>{customer.name.split(/\s+/)[0]}</strong>
            </div>
            <NavLink to="/account" end onClick={closeMenu} className="mobile-profile-link">
              <FiUser /> My Account
            </NavLink>
            <NavLink to="/account/bookings" onClick={closeMenu} className="mobile-profile-link">
              <FiUser /> {t("navbar.main.text10") || "My Bookings"}
            </NavLink>
            <NavLink to="/account/wishlist" onClick={closeMenu} className="mobile-profile-link">
              <FiHeart /> {t("navbar.main.text11") || "Wishlist"}{wishlist.length > 0 ? ` (${wishlist.length})` : ""}
            </NavLink>
            <button type="button" onClick={handleLogout} className="mobile-nav-link mobile-auth-button">
              <FiLogOut /> Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" onClick={closeMenu} className="mobile-profile-link">Login</NavLink>
            <NavLink to="/signup" onClick={closeMenu} className="mobile-profile-link">Register</NavLink>
          </>
        )}

      </div>

    </header>
  );
};

export default Navbar;
