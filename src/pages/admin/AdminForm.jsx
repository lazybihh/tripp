// AdminForm: Admin > Content > Form. Picks the banner (image or video) shown at the top of the Plan Trip page
// for each destination. The banner is saved on the destination itself (field "tripBanner"), so it needs no extra
// storage: choosing a destination in the Plan Trip form shows that destination's banner, and a destination
// without one shows the default banner. Every banner accepts a pasted link OR an uploaded file.
import { useEffect, useMemo, useRef, useState } from "react";
import BackButton from "../../components/BackButton";
import { getDestinationBannerImage, useDestinations } from "../../services/destinationService";
import destinationService from "../../services/destinationService";
import uploadService from "../../services/uploadService";
import "./AdminSiteEditor.css";

const DEFAULT_BANNER = "/trip1-small.mp4"; // same default as pages/TripPlan.jsx
const isVideo = (value) => typeof value === "string" && (/\.(mp4|webm|ogg)(\?|$)/i.test(value) || value.startsWith("data:video"));

function MediaInput({ value, onChange, onError, placeholder }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const upload = async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadService.uploadFile(file));
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const shown = value || DEFAULT_BANNER;
  return (
    <div className="ac-media">
      {isVideo(shown) ? (
        <video className="ac-media-preview" src={shown} muted loop autoPlay playsInline />
      ) : (
        <img className="ac-media-preview" src={shown} alt="" />
      )}
      <div className="ac-media-side">
        <input type="text" value={value || ""} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
        <button type="button" className="ac-btn ac-btn-light" disabled={busy} onClick={() => fileRef.current.click()}>
          {busy ? "Uploading..." : "⬆ Upload image / video"}
        </button>
        <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={upload} />
      </div>
    </div>
  );
}

export default function AdminForm() {
  const { destinations } = useDestinations();
  const [draft, setDraft] = useState({}); // unsaved edits { destinationId: url }
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(null); // { type, text }

  const dirtyCount = Object.keys(draft).length;
  useEffect(() => {
    const warn = (event) => { if (dirtyCount) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyCount]);

  const valueOf = (destination) => (destination.id in draft ? draft[destination.id] : destination.tripBanner || getDestinationBannerImage(destination));

  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () => destinations.filter((item) => !q || `${item.name} ${item.slug || ""}`.toLowerCase().includes(q)),
    [destinations, q]
  );

  const save = async () => {
    try {
      const next = destinations.map((destination) => {
        if (!(destination.id in draft)) return destination;
        const { tripBanner: _old, ...rest } = destination; // eslint-disable-line no-unused-vars
        const url = String(draft[destination.id] || "").trim();
        return url ? { ...rest, tripBanner: url } : rest; // empty = back to the default banner
      });
      await destinationService.saveDestinations(next);
      setDraft({});
      setStatus({ type: "ok", text: "Saved! The Plan Trip banner is updated." });
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    }
  };

  return (
    <div className="ac-page">
      <div className="back-row"><BackButton to="/admin-secret/content" tone="light" /></div>
      <div className="ac-header">
        <div>
          <h1>📝 Form</h1>
          <p>
            Choose the banner (image or video) at the top of the Plan Trip page. When a visitor picks a destination in the form,
            the banner changes to that destination&apos;s banner. Paste a link or upload a file. A destination with no banner shows the default one.
          </p>
        </div>
        <div className="ac-header-actions">
          {dirtyCount > 0 && (
            <span className="ac-dirty-flag">
              <span className="ac-dirty-dot" aria-hidden="true" />
              {dirtyCount} unsaved change{dirtyCount > 1 ? "s" : ""}
            </span>
          )}
          <a className="ac-btn ac-btn-light" href="/trip-plan" target="_blank" rel="noreferrer">View live page ↗</a>
        </div>
      </div>

      {status && <div className={`ac-status ac-status-${status.type}`} onClick={() => setStatus(null)}>{status.text}</div>}

      <section className="ac-group">
        <div className="ac-section-head ac-group-section-head">
          <div>
            <h2>Destination banners</h2>
            <p>Paste a link or upload an image / video. An empty field means this destination shows the default banner.</p>
          </div>
          <span className="ac-group-meta">{shown.length} destinations</span>
        </div>

        <div className="ac-toolbar">
          <input className="ac-search" type="search" placeholder="Search destinations..." value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>

        <div className="ac-group-body">
          {shown.length === 0 && <p className="ac-note">No destinations found. Add one in Destinations first.</p>}
          {shown.map((destination) => {
            const value = valueOf(destination);
            return (
              <div className={`ac-row ${destination.id in draft ? "ac-row-changed" : ""}`} key={destination.id}>
                <div className="ac-row-top">
                  <span className="ac-badge ac-badge-img">{value ? "Own banner" : "Using default"}</span>
                  <span className="ac-row-label">{destination.name}{destination.published === false ? " (unpublished)" : ""}</span>
                  {value && (
                    <button type="button" className="ac-link-btn" onClick={() => setDraft((current) => ({ ...current, [destination.id]: "" }))}>↺ Use default</button>
                  )}
                </div>
                <MediaInput
                  value={value}
                  onChange={(next) => setDraft((current) => ({ ...current, [destination.id]: next }))}
                  onError={(text) => setStatus({ type: "error", text })}
                  placeholder="Paste an image / video link (empty = default banner)"
                />
              </div>
            );
          })}
        </div>
      </section>

      <div className={`ac-savebar ${dirtyCount ? "ac-savebar-on" : ""}`}>
        <span>{dirtyCount ? `${dirtyCount} unsaved change${dirtyCount > 1 ? "s" : ""}` : "No unsaved changes"}</span>
        <button type="button" className="ac-btn ac-btn-light" disabled={!dirtyCount} onClick={() => setDraft({})}>Discard</button>
        <button type="button" className="ac-btn ac-btn-gold" disabled={!dirtyCount} onClick={save}>Save changes</button>
      </div>
    </div>
  );
}
