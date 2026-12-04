// AdminCustomers: registered customers, the account badge, and the money actually collected.
// Paid is the sum of amountPaid across the customer's bookings; Quoted is the sum of totalBudget.
// Customers and their bookings both come from the collections this page already read.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AsyncState } from "../../components/SharedUi";
import { bookingsService } from "../../services/bookingService";
import { customersService } from "../../services/customerService";
import { formatDate, formatMoney } from "../../services/format";
import { useCollection, useAction } from "../../hooks/useAsync";
import "./AdminCustomers.css";

// same tone mapping as the dashboard and bookings lists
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
  if (paymentStatus === "Refunded") return "danger";
  return "neutral";
};
const accountTone = (status) => (status === "Inactive" ? "neutral" : "success");

export default function AdminCustomers() {
  const customersState = useCollection(customersService);
  const bookingsState = useCollection(bookingsService);
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState("");
  const [confirmingId, setConfirmingId] = useState("");
  const { error: actionError, run } = useAction();

  const loading = customersState.loading || bookingsState.loading;
  const error = customersState.error || bookingsState.error;

  // every booking that belongs to the customer, cancelled ones included, so Paid matches what was collected
  const customers = useMemo(() => customersState.items.map((customer) => {
    const own = bookingsState.items
      .filter((booking) =>
        booking.customerId === customer.id ||
        (booking.customerEmail && booking.customerEmail.toLowerCase() === String(customer.email).toLowerCase())
      )
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    // Paid follows the dashboard revenue rule: cancelled and refunded bookings never count as collected money
    const paying = own.filter((b) => !["Cancelled", "Refunded"].includes(b.status));
    return {
      ...customer,
      own,
      bookings: own.length,
      excluded: own.length - paying.length,
      paid: paying.reduce((sum, b) => sum + (Number(b.amountPaid) || 0), 0),
      quoted: own.reduce((sum, b) => sum + (Number(b.totalBudget) || 0), 0),
    };
  }), [customersState.items, bookingsState.items]);

  const confirming = customers.find((customer) => customer.id === confirmingId) || null;

  const deleteCustomer = async (customer) => {
    const removed = await run(() => customersService.remove(customer.id));
    if (!removed) return;
    setConfirmingId("");
    setExpandedId((current) => (current === customer.id ? "" : current));
  };

  const toggleStatus = (customer) =>
    run(() => customersService.update(customer.id, { status: customer.status === "Active" ? "Inactive" : "Active" }));

  const text = search.toLowerCase();
  const filteredCustomers = customers.filter((customer) =>
    [customer.name, customer.email, customer.phone].some((value) => String(value || "").toLowerCase().includes(text))
  );

  const state = AsyncState({ loading, error, onRetry: () => { customersState.reload(); bookingsState.reload(); }, className: "customers-state" });

  return (
    <div className="admin-customers-page">
      <header className="admin-customers-header">
        <div>
          <h1>Customers</h1>
          <p>Registered customers, their bookings, and the money collected from them.</p>
        </div>
        <span className="customers-total">{filteredCustomers.length} customers</span>
      </header>

      <div className="customers-toolbar">
        <input
          type="search"
          placeholder="Search name, email or phone..."
          aria-label="Search customers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <p className="customers-toolbar-hint">
          <strong>Paid</strong> is money collected (sum of amount paid) and excludes cancelled and refunded
          bookings. <strong>Quoted</strong> is the price quoted on those bookings, not money received.
        </p>
      </div>

      {actionError && <p className="customers-alert" role="alert">{actionError}</p>}

      {confirming && (
        <div className="customers-confirm" role="alertdialog" aria-label="Confirm delete customer">
          <p>
            Delete customer <strong>{confirming.name}</strong>? Their {confirming.bookings} booking
            {confirming.bookings === 1 ? "" : "s"} stay in Bookings; only the customer record is removed.
          </p>
          <div className="customers-confirm-actions">
            <button type="button" className="customers-btn" onClick={() => setConfirmingId("")}>Cancel</button>
            <button type="button" className="customers-btn is-danger" onClick={() => deleteCustomer(confirming)}>
              Delete {confirming.name}
            </button>
          </div>
        </div>
      )}

      {state || (filteredCustomers.length === 0 ? (
        <div className="customers-empty">
          {customers.length
            ? `No customers match “${search}”. Clear the search to see all ${customers.length}.`
            : "No customers yet. People who sign up on the website appear here."}
        </div>
      ) : (
        <div className="customers-table-scroll">
          <table className="customers-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Phone</th>
                <th scope="col">Account status</th>
                <th scope="col">Bookings</th>
                <th scope="col">
                  Paid
                  <span className="customers-th-note">collected</span>
                </th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((customer) => {
                const isOpen = expandedId === customer.id;
                return [
                  <tr className={`customers-row${isOpen ? " is-open" : ""}`} key={customer.id}>
                    <td>
                      <button
                        type="button"
                        className="customers-name"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedId(isOpen ? "" : customer.id)}
                      >
                        <span className="customers-caret" aria-hidden="true">{isOpen ? "▾" : "▸"}</span>
                        {customer.name}
                      </button>
                    </td>
                    <td className="customers-email">{customer.email}</td>
                    <td>{customer.phone || "—"}</td>
                    <td>
                      <span className={`customers-badge is-${accountTone(customer.status)}`}>
                        {customer.status === "Inactive" ? "Inactive" : "Active"}
                      </span>
                    </td>
                    <td>
                      <span className="customers-bookings-count">{customer.bookings}</span>
                      {customer.excluded > 0 && (
                        <span className="customers-bookings-note">{customer.excluded} cancelled/refunded</span>
                      )}
                    </td>
                    <td>
                      <span className="customers-paid">{formatMoney(customer.paid)}</span>
                      <span className="customers-quoted" title="Quoted price on this customer's bookings, not money collected">
                        Quoted {formatMoney(customer.quoted)}
                      </span>
                    </td>
                    <td>
                      <div className="customers-actions">
                        <button
                          type="button"
                          className="customers-btn"
                          onClick={() => toggleStatus(customer)}
                          title="Click to change status"
                        >
                          {customer.status === "Inactive" ? "Activate" : "Deactivate"}
                        </button>
                        <button
                          type="button"
                          className="customers-btn is-danger"
                          onClick={() => setConfirmingId(customer.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>,
                  isOpen && (
                    <tr className="customers-detail-row" key={`${customer.id}-detail`}>
                      <td colSpan={7}>
                        <div className="customers-detail">
                          <h4>
                            {customer.own.length} booking{customer.own.length === 1 ? "" : "s"} for {customer.name}
                          </h4>
                          {customer.own.length === 0 ? (
                            <p className="customers-detail-empty">No bookings for this customer yet.</p>
                          ) : (
                            <div className="customers-bookings-scroll">
                              <table className="customers-bookings-table">
                                <thead>
                                  <tr>
                                    <th scope="col">Booking</th>
                                    <th scope="col">Destination</th>
                                    <th scope="col">Travel date</th>
                                    <th scope="col">Booking status</th>
                                    <th scope="col">Payment</th>
                                    <th scope="col">Amount paid</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {customer.own.map((booking) => (
                                    <tr key={booking.id}>
                                      <td>
                                        <Link className="customers-booking-link" to={`/admin-secret/bookings?booking=${encodeURIComponent(booking.id)}`}>
                                          {booking.id}
                                        </Link>
                                      </td>
                                      <td>{booking.destination || "—"}</td>
                                      <td>{formatDate(booking.date)}</td>
                                      <td>
                                        <span className={`customers-badge is-${bookingTone(booking.status)}`}>
                                          {booking.status || "Unknown"}
                                        </span>
                                      </td>
                                      <td>
                                        <span className={`customers-badge is-${paymentTone(booking.paymentStatus)}`}>
                                          {booking.paymentStatus || "Unpaid"}
                                        </span>
                                      </td>
                                      <td>{formatMoney(booking.amountPaid ?? 0)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
