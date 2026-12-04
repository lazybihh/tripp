// AdminCustomers: Application module for pages/admin/AdminCustomers.jsx.
import { useMemo, useState } from "react";
import { AsyncState } from "../../components/SharedUi";
import { bookingsService } from "../../services/bookingService";
import { customersService } from "../../services/customerService";
import { formatMoney } from "../../services/format";
import { useCollection, useAction } from "../../hooks/useAsync";
import "./AdminCustomers.css";

export default function AdminCustomers() {
  const customersState = useCollection(customersService);
  const bookingsState = useCollection(bookingsService);
  const [search, setSearch] = useState("");
  const { error: actionError, run } = useAction();

  const loading = customersState.loading || bookingsState.loading;
  const error = customersState.error || bookingsState.error;

  // bookings and money spent are counted from the real booking records
  const customers = useMemo(() => customersState.items.map((customer) => {
    const own = bookingsState.items.filter((booking) =>
      booking.status !== "Cancelled" &&
      (booking.customerId === customer.id ||
        (booking.customerEmail && booking.customerEmail.toLowerCase() === String(customer.email).toLowerCase()))
    );
    return {
      ...customer,
      bookings: own.length,
      spent: own.reduce((sum, b) => sum + (Number(b.totalBudget) || 0), 0),
    };
  }), [customersState.items, bookingsState.items]);

  const deleteCustomer = (id) => {
    if (window.confirm("Are you sure you want to delete this customer?")) {
      run(() => customersService.remove(id));
    }
  };

  const toggleStatus = (customer) =>
    run(() => customersService.update(customer.id, { status: customer.status === "Active" ? "Inactive" : "Active" }));

  const text = search.toLowerCase();
  const filteredCustomers = customers.filter((customer) =>
    [customer.name, customer.email, customer.phone].some((value) => String(value || "").toLowerCase().includes(text))
  );

  const state = AsyncState({ loading, error, onRetry: () => { customersState.reload(); bookingsState.reload(); }, className: "no-customers" });

  return (
    <div className="admin-customers-page">
      <div className="admin-customers-header">
        <div>
          <h1>Customers</h1>
          <p>Manage your registered customers</p>
        </div>
        <div className="customers-total">{filteredCustomers.length} Customers</div>
      </div>

      <div className="customers-toolbar">
        <input type="text" placeholder="Search customer..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {actionError && <p role="alert" style={{ color: "#c0392b" }}>{actionError}</p>}

      <div className="customers-table">
        <div className="customer-row customer-head">
          <span>Customer</span>
          <span>Email</span>
          <span>Phone</span>
          <span>Bookings</span>
          <span>Total Spent</span>
          <span>Status</span>
          <span>Action</span>
        </div>

        {state || (filteredCustomers.length > 0 ? (
          filteredCustomers.map((customer) => (
            <div className="customer-row" key={customer.id}>
              <strong>👤 {customer.name}</strong>
              <span>{customer.email}</span>
              <span>{customer.phone || "-"}</span>
              <span className="customer-bookings">{customer.bookings}</span>
              <span className="customer-spent">{formatMoney(customer.spent)}</span>
              <button
                type="button"
                title="Click to change status"
                className={customer.status === "Inactive" ? "customer-inactive" : "customer-active"}
                style={{ border: 0, font: "inherit", cursor: "pointer" }}
                onClick={() => toggleStatus(customer)}
              >
                {customer.status === "Inactive" ? "Inactive" : "Active"}
              </button>
              <button className="customer-delete" onClick={() => deleteCustomer(customer.id)}>Delete</button>
            </div>
          ))
        ) : (
          <div className="no-customers">
            {customers.length ? "No customers match your search" : "No customers yet. People who sign up on the website appear here."}
          </div>
        ))}
      </div>
    </div>
  );
}
