// AccountLayout: the frame of every /account page. Desktop: profile card + side menu. Phone: profile row + scrolling tabs.
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { FiCalendar, FiCreditCard, FiHeart, FiHome, FiLifeBuoy, FiLogOut, FiUser } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import "../pages/account/Account.css";
import "../pages/account/AccountPages.css";
import "./AccountLayout.css";

const TABS = [
  { to: "/account", label: "Overview", icon: FiHome, end: true },
  { to: "/account/bookings", label: "My bookings", icon: FiCalendar },
  { to: "/account/payments", label: "Payments", icon: FiCreditCard },
  { to: "/account/wishlist", label: "Wishlist", icon: FiHeart },
  { to: "/account/support", label: "Support", icon: FiLifeBuoy },
  { to: "/account/profile", label: "Profile", icon: FiUser },
];

const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("") || "?";

export default function AccountLayout() {
  const { customer, logout } = useAuth();
  const { pathname } = useLocation();

  const handleLogout = async () => {
    try { await logout(); } catch (error) { window.alert(error.message || "Could not log out."); }
  };

  const firstName = customer.name.split(/\s+/)[0];
  const current = TABS.find((tab) => (tab.end ? pathname === tab.to : pathname.startsWith(tab.to)));
  const isOverview = !current || current.end;

  return (
    <main className="account-page">
      <div className="account-shell">
        <aside className="account-side">
          <div className="account-profile">
            <span className="account-avatar" aria-hidden="true">{initials(customer.name)}</span>
            <div>
              <strong>{customer.name}</strong>
              <small>{customer.phone}</small>
            </div>
          </div>

          <nav className="account-nav" aria-label="My account">
            {TABS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `account-nav-link${isActive ? " active" : ""}`}>
                <Icon aria-hidden="true" />
                {label}
              </NavLink>
            ))}
            <button type="button" className="account-nav-link account-nav-logout" onClick={handleLogout}>
              <FiLogOut aria-hidden="true" /> Log out
            </button>
          </nav>
        </aside>

        <div className="account-body">
          <header className="account-title">
            <span>{isOverview ? "YOUR TRAVELLER ACCOUNT" : "MY ACCOUNT"}</span>
            <h1>{isOverview ? <>Hello, <em>{firstName}</em></> : current.label}</h1>
          </header>
          <Outlet />
        </div>
      </div>
    </main>
  );
}
