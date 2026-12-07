// Small shared pieces of the content system.
import * as Fi from "react-icons/fi";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./SharedUi.css";

// All available icon names (used by the admin icon picker)
export const iconNames = Object.keys(Fi).filter((n) => n.startsWith("Fi")).sort();

// Shows a react-icons (Feather) icon from its name, e.g. <DynIcon name="FiSun" />
export function DynIcon({ name }) {
  const Icon = Fi[name];
  return Icon ? <Icon /> : null;
}

// Shown on a page section when the master destination list is empty.
export function NoDestinations() {
  return (
    <section style={{ padding: "48px 24px", textAlign: "center" }}>
      <p>Add the destination in Destinations first.</p>
      <Link to="/admin-secret/destinations">Go to Destinations admin</Link>
    </section>
  );
}

// Loading / error line for any list that is read through a service.
// Returns null when the data is ready, so a page can write:
//   const state = AsyncState({ loading, error, onRetry }); if (state) return state;
export function AsyncState({ loading, error, onRetry, className = "" }) {
  if (loading) return <div className={className} role="status">Loading...</div>;
  if (error) {
    return (
      <div className={className} role="alert">
        {error}{" "}
        {onRetry && <button type="button" onClick={onRetry}>Try again</button>}
      </div>
    );
  }
  return null;
}

/* ---------------------------------------------------------
   SEARCHABLE DROPDOWN  (one component used by the trip form and the admin)
   - click or focus to open a scrollable list
   - type to filter the list
   - allowCustom: typed text that matches nothing is kept as the value
   options: [{ value, label }]   or plain strings
--------------------------------------------------------- */
export function SearchSelect({
  value, onChange, options, placeholder = "Search...", emptyLabel = "No matches",
  allowCustom = false, allowClear = false, disabled = false, id, className = "", icon = null, inputMode,
}) {
  const list = useMemo(
    () => options.map((o) => (typeof o === "object" ? o : { value: o, label: o })),
    [options]
  );
  const selected = list.find((o) => o.value === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const box = useRef(null);
  const wasOpenOnMouseDown = useRef(false);

  const shownText = open ? query : selected ? selected.label : allowCustom ? value || "" : "";
  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () => (q ? list.filter((o) => o.label.toLowerCase().includes(q)) : list),
    [list, q]
  );

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (box.current && !box.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const choose = (option) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
    setQuery("");
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setCursor((c) => Math.min(c + 1, filtered.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      if (filtered[cursor] && !filtered[cursor].disabled) choose(filtered[cursor]);
      else if (allowCustom && query.trim()) choose({ value: query.trim() });
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className={`ss-box ${className}`} ref={box}>
      {icon && <span className="ss-icon">{icon}</span>}
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        autoComplete="off"
        disabled={disabled}
        className={`ss-input ${icon ? "ss-has-icon" : ""}`}
        placeholder={selected ? selected.label : placeholder}
        value={shownText}
        onMouseDown={() => {
          wasOpenOnMouseDown.current = open;
        }}
        onFocus={() => { setOpen(true); setQuery(allowCustom && !selected ? value || "" : ""); setCursor(0); }}
        onClick={() => {
          if (wasOpenOnMouseDown.current) {
            setOpen(false);
          } else if (!open) {
            setOpen(true);
            setQuery(allowCustom && !selected ? value || "" : "");
            setCursor(0);
          }
          wasOpenOnMouseDown.current = false;
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setCursor(0);
          if (allowCustom) onChange(event.target.value);
        }}
        onKeyDown={onKeyDown}
      />
      {allowClear && value && !disabled && (
        <button
          type="button"
          className="ss-clear"
          aria-label="Clear"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onChange("");
          }}
        >
          ✕
        </button>
      )}
      <span className="ss-arrow" aria-hidden="true">▾</span>
      {open && (
        <ul
          className="ss-list"
          role="listbox"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          {filtered.length === 0 && <li className="ss-empty">{allowCustom ? "Press Enter to use your text" : emptyLabel}</li>}
          {filtered.map((option, index) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              aria-disabled={Boolean(option.disabled)}
              className={`ss-option ${index === cursor ? "ss-active" : ""} ${option.value === value ? "ss-selected" : ""} ${option.disabled ? "ss-disabled" : ""}`}
              onMouseEnter={() => { if (!option.disabled) setCursor(index); }}
              onMouseDown={(event) => {
                event.preventDefault();
                event.stopPropagation();
                choose(option);
              }}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
              }}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------------------------------------------------
   PAGINATION  (Explore: 12 per page, Destinations: 6 per page)
   Hidden when everything fits on one page.
--------------------------------------------------------- */
export function Pagination({ page, pageCount, onChange }) {
  if (pageCount <= 1) return null;

  // 1 … 4 5 6 … 20  (always the first, last and the pages around the current one)
  const numbers = [];
  for (let n = 1; n <= pageCount; n += 1) {
    if (n === 1 || n === pageCount || Math.abs(n - page) <= 1) numbers.push(n);
    else if (numbers[numbers.length - 1] !== "…") numbers.push("…");
  }

  return (
    <nav className="pager" aria-label="Pagination">
      <button type="button" className="pager-btn" disabled={page === 1} onClick={() => onChange(page - 1)}>‹ Prev</button>
      {numbers.map((n, index) =>
        n === "…" ? (
          <span className="pager-gap" key={`gap-${index}`}>…</span>
        ) : (
          <button
            type="button"
            key={n}
            className={`pager-btn ${n === page ? "pager-active" : ""}`}
            aria-current={n === page ? "page" : undefined}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        )
      )}
      <button type="button" className="pager-btn" disabled={page === pageCount} onClick={() => onChange(page + 1)}>Next ›</button>
    </nav>
  );
}
