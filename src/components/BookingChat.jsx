// BookingChat: Application module for components/BookingChat.jsx.
import { useCallback, useEffect, useRef, useState } from "react";
import { bookingChatService } from "../services/bookingService";
import "./BookingChat.css";

const POLL_MS = 5000;

const formatTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};

// Chat about ONE booking.  role="customer" (user dashboard) or role="admin" (Admin > Bookings)
export default function BookingChat({ bookingId, role = "customer", onRead }) {
  const isAdmin = role === "admin";
  const list = isAdmin ? bookingChatService.listAdmin : bookingChatService.listMine;
  const send = isAdmin ? bookingChatService.sendAdmin : bookingChatService.sendMine;
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const countRef = useRef(0);

  const load = useCallback(async () => {
    try {
      const rows = await list(bookingId);
      setMessages(rows);
      setError("");
      onRead?.();
    } catch (cause) {
      setError(cause.message || "Could not load the chat.");
    } finally {
      setLoading(false);
    }
  }, [bookingId, list, onRead]);

  useEffect(() => {
    if (!bookingChatService.available) return undefined;
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  // scroll to the newest message only when one arrives
  useEffect(() => {
    if (messages.length !== countRef.current) {
      countRef.current = messages.length;
      endRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [messages]);

  const submit = async (event) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    try {
      const message = await send(bookingId, value);
      setMessages((current) => [...current, message]);
      setText("");
      setError("");
    } catch (cause) {
      setError(cause.message || "Could not send your message.");
    } finally {
      setSending(false);
    }
  };

  if (!bookingChatService.available) {
    return <p className="booking-chat-note">Booking chat needs the server connection (VITE_API_URL).</p>;
  }

  return (
    <div className="booking-chat">
      <div className="booking-chat-head">
        <strong>Booking chat</strong>
        <small>
          {isAdmin ? "Tell the customer what is available and what is not." : "Ask the trip team what is available for this booking."}
        </small>
      </div>
      <div className="booking-chat-log" aria-live="polite">
        {loading && <p className="booking-chat-note">Loading messages...</p>}
        {!loading && messages.length === 0 && <p className="booking-chat-note">No messages yet. Say hello!</p>}
        {messages.map((message) => {
          const mine = message.sender === (isAdmin ? "admin" : "customer");
          return (
            <div key={message.id} className={`booking-chat-row ${mine ? "mine" : "theirs"}`}>
              <div className="booking-chat-bubble">
                <span className="booking-chat-name">{mine ? "You" : message.senderName || (isAdmin ? "Customer" : "Trip team")}</span>
                <p>{message.text}</p>
                <small>{formatTime(message.createdAt)}</small>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {error && <p className="booking-chat-error" role="alert">{error}</p>}
      <form className="booking-chat-form" onSubmit={submit}>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) submit(event);
          }}
          placeholder="Type your message..."
          maxLength={2000}
          rows={2}
        />
        <button type="submit" disabled={sending || !text.trim()}>{sending ? "Sending..." : "Send"}</button>
      </form>
    </div>
  );
}

// Unread message counts per booking: { [bookingId]: n }.  Refreshes every 15 seconds.
export function useUnreadChat(role = "customer") {
  const [counts, setCounts] = useState({});
  const fetchCounts = role === "admin" ? bookingChatService.unreadAdmin : bookingChatService.unreadMine;
  const refresh = useCallback(() => {
    if (!bookingChatService.available) return;
    fetchCounts().then(setCounts).catch(() => {});
  }, [fetchCounts]);
  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => window.clearInterval(timer);
  }, [refresh]);
  return { counts, refresh };
}
