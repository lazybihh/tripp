// AdminMessages: Application module for pages/admin/AdminMessages.jsx.
import { useState } from "react";
import { AsyncState, SearchSelect } from "../../components/SharedUi";
import { messagesService } from "../../services/contactService";
import { formatDate } from "../../services/format";
import { useCollection, useAction } from "../../hooks/useAsync";
import "./AdminMessages.css";

export default function AdminMessages() {
  const { items: messages, loading, error, reload } = useCollection(messagesService);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const { error: actionError, run } = useAction();

  const markAsRead = (id) => run(() => messagesService.update(id, { status: "Read" }));

  const deleteMessage = (id) => {
    if (window.confirm("Are you sure you want to delete this message?")) {
      run(() => messagesService.remove(id));
    }
  };

  const filteredMessages = messages.filter((message) => {
    const searchText = search.toLowerCase();
    const matchesSearch = [message.name, message.email, message.subject, message.message]
      .some((value) => String(value || "").toLowerCase().includes(searchText));
    return matchesSearch && (filter === "All" || message.status === filter);
  });

  const state = AsyncState({ loading, error, onRetry: reload, className: "no-messages" });

  return (
    <div className="admin-messages-page">

      {/* HEADER */}
      <div className="admin-messages-header">
        <div>
          <h1>Messages</h1>
          <p>Manage customer inquiries and messages</p>
        </div>

        <div className="messages-total">
          {filteredMessages.length} Messages
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="messages-toolbar">

        <input
          type="text"
          placeholder="Search messages..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
        />

        <SearchSelect
          value={filter}
          onChange={setFilter}
          options={[{ value: "All", label: "All Messages" }, "Unread", "Read"]}
        />

      </div>

      {actionError && <p role="alert" style={{ color: "#c0392b" }}>{actionError}</p>}

      {/* MESSAGE LIST */}
      <div className="messages-list">

        {state || (filteredMessages.length > 0 ? (
          filteredMessages.map((message) => (
            <div
              className={`admin-message-card ${
                message.status === "Unread"
                  ? "message-unread"
                  : ""
              }`}
              key={message.id}
            >

              {/* TOP */}
              <div className="message-top">

                <div className="message-user">

                  <div className="message-avatar">
                    👤
                  </div>

                  <div>
                    <h3>{message.name}</h3>
                    <span>{message.email}</span>
                  </div>

                </div>

                <span className="message-date">
                  {formatDate(message.createdAt)}
                </span>

              </div>

              {/* SUBJECT */}
              <h2>{message.subject}</h2>

              {/* MESSAGE */}
              <p className="message-text">
                {message.message}
              </p>

              {/* BOTTOM */}
              <div className="message-bottom">

                <span
                  className={`message-status ${
                    message.status.toLowerCase()
                  }`}
                >
                  {message.status === "Unread"
                    ? "● Unread"
                    : "✓ Read"}
                </span>

                <div className="message-actions">

                  {message.status === "Unread" && (
                    <button
                      className="message-read"
                      onClick={() =>
                        markAsRead(message.id)
                      }
                    >
                      ✓ Mark as Read
                    </button>
                  )}

                  <button
                    className="message-reply"
                    onClick={() =>
                      window.location.href = `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`
                    }
                  >
                    Reply
                  </button>

                  <button
                    className="message-delete"
                    onClick={() =>
                      deleteMessage(message.id)
                    }
                  >
                    Delete
                  </button>

                </div>

              </div>

            </div>
          ))
        ) : (
          <div className="no-messages">
            {messages.length ? "No messages match your search" : "No messages yet. Contact form submissions appear here."}
          </div>
        ))}

      </div>
    </div>
  );
}