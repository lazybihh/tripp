// AdminSupport: customer support questions. The admin reads each question, replies, and can close it.
// Status tabs + expandable tickets; replies and closing still go through adminSupportService.reply(id, text, close).
// Server: /api/account/admin/support (administrator login required).
import { useState } from "react";
import { Link } from "react-router-dom";
import { useApiData } from "../../hooks/useApiData";
import { adminSupportService } from "../../services/adminOpsService";
import "./AdminSupport.css";

const when = (value) => (value ? new Date(value).toLocaleString() : "—");
const TABS = ["All", "Open", "Answered", "Closed"];
const statusTone = (status) => (status === "Open" ? "warning" : status === "Answered" ? "success" : "neutral");
const lastUpdated = (ticket) => {
  const replies = ticket.replies || [];
  const lastReply = replies.length ? replies[replies.length - 1]?.at : null;
  return lastReply || ticket.updatedAt || ticket.createdAt;
};

function Ticket({ ticket, onChanged }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closed = ticket.status === "Closed";
  const replies = ticket.replies || [];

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
    <article className={`support-ticket${open ? " is-open" : ""}`}>
      <div className="support-ticket-head">
        <button
          type="button"
          className="support-ticket-toggle"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className="support-caret" aria-hidden="true">{open ? "▾" : "▸"}</span>
          <span className="support-ticket-title">
            <strong>{ticket.subject}</strong>
            <span className="support-ticket-meta">
              {ticket.customerName || "Customer"} · opened {when(ticket.createdAt)} · updated {when(lastUpdated(ticket))}
            </span>
          </span>
        </button>
        <div className="support-ticket-side">
          {ticket.bookingId && (
            <Link
              className="support-booking-link"
              to={`/admin-secret/bookings?booking=${encodeURIComponent(ticket.bookingId)}`}
            >
              Booking {ticket.bookingId}
            </Link>
          )}
          <span className={`support-badge is-${statusTone(ticket.status)}`}>{ticket.status}</span>
        </div>
      </div>

      {open && (
        <div className="support-ticket-body">
          <p className="support-ticket-message">{ticket.message}</p>

          <h4 className="support-history-title">Reply history</h4>
          {replies.length === 0 ? (
            <p className="support-empty-inline">No replies yet.</p>
          ) : (
            <div className="support-history">
              {replies.map((reply, index) => (
                <div key={index} className={`support-reply${reply.from === "admin" ? " is-admin" : ""}`}>
                  <span className="support-reply-meta">
                    {reply.from === "admin" ? "Support team" : "Customer"} · {when(reply.at)}
                  </span>
                  <p>{reply.text}</p>
                </div>
              ))}
            </div>
          )}

          {!closed ? (
            <div className="support-reply-form">
              <label>
                Reply to {ticket.customerName || "the customer"}
                <textarea
                  rows={3}
                  maxLength={2000}
                  placeholder="Write a reply to the customer"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  aria-label={`Reply to ${ticket.subject}`}
                />
              </label>
              {error && <p className="support-error" role="alert">{error}</p>}
              <div className="support-actions">
                <button type="button" className="support-btn is-primary" disabled={busy} onClick={() => send(false)}>
                  Send reply
                </button>
                <button type="button" className="support-btn" disabled={busy} onClick={() => send(true)}>
                  Reply and close
                </button>
              </div>
              <p className="support-hint">Closing a ticket sends this reply and marks the ticket closed.</p>
            </div>
          ) : (
            <p className="support-hint">This ticket is closed. The customer can still read the replies in their account.</p>
          )}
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

  const counts = (status) => (status === "All" ? tickets.length : tickets.filter((ticket) => ticket.status === status).length);

  return (
    <div className="support-page">
      <header className="support-header">
        <div>
          <h1>Support</h1>
          <p>Questions sent by customers from their account. Replies appear in the customer's account.</p>
        </div>
        <button type="button" className="support-btn" onClick={reload} disabled={loading}>Refresh</button>
      </header>

      <div className="support-tabs" role="tablist" aria-label="Ticket status">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={filter === name}
            className={`support-tab${filter === name ? " is-active" : ""}`}
            onClick={() => setFilter(name)}
          >
            {name}
            <span className="support-tab-count">{counts(name)}</span>
          </button>
        ))}
      </div>

      {loading && <p className="support-state" role="status">Loading support questions...</p>}
      {error && (
        <p className="support-error" role="alert">
          {error} <button type="button" className="support-btn" onClick={reload}>Try again</button>
        </p>
      )}
      {!loading && !error && shown.length === 0 && (
        <p className="support-state">
          {tickets.length ? "No tickets in this tab." : "No support questions yet."}
        </p>
      )}

      <div className="support-list">
        {shown.map((ticket) => <Ticket key={ticket.id} ticket={ticket} onChanged={replace} />)}
      </div>
    </div>
  );
}
