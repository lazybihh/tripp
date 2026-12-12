// AdminExploreContent: page-specific site content editor.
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
import destinationService from "../../services/destinationService";
import { contentPages } from "./AdminLayout";
import { FEATURED_LIMIT } from "../Explore";
import DestinationPicker from "../../components/DestinationPicker";
import uploadService from "../../services/uploadService";
import "./AdminSiteEditor.css";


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
  else if (m.type === "destpicks")
    control = <DestinationPicker value={value} onChange={onChange} max={FEATURED_LIMIT} />;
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
        <span className="ac-row-label">{m.label}</span>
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

const page = "explore";
const info = contentPages.find((item) => item.id === page);

export default function AdminExploreContent() {
  return <ExplorePageEditor page={page} info={info} pageService={exploreService} />;
}

function ExplorePageEditor({ page, info, pageService }) {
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

      {page === "explore" && (
        <ExploreCategoryManager
          value={destinationService.getExploreCategories()}
          onError={showError}
          onSaved={() => setStatus({ type: "ok", text: "Explore categories saved and destination assignments updated." })}
        />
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

function ExploreCategoryManager({ value, onError, onSaved }) {
  const [categories, setCategories] = useState(() =>
    (Array.isArray(value) ? value : []).map((category, index) => typeof category === "string"
      ? { id: destinationService.makeCategoryId(category), name: category }
      : { ...category, id: category.id || destinationService.makeCategoryId(category.name || `category-${index}`) })
  );
  const [newCategory, setNewCategory] = useState("");

  const rename = (index, label) => {
    setCategories((current) => current.map((item, i) => (i === index ? { ...item, name: label } : item)));
  };

  const move = (index, direction) => {
    const next = [...categories];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setCategories(next);
  };

  const remove = (index) => {
    const category = categories[index];
    if (!window.confirm(`Remove "${category.name}" from Explore and its destination assignments?`)) return;
    setCategories((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const save = async () => {
    const cleanedNames = categories.map((item) => item.name.trim());
    if (cleanedNames.some((name) => !name)) {
      onError("Category names cannot be empty.");
      return;
    }
    if (new Set(cleanedNames.map((name) => name.toLocaleLowerCase())).size !== cleanedNames.length) {
      onError("Category names must be unique.");
      return;
    }
    try {
      await destinationService.saveExploreCategories(categories);
      onSaved();
    } catch (error) {
      onError(error.message);
    }
  };

  return (
    <section className="ac-group">
      <div className="ac-group-head">
        <span>Explore categories</span>
        <span className="ac-group-meta">{categories.length} categories</span>
      </div>
      <div className="ac-group-body ac-category-manager">
        <p className="ac-hint">Category removal clears its assignments from every destination. Assign categories in the destination editor.</p>
        {categories.map((category, index) => (
          <div className="ac-category-row" key={category.id}>
            <input aria-label={`Category ${index + 1}`} value={category.name} onChange={(event) => rename(index, event.target.value)} />
            <button type="button" className="ac-btn ac-btn-light" title="Move up" aria-label={`Move ${category.name} up`} onClick={() => move(index, -1)} disabled={index === 0}>↑</button>
            <button type="button" className="ac-btn ac-btn-light" title="Move down" aria-label={`Move ${category.name} down`} onClick={() => move(index, 1)} disabled={index === categories.length - 1}>↓</button>
            <button type="button" className="ac-btn ac-btn-light ac-category-delete" onClick={() => remove(index)}>Delete</button>
          </div>
        ))}
        <div className="ac-category-add">
          <input value={newCategory} placeholder="New category name" aria-label="New category name" onChange={(event) => setNewCategory(event.target.value)} />
          <button type="button" className="ac-btn ac-btn-light" disabled={!newCategory.trim()} onClick={() => {
            const name = newCategory.trim();
            if (categories.some((item) => item.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase())) {
              onError("Category names must be unique.");
              return;
            }
            setCategories((current) => [...current, { id: destinationService.makeCategoryId(name), name }]);
            setNewCategory("");
          }}>＋ Add category</button>
        </div>
        <div className="ac-category-save">
          <button type="button" className="ac-btn ac-btn-gold" onClick={save}>Save categories</button>
        </div>
      </div>
    </section>
  );
}
