// AdminHomeContent: page-specific site content editor.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import BackButton from "../../components/BackButton";
import homeService from "../../services/homeService";
import aboutService from "../../services/aboutService";
import exploreService from "../../services/exploreService";
import destinationsPageService from "../../services/destinationsPageService";
import faqService from "../../services/faqService";
import guidesService from "../../services/guidesService";
import contactService from "../../services/contactService";
import { wishlistContentService } from "../../services/wishlistService";
import sharedDefaults from "../../services/sharedDefaults";
import { useDestinations } from "../../services/destinationService";
import { contentPages } from "./AdminLayout";
import { MOOD_LIMIT } from "../../components/TravelMood";
import { POPULAR_DESTINATIONS_LIMIT } from "../../components/PopularDestinations";
import { TAPE_DESTINATIONS_LIMIT } from "../../components/TravelTape";
import { DETOURS_LIMIT } from "../../components/LittleDetours";
import { STAYS_LIMIT } from "../../components/StayHighlights";
import { NOTES_LIMIT } from "../../components/TravelNotes";
import { BEFORE_ITEMS_LIMIT } from "../../components/BeforeYouGo";
import DestinationPicker from "../../components/DestinationPicker";
import uploadService from "../../services/uploadService";
import { iconNames, SearchSelect } from "../../components/SharedUi";
import { getDestinationPriceText } from "../../services/plannerService.js";
import "./AdminSiteEditor.css";


const ADVANCED_FIELDS = ["id", "className"];
const IMAGE_FIELD = /^(image|img|photo|src|poster|avatar|thumbnail|cover)/i;
const clone = (value) => JSON.parse(JSON.stringify(value));
const nice = (value) => value.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
/* =========================================================
   SMALL HELPERS
========================================================= */

const TYPE_NAMES = {
  text: "Text",
  link: "Link",
  img: "Image / Video",
  alt: "Image description",
  ph: "Placeholder",
  tip: "Tooltip",
  vis: "Section",
  list: "List",
  destpicks: "Destinations",
};

// The most items each home list may hold, read from the section that displays it.
const LIST_LIMITS = {
  "home.mood.moods": MOOD_LIMIT,
  "home.popular.destinations": POPULAR_DESTINATIONS_LIMIT,
  "home.tape.destinations": TAPE_DESTINATIONS_LIMIT,
  "home.detours.detours": DETOURS_LIMIT,
  "home.stays.stays": STAYS_LIMIT,
  "home.notes.notes": NOTES_LIMIT,
  "home.before.beforeItems": BEFORE_ITEMS_LIMIT,
};

const SITE_LINKS = [
  "/", "/explore", "/destinations", "/trip-plan", "/create-trip", "/booking",
  "/login", "/signup", "/about-us", "/contact", "/faqs", "/guides",
];


const serviceForKey = (key) => {
  if (key.startsWith("home.")) return homeService;
  if (key.startsWith("about.")) return aboutService;
  if (key.startsWith("explore.")) return exploreService;
  if (key.startsWith("destinations.")) return destinationsPageService;
  if (key.startsWith("faqs.")) return faqService;
  if (key.startsWith("guides.")) return guidesService;
  if (key.startsWith("contact.")) return contactService;
  if (key.startsWith("wishlist.")) return wishlistContentService;
  return null;
};
const getValue = (key) => serviceForKey(key)?.get(key) ?? sharedDefaults[key];
const getDefault = (key) => serviceForKey(key)?.getDefault(key) ?? sharedDefaults[key];
const groupValues = (values) => {
  const groups = new Map();
  Object.entries(values).forEach(([key, value]) => {
    const service = serviceForKey(key);
    if (!service || key === "explore.page.categories") return;
    if (!groups.has(service)) groups.set(service, {});
    groups.get(service)[key] = value;
  });
  return groups;
};
const runForKeys = (keys, method) => {
  const groups = new Map();
  keys.forEach((key) => {
    const service = serviceForKey(key);
    if (!service) return;
    if (!groups.has(service)) groups.set(service, []);
    groups.get(service).push(key);
  });
  return Promise.all([...groups].map(([service, serviceKeys]) => service[method](serviceKeys)));
};

/* =========================================================
   ONE FIELD
========================================================= */

function Field({ k, meta, value, changed, onChange, onReset, onError }) {
  const m = meta || { type: "text", label: k };

  let control;
  if (m.type === "vis")
    control = (
      <label className="ac-switch">
        <input type="checkbox" checked={value !== false} onChange={(e) => onChange(e.target.checked)} />
        <span /> {value !== false ? "Visible on the website" : "Hidden from the website"}
      </label>
    );
  else if (m.type === "img") control = <MediaInput value={value} onChange={onChange} onError={onError} />;
  else if (m.type === "list")
    control = <ListEditor listKey={k} value={value} defaultValue={getDefault(k)} hint={m.hint} onChange={onChange} onError={onError} />;
  else if (m.type === "destpicks")
    control = <DestinationPicker value={value} onChange={onChange} max={LIST_LIMITS[k]} />;
  else if (m.type === "link")
    control = (
      <>
        <input type="text" list="ac-site-links" value={value || ""} onChange={(e) => onChange(e.target.value)} />
      </>
    );
  else if (typeof value === "string" && (value.length > 70 || value.includes("\n")))
    control = <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} />;
  else control = <input type="text" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;

  const emptyNote =
    (m.type === "text" || m.type === "link") && value === "" ? " — empty: buttons with an empty label are hidden" : "";

  return (
    <div className={`ac-row ${changed ? "ac-row-changed" : ""} ${m.type === "list" || m.type === "destpicks" ? "ac-row-wide" : ""}`}>
      <div className="ac-row-top">
        <span className={`ac-badge ac-badge-${m.type}`}>{TYPE_NAMES[m.type]}</span>
        <span className="ac-row-label">{m.type === "list" ? nice(m.label) : m.label}</span>
        {changed && (
          <button type="button" className="ac-link-btn" onClick={onReset}>↺ Undo to original</button>
        )}
      </div>
      {control}
      {emptyNote && <p className="ac-note">{emptyNote.slice(3)}</p>}
    </div>
  );
}

/* =========================================================
   PAGE EDITOR
========================================================= */

const page = "home";
const info = contentPages.find((item) => item.id === page);

export default function AdminHomeContent() {
  return <HomePageEditor page={page} info={info} pageService={homeService} />;
}

function HomePageEditor({ page, info, pageService }) {
  const [draft, setDraft] = useState({}); // unsaved edits  { key: value }
  const [query, setQuery] = useState("");
  // group name -> true/false (the first group of the page starts open)
  const [open, setOpen] = useState({});
  const [status, setStatus] = useState(null); // { type, text }
  const [contentMeta, setContentMeta] = useState({});
  const [metaReady, setMetaReady] = useState(false);
  useEffect(() => {
    let active = true;
    pageService.getEditorMeta().then((meta) => {
      if (!active) return;
      setContentMeta(meta);
      setMetaReady(true);
    }).catch((error) => {
      if (!active) return;
      setMetaReady(true);
      setStatus({ type: "error", text: "Could not load page field definitions: " + error.message });
    });
    return () => { active = false; };
  }, [pageService]);
  useEffect(() => {
    if (!metaReady) return;
    const first = Object.values(contentMeta)
      .filter((field) => field.page === page)
      .sort((a, b) => a.order - b.order)[0];
    if (first) setOpen({ [first.group]: true });
  }, [metaReady, contentMeta, page]);

  // every field of this page, in the same order as on the website
  const keys = useMemo(
    () =>
      Object.keys(contentMeta)
        .filter((k) => contentMeta[k].page === page)
        .sort((a, b) => contentMeta[a].order - contentMeta[b].order),
    [page, contentMeta]
  );

  const groups = useMemo(() => {
    const map = new Map();
    keys.forEach((k) => {
      const g = contentMeta[k].group;
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(k);
    });
    return [...map.entries()];
  }, [keys, contentMeta]);

  // warn before leaving with unsaved edits
  const dirtyCount = Object.keys(draft).length;
  useEffect(() => {
    const warn = (e) => { if (dirtyCount) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyCount]);

  const valueOf = (k) => (k in draft ? draft[k] : getValue(k));
  const isChanged = (k) =>
    JSON.stringify(valueOf(k)) !== JSON.stringify(getDefault(k));

  const edit = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const showError = (text) => setStatus({ type: "error", text });

  const save = async () => {
    try {
      await Promise.all([...groupValues(draft)].map(([service, values]) => service.saveMany(values)));
      if ("explore.page.categories" in draft) await exploreService.saveCategories(draft["explore.page.categories"]);
      setDraft({});
      setStatus({ type: "ok", text: "Saved! The website is updated." });
    } catch (err) {
      showError(err.message);
    }
  };

  // SAVE PERMANENTLY: the current content becomes the restore point.
  const savePermanently = async () => {
    const ok = window.confirm(
      `Save the ${info.label} permanently?\n\nThis becomes the version "Undo all" returns to. Anything older is forgotten and cannot be brought back.`
    );
    if (!ok) return;
    try {
      if (dirtyCount) {
        await Promise.all([...groupValues(draft)].map(([service, values]) => service.saveMany(values)));
        if ("explore.page.categories" in draft) await exploreService.saveCategories(draft["explore.page.categories"]);
      }
      await runForKeys(keys, "commitKeys");
      setDraft({});
      setStatus({ type: "ok", text: "Saved permanently. This is now the restore point for Undo all." });
    } catch (err) {
      showError(err.message);
    }
  };

  // UNDO ALL: back to the last permanent save (or the original content if there is none yet).
  const undoAll = async () => {
    if (!window.confirm(`Undo all changes on the ${info.label} back to the last permanent save?`)) return;
    try {
      await runForKeys(keys, "revertKeys");
      setDraft({});
      setStatus({ type: "ok", text: "Page restored to the last permanent save." });
    } catch (err) {
      showError(err.message);
    }
  };

  const undoField = (k) => {
    setDraft((d) => ({ ...d, [k]: getDefault(k) }));
  };

  // search
  const q = query.trim().toLowerCase();
  const matches = (k) => {
    if (!q) return true;
    const v = valueOf(k);
    const text = typeof v === "string" ? v : JSON.stringify(v);
    return `${contentMeta[k].label} ${text}`.toLowerCase().includes(q);
  };


  return (
    <div className="ac-page">
      <div className="back-row"><BackButton to="/admin-secret/content" tone="light" /></div>
      <datalist id="ac-site-links">
        {SITE_LINKS.map((l) => <option key={l} value={l} />)}
      </datalist>

      {/* HEADER */}
      <div className="ac-header">
        <div>
          <h1>{info.icon} {info.label}</h1>
          <p>
            Edit any text, button, link, image or card on this page. Changes go live when you press Save.
          </p>
        </div>
        <a className="ac-btn ac-btn-light" href={info.path} target="_blank" rel="noreferrer">
          View live page ↗
        </a>
      </div>

      {/* TOOLBAR */}
      <div className="ac-toolbar">
        <input
          className="ac-search"
          type="search"
          placeholder="Search any text on this page..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="button" className="ac-link-btn" onClick={() => setOpen(Object.fromEntries(groups.map(([g]) => [g, true])))}>Expand all</button>
        <button type="button" className="ac-link-btn" onClick={() => setOpen({})}>Collapse all</button>
        <button type="button" className="ac-btn ac-btn-gold" onClick={savePermanently}>Save permanently</button>
        <button type="button" className="ac-link-btn ac-danger-text" onClick={undoAll}>Undo all</button>
      </div>

      {page === "explore" && (
        <p className="ac-hint">
          Every destination card on Explore comes automatically from{" "}
          <Link to="/admin-secret/destinations">Destinations</Link>. Add or edit a destination there.
        </p>
      )}

      {status && (
        <div className={`ac-status ac-status-${status.type}`} onClick={() => setStatus(null)}>
          {status.text}
        </div>
      )}

      {!metaReady ? (
        <p className="ac-empty">Loading page editor fields…</p>
      ) : (
        groups.map(([group, groupKeys]) => {
          const shown = groupKeys.filter(matches);
          if (!shown.length) return null;
          const isOpen = q ? true : !!open[group];
          const edited = groupKeys.filter((k) => k in draft).length;

          return (
            <section className="ac-group" key={group}>
              <button type="button" className="ac-group-head" aria-expanded={isOpen} onClick={() => setOpen({ ...open, [group]: !open[group] })}>
                <span>{group}</span>
                <span className="ac-group-meta">
                  {edited > 0 && <b>{edited} unsaved</b>}
                  {shown.length} fields {isOpen ? "▾" : "▸"}
                </span>
              </button>
              {isOpen && (
                <div className="ac-group-body">
                  {shown.map((k) => (
                    <Field
                      key={k}
                      meta={contentMeta[k]}
                      k={k}
                      value={valueOf(k)}
                      changed={isChanged(k)}
                      onChange={(v) => edit(k, v)}
                      onReset={() => undoField(k)}
                      onError={showError}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })
      )}
      {/* SAVE BAR */}
      <div className={`ac-savebar ${dirtyCount ? "ac-savebar-on" : ""}`}>
        <span>{dirtyCount ? `${dirtyCount} unsaved change${dirtyCount > 1 ? "s" : ""}` : "No unsaved changes"}</span>
        <button type="button" className="ac-btn ac-btn-light" disabled={!dirtyCount} onClick={() => setDraft({})}>Discard</button>
        <button type="button" className="ac-btn ac-btn-gold" disabled={!dirtyCount} onClick={save}>Save changes</button>
      </div>
    </div>
  );
}


const isVideo = (value) => typeof value === "string" && (/\.(mp4|webm|ogg)(\?|$)/i.test(value) || value.startsWith("data:video"));

function MediaInput({ value, onChange, onError }) {
  const fileRef = useRef(null);

  const upload = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      onChange(await uploadService.uploadFile(file));
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <div className="ac-media">
      {value ? (
        isVideo(value) ? (
          <video className="ac-media-preview" src={value} muted />
        ) : (
          <img className="ac-media-preview" src={value} alt="" />
        )
      ) : (
        <div className="ac-media-preview ac-media-empty">No file</div>
      )}

      <div className="ac-media-side">
        <input
          type="text"
          value={value || ""}
          placeholder="Paste an image / video link"
          onChange={(e) => onChange(e.target.value)}
        />
        <button type="button" className="ac-btn ac-btn-light" onClick={() => fileRef.current.click()}>
          ⬆ Upload file
        </button>
        <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={upload} />
      </div>
    </div>
  );
}

function ListEditor({ listKey, value, defaultValue = [], onChange, onError, hint }) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [openItem, setOpenItem] = useState(null);
  const { destinations } = useDestinations();

  const items = value || [];
  const max = LIST_LIMITS[listKey] || Infinity;
  const full = items.length >= max;
  const defaultFirst = (defaultValue || [])[0];
  const linksDestination = defaultFirst && typeof defaultFirst === "object" && "destinationId" in defaultFirst;

  // Items link to a destination by id. Older saved items only had a typed
  // place name, so we find the matching destination for them here.
  const withDest = (item) => {
    if (!linksDestination || typeof item !== "object" || "destinationId" in item) return item;
    const place = String(item.place || "").toLowerCase();
    const found = destinations.find((d) => place.includes(d.name.toLowerCase()));
    const { place: _old, ...rest } = item; // eslint-disable-line no-unused-vars
    return { destinationId: found ? found.id : "", ...rest };
  };
  const isStringList = items.length > 0 ? typeof items[0] === "string" : typeof (defaultValue || [])[0] === "string";

  const update = (next) =>
    onChange(
      next.map((item) => {
        if (listKey !== "home.mood.moods" || !item || typeof item !== "object" || item.destinationId === undefined) return item;
        const { image: _image, ...linkedItem } = item; // eslint-disable-line no-unused-vars
        return linkedItem;
      })
    );
  const setItem = (i, next) => update(items.map((it, idx) => (idx === i ? next : it)));
  const setField = (i, field, v) => setItem(i, { ...withDest(items[i]), [field]: v });

  const move = (i, dir) => {
    const next = [...items];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    update(next);
  };

  const remove = (i) => {
    if (window.confirm("Delete this item?")) update(items.filter((_, idx) => idx !== i));
  };

  const makeCopy = (source) => {
    const copy = clone(source);
    if (typeof copy === "object" && "id" in copy) copy.id = `item-${Date.now()}`;
    return copy;
  };

  const add = () => {
    if (full) return;
    const template = items.length ? items[items.length - 1] : (defaultValue || [])[0];
    if (template === undefined) return update([...items, isStringList ? "New item" : {}]);
    update([...items, makeCopy(template)]);
    setOpenItem(items.length);
  };

  const duplicate = (i) => {
    if (full) return;
    const next = [...items];
    next.splice(i + 1, 0, makeCopy(items[i]));
    update(next);
  };

  const title = (item, i) => {
    if (typeof item === "string") return item || `Item ${i + 1}`;
    const t = item.title || item.name || item.label || item.question || item.heading || item.text;
    return typeof t === "string" && t ? t : `Item ${i + 1}`;
  };

  const renderField = (i, field, v) => {
    const linkedItem = withDest(items[i]);
    if (listKey === "home.mood.moods" && IMAGE_FIELD.test(field) && linkedItem.destinationId !== undefined) {
      const destination = destinations.find((item) => item.id === linkedItem.destinationId);
      return (
        <div>
          {destination?.image ? (
            <img className="ac-media-preview" src={destination.image} alt={`${destination.name} main image`} />
          ) : (
            <div className="ac-media-preview ac-media-empty">No destination image</div>
          )}
          <small>{destination ? `Main image from ${destination.name}; change it in Destinations.` : "Choose an available destination to show its main image."}</small>
        </div>
      );
    }
    if (field === "destinationId")
      return (
        <>
          <SearchSelect
            value={v || ""}
            onChange={(value) => setField(i, field, value)}
            placeholder={destinations.length ? "Search a destination..." : "Add the destination in Destinations first"}
            options={[...(v && !destinations.some((d) => d.id === v) ? [{ value: v, label: "(not available - choose another)" }] : []), ...destinations.map((d) => ({ value: d.id, label: `${d.name} - ${d.state}` }))]}
          />
          {(() => {
            const linked = destinations.find((d) => d.id === v);
            return linked ? (
              <div className="ac-linked-preview">
                {linked.image && <img src={linked.image} alt={`${linked.name} main`} />}
                <small>
                  {linked.name} · {linked.state}<br />
                  {getDestinationPriceText(linked)} · ★ {linked.rating}<br />
                  Read-only: edit these in Destinations.
                </small>
              </div>
            ) : null;
          })()}
          <small>Place name and link come from this destination. Edit it in Destinations.</small>
        </>
      );
    if (field === "icon")
      return (
        <SearchSelect
          value={v || ""}
          onChange={(value) => setField(i, field, value)}
          allowClear
          placeholder="Search an icon..."
          options={iconNames.map((n) => ({ value: n, label: n.slice(2) }))}
        />
      );
    if (IMAGE_FIELD.test(field))
      return <MediaInput value={v} onChange={(x) => setField(i, field, x)} onError={onError} />;
    if (Array.isArray(v))
      return (
        <input
          type="text"
          value={v.join(", ")}
          placeholder="Separate with commas"
          onChange={(e) => setField(i, field, e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
        />
      );
    if (typeof v === "boolean")
      return (
        <label className="ac-switch">
          <input type="checkbox" checked={v} onChange={(e) => setField(i, field, e.target.checked)} />
          <span /> {v ? "Yes" : "No"}
        </label>
      );
    if (typeof v === "number")
      return <input type="number" value={v} onChange={(e) => setField(i, field, Number(e.target.value))} />;
    if (typeof v === "string" && (v.length > 70 || v.includes("\n")))
      return <textarea rows={3} value={v} onChange={(e) => setField(i, field, e.target.value)} />;
    return <input type="text" value={v ?? ""} onChange={(e) => setField(i, field, e.target.value)} />;
  };

  return (
    <div className="ac-list">
      {hint && <p className="ac-hint">⚠ {hint}</p>}

      {items.map((item, i) => (
        <div className="ac-item" key={i}>
          <div className="ac-item-head">
            <button type="button" className="ac-item-title" onClick={() => setOpenItem(openItem === i ? null : i)}>
              <span className="ac-item-num">{i + 1}</span>
              {title(item, i)}
              <span className="ac-caret">{openItem === i || isStringList ? "▾" : "▸"}</span>
            </button>
            <div className="ac-item-tools">
              <button type="button" title="Move up" onClick={() => move(i, -1)}>↑</button>
              <button type="button" title="Move down" onClick={() => move(i, 1)}>↓</button>
              <button type="button" title="Duplicate" disabled={full} onClick={() => duplicate(i)}>⧉</button>
              <button type="button" title="Delete" className="ac-danger" onClick={() => remove(i)}>✕</button>
            </div>
          </div>

          {isStringList ? (
            <input className="ac-item-single" type="text" value={item} onChange={(e) => setItem(i, e.target.value)} />
          ) : (
            openItem === i && (
              <div className="ac-item-body">
                {Object.entries(withDest(item))
                  .filter(([f]) => showAdvanced || !ADVANCED_FIELDS.includes(f))
                  .map(([field, v]) => (
                    <label className="ac-field" key={field}>
                      <span className="ac-field-label">{field === "destinationId" ? "Linked destination" : nice(field)}</span>
                      {renderField(i, field, v)}
                    </label>
                  ))}
              </div>
            )
          )}
        </div>
      ))}

      {items.length === 0 && <p className="ac-empty">This list is empty.</p>}

      <div className="ac-list-actions">
        <button type="button" className="ac-btn ac-btn-gold" disabled={full} onClick={add}>＋ Add new item</button>
        {max !== Infinity && (
          <span className="ac-hint">
            {items.length} of {max} cards. {full ? "The design is full: delete or edit a card instead." : `${max - items.length} free.`}
          </span>
        )}
        {!isStringList && (
          <button type="button" className="ac-link-btn" onClick={() => setShowAdvanced(!showAdvanced)}>
            {showAdvanced ? "Hide" : "Show"} advanced fields (id, style class)
          </button>
        )}
      </div>
    </div>
  );
}
