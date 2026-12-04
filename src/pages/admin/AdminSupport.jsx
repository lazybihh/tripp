// AdminSupport: customer support questions. The admin reads each question, replies, and can close it.
// Plain list on purpose (the larger admin redesign comes later). Server: /api/account/admin/support (administrator login required).
import { useState } from "react";
import { useApiData } from "../../hooks/useApiData";
import { adminSupportService } from "../../services/adminOpsService";
import "./AdminOps.css";

const when = (value) => (value ? new Date(value).toLocaleString() : "");
const FILTERS = ["All", "Open", "Answered", "Closed"];

function Ticket({ ticket, onChanged }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closed = ticket.status === "Closed";

  const send = async (close) => {
    const reply = text.trim();
    if (!reply) { setError("Write a reply first."); return; }
    setBusy(true);
    setError("");
    try {
      onChanged(await adminSupportService.reply(ticket.id, reply, close));
      setText("");
    } catch (cause) {
      setError(cause.message || "Could not send the reply.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="ops-ticket">
      <header>
        <strong>{ticket.subject}</strong>
        <span className={`ops-pill ${ticket.status === "Open" ? "warn" : ticket.status === "Answered" ? "good" : ""}`}>{ticket.status}</span>
      </header>
      <p className="ops-hint">
        {ticket.customerName || "Customer"} · {when(ticket.createdAt)}
        {ticket.bookingId ? ` · Booking ${ticket.bookingId}` : ""}
      </p>
      <p>{ticket.message}</p>
      {(ticket.replies || []).map((reply, index) => (
        <div key={index} className={`ops-reply ${reply.from === "admin" ? "admin" : ""}`}>
          <span className="ops-hint">{reply.from === "admin" ? "Support team" : "Customer"} · {when(reply.at)}</span>
          <p>{reply.text}</p>
        </div>
      ))}
      {!closed && (
        <div className="ops-form">
          <textarea rows={3} maxLength={2000} placeholder="Write a reply to the customer" value={text} onChange={(e) => setText(e.target.value)} aria-label={`Reply to ${ticket.subject}`} />
          {error && <p className="ops-error" role="alert">{error}</p>}
          <div className="ops-actions">
            <button type="button" className="ops-btn" disabled={busy} onClick={() => send(false)}>Send reply</button>
            <button type="button" className="ops-btn plain" disabled={busy} onClick={() => send(true)}>Reply and close</button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function AdminSupport() {
  const { data, loading, error, reload, setData } = useApiData(() => adminSupportService.list(), []);
  const [filter, setFilter] = useState("All");
  const tickets = Array.isArray(data) ? data : [];
  const shown = filter === "All" ? tickets : tickets.filter((ticket) => ticket.status === filter);

  const replace = (updated) => setData(tickets.map((ticket) => (ticket.id === updated.id ? updated : ticket)));

  return (
    <div className="ops-page">
      <header>
        <h1>Support</h1>
        <p className="ops-hint">Questions sent by customers from their account. Replies appear in the customer's account.</p>
      </header>
      <div className="ops-toolbar">
        {FILTERS.map((name) => (
          <button key={name} type="button" className={`ops-btn ${filter === name ? "" : "plain"}`} onClick={() => setFilter(name)}>
            {name}{name === "All" ? ` (${tickets.length})` : ` (${tickets.filter((ticket) => ticket.status === name).length})`}
          </button>
        ))}
        <button type="button" className="ops-btn plain" onClick={reload} disabled={loading}>Refresh</button>
      </div>
      {loading && <p role="status">Loading support questions...</p>}
      {error && (
        <p className="ops-error" role="alert">{error} <button type="button" className="ops-btn plain" onClick={reload}>Try again</button></p>
      )}
      {!loading && !error && shown.length === 0 && <p>No support questions here.</p>}
      {shown.map((ticket) => <Ticket key={ticket.id} ticket={ticket} onChanged={replace} />)}
    </div>
  );
}
