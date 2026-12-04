// AdminDashboard: Application module for pages/admin/AdminDashboard.jsx.
import { Link, useOutletContext } from "react-router-dom";
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiChevronRight,
  FiClipboard,
  FiClock,
  FiGlobe,
  FiHeadphones,
  FiMail,
  FiPlusCircle,
  FiRotateCcw,
  FiStar,
  FiXCircle,
} from "react-icons/fi";
import { AsyncState } from "../../components/SharedUi";
import { dashboardService, settingsService } from "../../services/adminService";
import { adminSupportService } from "../../services/adminOpsService";
import { bookingsService } from "../../services/bookingService";
import { API_MODE } from "../../services/api";
import { formatMoney, formatShortMoney } from "../../services/format";
import { useAsync } from "../../hooks/useAsync";
import "./AdminDashboard.css";

// "Pending" and "Payment received" only exist on older rows; the server now moves a paid booking
// straight to "Awaiting admin approval", so all three are one queue.
const AWAITING_APPROVAL = ["Awaiting admin approval", "Payment received", "Pending"];
const REFUND_IN_FLIGHT = ["pending", "processing"];

// The support inbox is the only optional source: when it cannot be read the dashboard still
// loads and its row says "Unavailable" instead of taking the whole page down.
const loadSupport = async () => {
  if (!API_MODE) return [];
  try {
    return await adminSupportService.list();
  } catch {
    return null;
  }
};

const loadDashboard = async () => {
  const [stats, settings, bookings, tickets] = await Promise.all([
    dashboardService.getStats(),
    settingsService.get(),
    // GET /bookings is the administrator list (routes/bookingRoutes.js)
    bookingsService.list(),
    loadSupport(),
  ]);
  return { stats, settings, bookings: bookings || [], tickets };
};

// The badges show the status exactly as the server stores it.
const bookingTone = (status) => {
  if (status === "Confirmed") return "success";
  if (["Rejected", "Cancelled"].includes(status)) return "danger";
  if (status === "Refunded") return "info";
  if (["Awaiting payment", "Payment received", "Pending", "Awaiting admin approval", "Cancellation requested", "Refund pending"].includes(status)) return "warning";
  return "neutral";
};

const paymentTone = (paymentStatus) => {
  if (paymentStatus === "Fully paid") return "success";
  if (paymentStatus === "Advance paid") return "info";
  if (paymentStatus === "Refund pending") return "warning";
  return "neutral";
};

export default function AdminDashboard() {
  const { admin } = useOutletContext() || {};
  const { data, loading, error, reload } = useAsync(loadDashboard);

  const state = AsyncState({ loading, error, onRetry: reload, className: "dash-state" });
  if (state) return <div className="dash">{state}</div>;

  const { stats, settings, bookings, tickets } = data;
  const firstName = String(admin?.name || "").trim().split(" ")[0];
  const supportUnavailable = tickets === null;
  const openTickets = supportUnavailable ? null : tickets.filter((ticket) => ticket.status === "Open").length;

  const attention = [
    {
      key: "approval",
      label: "Awaiting approval",
      count: bookings.filter((booking) => AWAITING_APPROVAL.includes(booking.status)).length,
      to: "/admin-secret/bookings",
      icon: FiClock,
    },
    {
      key: "cancellations",
      label: "Cancellation requests",
      count: bookings.filter((booking) => booking.status === "Cancellation requested").length,
      to: "/admin-secret/bookings",
      icon: FiXCircle,
    },
    {
      key: "refunds",
      label: "Refunds in progress",
      count: bookings.filter((booking) => booking.status === "Refund pending" || REFUND_IN_FLIGHT.includes(booking.refund?.status)).length,
      to: "/admin-secret/bookings",
      icon: FiRotateCcw,
    },
    {
      key: "refund-failed",
      label: "Refund failed",
      count: bookings.filter((booking) => booking.refund?.status === "failed").length,
      to: "/admin-secret/bookings",
      icon: FiAlertTriangle,
      tone: "danger",
    },
    {
      key: "messages",
      label: "Unread messages",
      count: stats.unreadMessages || 0,
      to: "/admin-secret/messages",
      icon: FiMail,
    },
    {
      key: "reviews",
      label: "Pending reviews",
      count: stats.pendingReviews || 0,
      to: "/admin-secret/reviews",
      icon: FiStar,
    },
    {
      key: "support",
      label: "Open support tickets",
      count: openTickets,
      to: "/admin-secret/support",
      icon: FiHeadphones,
    },
  ];
  const activeCount = attention.filter((item) => item.count > 0).length;

  // the revenue figure is abbreviated on screen; the exact amount is in its title
  const numbers = [
    { label: "Total bookings", value: stats.bookings },
    { label: "Customers", value: stats.customers },
    { label: "Published destinations", value: stats.publishedDestinations },
    { label: "Collected revenue", value: formatShortMoney(stats.revenue), title: `Exact collected revenue: ${formatMoney(stats.revenue)}` },
  ];

  const recent = stats.recentBookings || [];

  const actions = [
    { label: "Add destination", to: "/admin-secret/destinations/new", icon: FiPlusCircle },
    { label: "View bookings", to: "/admin-secret/bookings", icon: FiClipboard },
    { label: "Edit website content", to: "/admin-secret/content/home", icon: FiGlobe },
    { label: "Support", to: "/admin-secret/support", icon: FiHeadphones },
  ];

  return (
    <div className="dash">

      <header className="dash-head">
        <h1>{firstName ? `Welcome back, ${firstName}` : "Welcome back"}</h1>
        <p>Here is what is happening at {settings.siteName}.</p>
      </header>

      {/* NEEDS ATTENTION */}
      <section className="dash-panel" aria-labelledby="dash-attention-title">
        <div className="dash-panel-head">
          <h2 id="dash-attention-title">Needs attention</h2>
          <span className="dash-panel-note">
            {activeCount > 0 ? `${activeCount} item${activeCount === 1 ? "" : "s"} to look at` : "All clear"}
          </span>
        </div>

        {activeCount === 0 && !supportUnavailable ? (
          <p className="dash-clear">
            <FiCheckCircle aria-hidden="true" />
            <span>Nothing needs attention right now.</span>
          </p>
        ) : (
          <ul className="dash-attention-list">
            {attention.map((item) => {
              const unavailable = item.count === null;
              const quiet = !unavailable && item.count === 0;
              const body = (
                <>
                  <item.icon className="dash-attention-icon" aria-hidden="true" />
                  <span className="dash-attention-label">{item.label}</span>
                  {unavailable ? (
                    <span className="dash-attention-unavailable">Unavailable</span>
                  ) : (
                    <span
                      className={item.tone === "danger" && item.count > 0
                        ? "dash-attention-count dash-attention-count-danger"
                        : "dash-attention-count"}
                    >
                      {item.count}
                    </span>
                  )}
                  {!unavailable && <FiChevronRight className="dash-attention-arrow" aria-hidden="true" />}
                </>
              );
              return (
                <li key={item.key} className={quiet ? "dash-attention-item dash-quiet" : "dash-attention-item"}>
                  {unavailable
                    ? <span className="dash-attention-link dash-attention-link-flat">{body}</span>
                    : <Link to={item.to} className="dash-attention-link">{body}</Link>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* NUMBERS */}
      <section className="dash-stats" aria-label="Overview numbers">
        {numbers.map((item) => (
          <div className="dash-stat" key={item.label}>
            <span className="dash-stat-label">{item.label}</span>
            <strong className="dash-stat-value" title={item.title}>{item.value}</strong>
          </div>
        ))}
      </section>

      {/* RECENT BOOKINGS */}
      <section className="dash-panel" aria-labelledby="dash-recent-title">
        <div className="dash-panel-head">
          <div>
            <h2 id="dash-recent-title">Recent bookings</h2>
            <p className="dash-panel-sub">The five newest bookings</p>
          </div>
          <Link className="dash-link" to="/admin-secret/bookings">View all</Link>
        </div>

        <div className="dash-table-scroll">
          <table className="dash-table">
            <thead>
              <tr>
                <th scope="col">Booking</th>
                <th scope="col">Customer</th>
                <th scope="col">Destination</th>
                <th scope="col">Paid</th>
                <th scope="col">Booking status</th>
                <th scope="col">Payment</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && (
                <tr>
                  <td className="dash-empty" colSpan={6}>No bookings yet.</td>
                </tr>
              )}
              {recent.map((booking) => (
                <tr key={booking.id}>
                  <td>
                    <Link className="dash-row-link" to="/admin-secret/bookings">{booking.id}</Link>
                  </td>
                  <td>{booking.customerName || booking.contact?.name || "Guest"}</td>
                  <td>{booking.destination || "-"}</td>
                  <td>{formatMoney(booking.amountPaid ?? 0)}</td>
                  <td>
                    <span className={`dash-badge dash-badge-${bookingTone(booking.status)}`}>
                      {booking.status || "Unknown"}
                    </span>
                  </td>
                  <td>
                    <span className={`dash-badge dash-badge-${paymentTone(booking.paymentStatus)}`}>
                      {booking.paymentStatus || "Unpaid"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section className="dash-panel" aria-labelledby="dash-actions-title">
        <div className="dash-panel-head">
          <h2 id="dash-actions-title">Quick actions</h2>
        </div>

        <div className="dash-actions">
          {actions.map((action) => (
            <Link className="dash-action" to={action.to} key={action.to}>
              <action.icon aria-hidden="true" />
              <span>{action.label}</span>
            </Link>
          ))}
        </div>
      </section>

    </div>
  );
}
