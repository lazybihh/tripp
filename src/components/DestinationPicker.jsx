// Admin control: pick destinations from the MASTER list.
// Only existing destinations that are not already picked can be added.
// The picked ones can be reordered and removed. Their details
// (name, state, image, price...) are read-only here - they are edited
// in the Destinations admin.
import { useState } from "react";
import { Link } from "react-router-dom";
import { useDestinations } from "../services/destinationService";
import { SearchSelect } from "./SharedUi";
import { contentLimits } from "../services/contentMeta";

export default function DestinationPicker({ value, onChange, listKey }) {
  const max = contentLimits[listKey] || Infinity;
  const { destinations, getById } = useDestinations();
  const [choice, setChoice] = useState("");

  const picked = Array.isArray(value) ? value : [];
  const available = destinations.filter((d) => d.published !== false && !picked.includes(d.id));

  if (destinations.length === 0) {
    return (
      <p className="ac-empty">
        Add the destination in <Link to="/admin-secret/destinations">Destinations</Link> first.
      </p> 
    );
  }

  const move = (i, dir) => {
    const next = [...picked];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  const full = picked.length >= max;
  const add = () => {
    if (!choice || full) return;
    onChange([...picked, choice]);
    setChoice("");
  };

  return (
    <div className="ac-list">
      <p className="ac-hint">Edit this in Destinations - name, image, price and rating come from there.</p>

      {picked.map((id, i) => {
        const d = getById(id);
        return (
          <div className="ac-item" key={id}>
            <div className="ac-item-head">
              <span className="ac-item-title">
                <span className="ac-item-num">{i + 1}</span>
                {d ? `${d.name} - ${d.state}` : "(this destination was deleted)"}
              </span>
              {d?.image ? (
                <img
                  src={d.image}
                  alt={`${d.name} main image`}
                  style={{ width: 120, height: 72, objectFit: "cover", borderRadius: 8, margin: "8px 0" }}
                />
              ) : (
                <div className="ac-empty" style={{ margin: "8px 0" }}>No destination image</div>
              )}
              <div className="ac-item-tools">
                <button type="button" title="Move up" onClick={() => move(i, -1)}>↑</button>
                <button type="button" title="Move down" onClick={() => move(i, 1)}>↓</button>
                <button type="button" title="Remove" className="ac-danger" onClick={() => onChange(picked.filter((x) => x !== id))}>✕</button>
              </div>
            </div>
          </div>
        );
      })}

      {picked.length === 0 && <p className="ac-empty">Nothing picked yet.</p>}

      {max !== Infinity && (
        <p className="ac-hint">
          {picked.length} of {max} used. {full ? "This section is full: remove one to add another." : `You can add ${max - picked.length} more.`}
        </p>
      )}

      <div className="ac-list-actions">
        <SearchSelect
          value={choice}
          onChange={setChoice}
          disabled={full}
          placeholder={full ? "Section is full" : available.length ? "Search a destination..." : "All destinations are already added"}
          options={available.map((d) => ({ value: d.id, label: `${d.name} - ${d.state}` }))}
        />
        <button type="button" className="ac-btn ac-btn-gold" disabled={!choice || full} onClick={add}>＋ Add</button>
      </div>
    </div>
  );
}
