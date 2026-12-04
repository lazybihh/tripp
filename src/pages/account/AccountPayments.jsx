// AccountPayments: /account/payments. Payments made, balances due and refunds. A refund is "complete" only when the gateway confirmed it.
import { Link } from "react-router-dom";
import { accountService } from "../../services/accountService";
import { formatRupees } from "../../services/bookingStatus";
import { useApiData } from "../../hooks/useApiData";

const when = (value) => (value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
const PAYMENT_LABEL = { paid: "Paid", failed: "Failed", pending: "Refund in progress", refunded: "Refunded" };
const TYPE_LABEL = { advance: "Advance", balance: "Balance", refund: "Refund" };
const REFUND_LABEL = { pending: "Being arranged", processing: "Sent to the payment gateway", done: "Refunded", failed: "Needs attention" };

export default function AccountPayments() {
  const { data, loading, error, reload } = useApiData(() => accountService.payments(), []);
  if (loading && !data) return <p className="account-empty" role="status">Loading your payments...</p>;
  if (error) return <p className="account-message error" role="alert">{error} <button type="button" onClick={reload}>Try again</button></p>;
  const { payments = [], outstanding = [], refunds = data.pendingRefunds || [] } = data;

  return (
    <>
      {outstanding.length > 0 && (
        <section className="account-card">
          <div className="account-section-heading"><div><span>TO PAY</span><h2>Balances due</h2></div></div>
          {outstanding.map((row) => (
            <div className="account-row" key={row.bookingId}>
              <span><strong>{row.destination}</strong><br /><small>{row.bookingId} · paid {formatRupees(row.paid)} of {formatRupees(row.total)}</small></span>
              <span><strong>{formatRupees(row.balanceDue)}</strong> <Link className="account-linkbtn" to={`/account/bookings/${row.bookingId}`}>Pay balance</Link></span>
            </div>
          ))}
        </section>
      )}

      {refunds.length > 0 && (
        <section className="account-card">
          <div className="account-section-heading"><div><span>REFUNDS</span><h2>Refunds</h2></div></div>
          {refunds.map((row) => (
            <div className="account-row" key={row.bookingId}>
              <span><strong>{row.destination}</strong><br /><small>{row.bookingId}</small></span>
              <span><strong>{formatRupees(row.amount)}</strong><br /><small>{REFUND_LABEL[row.status] || row.status || "Being arranged"}</small></span>
            </div>
          ))}
          <p className="account-note">A refund shows as complete only after the payment gateway confirms it. It can take 5 to 7 working days to reach your original payment method.</p>
        </section>
      )}

      <section className="account-card">
        <div className="account-section-heading"><div><span>HISTORY</span><h2>Payments</h2></div></div>
        {payments.length === 0 ? <p className="account-empty">No payments yet.</p> : (
          <div className="account-table-wrap">
            <table className="account-pay-table">
              <thead><tr><th>Date</th><th>Booking</th><th>Type</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{when(p.paidAt || p.refundedAt || p.createdAt)}</td>
                    <td><Link to={`/account/bookings/${p.bookingId}`}>{p.bookingId}</Link></td>
                    <td>{TYPE_LABEL[p.type] || p.type}</td>
                    <td>{formatRupees(p.amount)}</td>
                    <td>{PAYMENT_LABEL[p.status] || p.status}{p.status === "failed" && p.failureReason ? ` (${p.failureReason})` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
