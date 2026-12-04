// AccountSupport: /account/support. Ask our team a question (optionally about a booking) and read the replies.
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { accountService } from "../../services/accountService";
import { myBookingsService } from "../../services/bookingService";
import { useApiData } from "../../hooks/useApiData";

const when = (value) => (value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "");

export default function AccountSupport() {
  const [params] = useSearchParams();
  const tickets = useApiData(() => accountService.tickets(), []);
  const bookings = useApiData(() => myBookingsService.list(), []);
  const [form, setForm] = useState({ subject: "", message: "", bookingId: params.get("booking") || "" });
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setFeedback({ type: "", text: "" });
    try {
      await accountService.createTicket({ subject: form.subject, message: form.message, bookingId: form.bookingId || "" });
      setForm({ subject: "", message: "", bookingId: "" });
      setFeedback({ type: "success", text: "Your message was sent. We will reply here." });
      await tickets.reload();
    } catch (error) {
      setFeedback({ type: "error", text: error.message || "Could not send your message." });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <section className="account-card">
        <div className="account-section-heading"><div><span>NEED HELP?</span><h2>Ask our team</h2></div></div>
        <form className="ticket-form" onSubmit={submit}>
          <label>Subject<input value={form.subject} maxLength={120} required onChange={(e) => setForm({ ...form, subject: e.target.value })} /></label>
          <label>About a booking (optional)
            <select value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>
              <option value="">Not about a booking</option>
              {(bookings.data || []).map((b) => <option key={b.id} value={b.id}>{b.id} · {b.destination}</option>)}
            </select>
          </label>
          <label>Message<textarea rows={4} value={form.message} minLength={5} maxLength={2000} required onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
          <div className="account-form-footer">
            <button type="submit" disabled={sending}>{sending ? "Sending..." : "Send message"}</button>
            {feedback.text && <p className={`account-message ${feedback.type}`} role={feedback.type === "error" ? "alert" : "status"}>{feedback.text}</p>}
          </div>
        </form>
      </section>

      <section className="account-card">
        <div className="account-section-heading"><div><span>YOUR CONVERSATIONS</span><h2>Messages to our team</h2></div></div>
        {tickets.loading && !tickets.data ? <p className="account-empty" role="status">Loading...</p>
          : tickets.error ? <p className="account-message error" role="alert">{tickets.error}</p>
          : !tickets.data?.length ? <p className="account-empty">You have not contacted us yet.</p>
          : tickets.data.map((ticket) => (
            <article className="ticket" key={ticket.id}>
              <div className="account-row">
                <strong>{ticket.subject}</strong>
                <span className="account-badge">{ticket.status}</span>
              </div>
              <small>{ticket.bookingId ? `${ticket.bookingId} · ` : ""}{when(ticket.createdAt)}</small>
              <p>{ticket.message}</p>
              {(ticket.replies || []).map((reply, index) => (
                <div className={`ticket-reply ${reply.from === "admin" ? "" : "mine"}`} key={index}>
                  <small>{reply.from === "admin" ? "Our team" : "You"} · {when(reply.at)}</small>
                  {reply.text}
                </div>
              ))}
            </article>
          ))}
      </section>
    </>
  );
}
