// AdminMessages: contact-form messages from the website.
// Table + read/unread tabs, the full text in an expandable row, and an in-page delete confirmation.
// Still only reads messagesService and calls update(id, { status }) / remove(id).
import { useMemo, useState } from "react";
import { AsyncState } from "../../components/SharedUi";
import { messagesService } from "../../services/contactService";
import { formatDate } from "../../services/format";
import { useCollection, useAction } from "../../hooks/useAsync";
import "./AdminMessages.css";

const PREVIEW_LENGTH = 90;
const TABS = ["All", "Unread", "Read"];

export default function AdminMessages() {
  const { items: messages, loading, error, reload } = useCollection(messagesService);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [expandedId, setExpandedId] = useState("");
  const [confirmingId, setConfirmingId] = useState("");
  const { error: actionError, run } = useAction();

  const markAsRead = (id) => run(() => messagesService.update(id, { status: "Read" }));
  const markAsUnread = (id) => run(() => messagesService.update(id, { status: "Unread" }));

  const confirming = messages.find((message) => message.id === confirmingId) || null;

  const deleteMessage = async (message) => {
    const removed = await run(() => messagesService.remove(message.id));
    if (!removed) return;
    setConfirmingId("");
    setExpandedId((current) => (current === message.id ? "" : current));
  };

  const counts = useMemo(() => {
    const base = { All: messages.length, Unread: 0, Read: 0 };
    messages.forEach((message) => {
      if (base[message.status] !== undefined) base[message.status] += 1;
    });
    return base;
  }, [messages]);

  const filteredMessages = messages.filter((message) => {
    const searchText = search.toLowerCase();
    const matchesSearch = [message.name, message.email, message.subject, message.message]
      .some((value) => String(value || "").toLowerCase().includes(searchText));
    return matchesSearch && (filter === "All" || message.status === filter);
  });

  const state = AsyncState({ loading, error, onRetry: reload, className: "messages-state" });

  return (
    <div className="admin-messages-page">
      <header className="admin-messages-header">
        <div>
          <h1>Messages</h1>
          <p>Contact-form messages from the website. Open a message to read it in full.</p>
        </div>
        <span className="messages-total">{filteredMessages.length} shown</span>
      </header>

      <div className="messages-tabs" role="tablist" aria-label="Message status">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            className={`messages-tab${filter === tab ? " is-active" : ""}`}
            onClick={() => setFilter(tab)}
          >
            {tab}
            <span className="messages-tab-count">{counts[tab] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="messages-toolbar">
        <input
          type="search"
          placeholder="Search sender, subject or text..."
          aria-label="Search messages"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {actionError && <p className="messages-alert" role="alert">{actionError}</p>}

      {confirming && (
        <div className="messages-confirm" role="alertdialog" aria-label="Confirm delete message">
          <p>
            Delete the message from <strong>{confirming.name}</strong> ({confirming.email}) about{" "}
            <strong>{confirming.subject || "no subject"}</strong>? This cannot be undone.
          </p>
          <div className="messages-confirm-actions">
            <button type="button" className="messages-btn" onClick={() => setConfirmingId("")}>Cancel</button>
            <button type="button" className="messages-btn is-danger" onClick={() => deleteMessage(confirming)}>
              Delete message
            </button>
          </div>
        </div>
      )}

      {state || (filteredMessages.length === 0 ? (
        <div className="messages-empty">
          {messages.length
            ? "No messages match this tab or search. Try another tab or clear the search."
            : "No messages yet. Contact form submissions appear here."}
        </div>
      ) : (
        <div className="messages-table-scroll">
          <table className="messages-table">
            <thead>
              <tr>
                <th scope="col">Sender</th>
                <th scope="col">Subject</th>
                <th scope="col">Preview</th>
                <th scope="col">Received</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMessages.map((message) => {
                const isOpen = expandedId === message.id;
                const unread = message.status === "Unread";
                const text = String(message.message || "");
                return [
                  <tr className={`messages-row${unread ? " is-unread" : ""}${isOpen ? " is-open" : ""}`} key={message.id}>
                    <td>
                      <button
                        type="button"
                        className="messages-sender"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedId(isOpen ? "" : message.id)}
                      >
                        <span className="messages-caret" aria-hidden="true">{isOpen ? "▾" : "▸"}</span>
                        <span>
                          <strong>{message.name}</strong>
                          <small>{message.email}</small>
                        </span>
                      </button>
                    </td>
                    <td className="messages-subject">{message.subject || "(no subject)"}</td>
                    <td className="messages-preview">
                      {text.length > PREVIEW_LENGTH && !isOpen ? `${text.slice(0, PREVIEW_LENGTH).trimEnd()}…` : text}
                    </td>
                    <td className="messages-date">{formatDate(message.createdAt)}</td>
                    <td>
                      <span className={`messages-badge is-${unread ? "warning" : "success"}`}>
                        {unread ? "Unread" : "Read"}
                      </span>
                    </td>
                    <td>
                      <div className="messages-actions">
                        <button
                          type="button"
                          className="messages-btn"
                          onClick={() => (unread ? markAsRead(message.id) : markAsUnread(message.id))}
                        >
                          Mark {unread ? "read" : "unread"}
                        </button>
                        <button
                          type="button"
                          className="messages-btn"
                          onClick={() => { window.location.href = `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`; }}
                        >
                          Reply
                        </button>
                        <button
                          type="button"
                          className="messages-btn is-danger"
                          onClick={() => setConfirmingId(message.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>,
                  isOpen && (
                    <tr className="messages-detail-row" key={`${message.id}-detail`}>
                      <td colSpan={6}>
                        <div className="messages-detail">
                          <p className="messages-detail-meta">
                            <strong>{message.name}</strong> · {message.email} · {formatDate(message.createdAt)}
                          </p>
                          <p className="messages-detail-subject">{message.subject || "(no subject)"}</p>
                          <p className="messages-detail-text">{text}</p>
                          <div className="messages-actions">
                            <button
                              type="button"
                              className="messages-btn"
                              onClick={() => (unread ? markAsRead(message.id) : markAsUnread(message.id))}
                            >
                              Mark {unread ? "read" : "unread"}
                            </button>
                            <button
                              type="button"
                              className="messages-btn"
                              onClick={() => { window.location.href = `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`; }}
                            >
                              Reply
                            </button>
                            <button
                              type="button"
                              className="messages-btn is-danger"
                              onClick={() => setConfirmingId(message.id)}
                            >
                              Delete
                            </button>
                          </div>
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
