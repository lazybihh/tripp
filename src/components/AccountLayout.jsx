// AccountLayout: the frame of every /account page (greeting + tab bar that also works on a phone).
import { NavLink, Outlet } from "react-router-dom";
import { FiLogOut } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import "../pages/Account.css";
import "../pages/account/AccountPages.css";

const TABS = [
  { to: "/account", label: "Overview", end: true },
  { to: "/account/bookings", label: "My bookings" },
  { to: "/account/payments", label: "Payments" },
  { to: "/account/wishlist", label: "Wishlist" },
  { to: "/account/support", label: "Support" },
  { to: "/account/profile", label: "Profile" },
];

export default function AccountLayout() {
  const { customer, logout } = useAuth();
  const handleLogout = async () => {
    try { await logout(); } catch (error) { window.alert(error.message || "Could not log out."); }
  };
  return (
    <main className="account-page">
      <header className="account-hero">
        <span>YOUR TRAVELER ACCOUNT</span>
        <h1>Hello, {customer.name.split(/\s+/)[0]}</h1>
        <p>{customer.phone}</p>
      </header>
      <nav className="account-tabs" aria-label="My account">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end} className={({ isActive }) => `account-tab${isActive ? " active" : ""}`}>
            {tab.label}
          </NavLink>
        ))}
        <button type="button" className="account-tab account-tab-logout" onClick={handleLogout}><FiLogOut /> Log out</button>
      </nav>
      <div className="account-content">
        <Outlet />
      </div>
    </main>
  );
}
