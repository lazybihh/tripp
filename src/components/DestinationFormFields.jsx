// The Destination > Content form (also used by Add Destination).
// It holds the profile, the detail-page fields (hero, about, itinerary, gallery, section visibility),
// the Recommended Package and the "Allow trip planning" switch with its day limits.
// Stays, transport, interests, places and the schedule are edited on their own pages.
// The legacy price is computed from the recommended package.
import { useMemo, useState } from "react";
import destinationService from "../services/destinationService";
import uploadService from "../services/uploadService";
import { useDestinations } from "../services/destinationService";
import { usePlannerRules } from "../hooks/useAsync";
import { DEFAULT_PLANNER, RecommendedPackageEditor, getPackageWarnings } from "./PlannerFields";

/* ---------------------------------------------------------
   SAVE BAR (shared by the destination pages): status, warnings, Close and Save
--------------------------------------------------------- */
export function SaveBar({ page, submitLabel, onClose }) {
  return (
    <div className="destination-form-actions">
      {page.error ? <p className="destination-save-status" role="alert">{page.error}</p>
        : <p className="destination-save-status" role="status">{page.saved && !page.dirty ? "✓ Changes saved." : ""}</p>}
      {page.warnings.length > 0 && (
        <ul className="destination-save-warnings" role="status">
          {page.warnings.map((text) => <li key={text}>⚠ {text}</li>)}
        </ul>
      )}
      <button type="button" className="destination-cancel-btn" onClick={onClose}>
        Close
      </button>
      <button type="submit" className="destination-save-btn" disabled={page.busy}>
        {page.busy ? "Saving..." : submitLabel}
      </button>
    </div>
  );
}

const listToText = (items = []) => items.map((item) => {
  if (typeof item === "string") return item;
  return `${item.title || item.name || ""}${item.description ? ` | ${item.description}` : ""}`;
}).join("\n");

const infoToText = (items = []) =>
  items.map((item) => `${item.label || ""} | ${item.value || item.description || ""}`).join("\n");

const parseRows = (value, fields) => value.split("\n").map((line) => {
  const [first, ...rest] = line.split("|");
  const second = rest.join("|").trim();
  if (!first.trim() && !second) return null;
  return fields(first.trim(), second);
}).filter(Boolean);

const emptyForm = {
  name: "",
  slug: "",
  state: "",
  price: "",
  rating: "",
  description: "",
  detailedDescription: "",
  image: "",
  categories: [],
  duration: "",
  gallery: [],
  published: true,
  tag: "",
  highlights: "",
  heroTitle: "",
  heroTagline: "",
  aboutTitle: "",
  aboutDescription: "",
  bestTime: "",
  reviews: "",
  experiences: "",
  itinerary: "",
  itineraryTitle: "",
  additionalInfo: "",
  additionalInfoTitle: "",
  sections: {},
  enabled: false,
  minDays: DEFAULT_PLANNER.minDays,
  maxDays: DEFAULT_PLANNER.maxDays,
  recommendedPackage: undefined,
};

const toForm = (d) => ({
  name: d.name || "",
  slug: d.slug || "",
  state: d.state || "",
  price: d.price || "",
  rating: d.rating || "",
  description: d.description || "",
  detailedDescription: d.detailedDescription || d.description || "",
  image: d.image || "",
  categories: Array.isArray(d.categories) ? d.categories : [],
  duration: d.duration || d.days || "",
  gallery: Array.isArray(d.gallery) ? d.gallery : d.places || [],
  published: d.published !== false,
  tag: d.tag || "",
  highlights: (d.highlights || []).join(", "),
  heroTitle: d.heroTitle || d.name || "",
  heroTagline: d.heroTagline || d.description || "",
  aboutTitle: d.aboutTitle || "",
  aboutDescription: d.aboutDescription || "",
  bestTime: d.bestTime || "",
  reviews: d.reviews || "",
  experiences: listToText(d.experiences),
  itinerary: listToText(d.itinerary),
  itineraryTitle: d.itineraryTitle || "",
  additionalInfo: infoToText(d.additionalInfo),
  additionalInfoTitle: d.additionalInfoTitle || "",
  sections: d.sections || {},
  enabled: d.planner?.enabled === true,
  minDays: d.planner?.minDays ?? DEFAULT_PLANNER.minDays,
  maxDays: d.planner?.maxDays ?? DEFAULT_PLANNER.maxDays,
  recommendedPackage: d.planner?.recommendedPackage || undefined,
});

const sectionLabels = {
  hero: "Hero",
  quickInfo: "Quick information",
  about: "About",
  experiences: "Experiences",
  gallery: "Gallery",
  itinerary: "Itinerary",
  additionalInfo: "Additional information",
  booking: "Booking card",
};

// "" stays "" while the admin is typing; the planner validation rejects an empty day limit on save
const dayLimit = (value) => (value === "" || value === null || value === undefined ? "" : Number(value));


/* ---------------------------------------------------------
   GALLERY MANAGER (optional, Destination Detail page only)
   Each image has a caption and an optional "place page" - the page
   that opens when a visitor clicks the image.
--------------------------------------------------------- */
const PLACE_TEXT_FIELDS = [
  ["category", "Category"],
  ["location", "Location"],
  ["rating", "Rating"],
  ["reviews", "Review count"],
  ["duration", "Duration"],
  ["bestTime", "Best time"],
];
const toLines = (value) => (Array.isArray(value) ? value.join("\n") : "");
const fromLines = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);

export function GalleryEditor({ value = [], onChange, imagesReadOnly = false }) {
  const gallery = Array.isArray(value) ? value : [];
  const [openPlace, setOpenPlace] = useState(null);
  const [error, setError] = useState("");

  const update = (index, patch) =>
    onChange(gallery.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const updatePlace = (index, patch) =>
    update(index, { place: { ...(gallery[index].place || {}), ...patch } });

  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= gallery.length) return;
    const next = [...gallery];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="destination-gallery-editor">
      {gallery.length === 0 && <small>No gallery images. The gallery section stays hidden on the detail page until you add one.</small>}
      {gallery.map((item, index) => (
        <div className="destination-gallery-item" key={item.id}>
          <div className="destination-gallery-row">
            <div className="destination-gallery-preview">
              {item.image
                ? <img src={item.image} alt={item.name || `Gallery image ${index + 1}`} />
                : <span>Image preview</span>}
            </div>
            <div className="destination-gallery-fields">
              {!imagesReadOnly && <label>
                Image link
                <input
                  type="text"
                  value={item.image?.startsWith("data:") ? "" : item.image || ""}
                  placeholder={item.image?.startsWith("data:") ? "Uploaded image" : "Paste an image link"}
                  onChange={(event) => update(index, { image: event.target.value })}
                />
              </label>}
              {imagesReadOnly
                ? <label>Place image source<input readOnly value="Managed in Destinations → Places & Activities" /></label>
                : <label>
                Caption
                <input type="text" value={item.name || ""} placeholder="Image caption" onChange={(event) => update(index, { name: event.target.value })} />
              </label>}
              {!imagesReadOnly && <input type="file" accept="image/*" aria-label="Upload gallery image" onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                try { update(index, { image: await uploadService.uploadFile(file) }); setError(""); }
                catch (err) { setError(err.message); }
                event.target.value = "";
              }} />}
            </div>
            <div className="destination-gallery-actions">
              <button type="button" aria-label="Move image up" title="Move up" disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
              <button type="button" aria-label="Move image down" title="Move down" disabled={index === gallery.length - 1} onClick={() => move(index, 1)}>↓</button>
              <button type="button" onClick={() => setOpenPlace(openPlace === item.id ? null : item.id)}>
                {openPlace === item.id ? "Hide place page" : "Place page"}
              </button>
              <button type="button" className="destination-gallery-delete" onClick={() => onChange(gallery.filter((_, i) => i !== index))}>Remove</button>
            </div>
          </div>

          {openPlace === item.id && (
            <div className="destination-place-grid">
              {PLACE_TEXT_FIELDS.map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input type="text" value={item.place?.[name] || ""} onChange={(event) => updatePlace(index, { [name]: event.target.value })} />
                </label>
              ))}
              {!imagesReadOnly && <label className="destination-place-wide">
                Banner image link (optional, defaults to the gallery image)
                <input type="text" value={item.place?.image?.startsWith("data:") ? "" : item.place?.image || ""} onChange={(event) => updatePlace(index, { image: event.target.value })} />
              </label>}
              <label className="destination-place-wide">
                Description
                <textarea rows={2} value={item.place?.description || ""} onChange={(event) => updatePlace(index, { description: event.target.value })} />
              </label>
              <label className="destination-place-wide">
                Things to do (one per line)
                <textarea rows={3} value={toLines(item.place?.experiences)} onChange={(event) => updatePlace(index, { experiences: fromLines(event.target.value) })} />
              </label>
            </div>
          )}
        </div>
      ))}
      {!imagesReadOnly && <button
        type="button"
        className="destination-gallery-add"
        onClick={() => onChange([...gallery, { id: destinationService.makeGalleryImageId(), name: "", image: "" }])}
      >
        + Add gallery image
      </button>}
      {error && <small role="alert" style={{ color: "#c0392b" }}>{error}</small>}
    </div>
  );
}

/* ---------------------------------------------------------
   CONTENT FORM
   initial  - the saved destination (omit it to add a new one)
   page     - save state from useSavePage() (the page owns it, to warn before leaving unsaved edits)
   onSubmit - receives { fields, planner }: the top-level fields and ONLY the planner keys this page owns
--------------------------------------------------------- */
export default function DestinationFormFields({ initial, page, submitLabel, onSubmit, onCancel }) {
  const { categories: savedCategories, getById } = useDestinations();
  const { rules } = usePlannerRules();
  const [form, setForm] = useState(initial ? toForm(initial) : emptyForm);
  const [startForm] = useState(form);
  const editing = Boolean(initial);

  // the latest SAVED planner: hotels, transport, places... come from the other pages
  const livePlanner = editing ? getById(initial.id)?.planner : undefined;
  const categories = savedCategories;
  const planner = useMemo(() => ({
    ...DEFAULT_PLANNER,
    ...(livePlanner || {}),
    enabled: form.enabled,
    minDays: dayLimit(form.minDays),
    maxDays: dayLimit(form.maxDays),
    ...(form.recommendedPackage ? { recommendedPackage: form.recommendedPackage } : {}),
  }), [livePlanner, form.enabled, form.minDays, form.maxDays, form.recommendedPackage]);
  const packageWarnings = getPackageWarnings(livePlanner, rules);
  const packageDays = form.recommendedPackage?.days;

  const edit = (patch) => {
    page.markDirty();
    setForm((current) => ({ ...current, ...patch }));
  };
  const handleChange = (e) => edit({ [e.target.name]: e.target.value });
  const toggleCategory = (category) =>
    edit({
      categories: form.categories.includes(category)
        ? form.categories.filter((item) => item !== category)
        : [...form.categories, category],
    });

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadService.uploadFile(file);
      edit({ image: url });
      page.fail("");
    } catch (err) {
      page.fail(err.message);
    }
    e.target.value = "";
  };

  // the package editor reports user edits, and its own tidy-ups ({ auto: true }) which are not edits
  const changePackage = (next, meta) => {
    if (!meta?.auto) page.markDirty();
    setForm((current) => ({ ...current, recommendedPackage: next.recommendedPackage }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    page.fail("");
    const rating = Number(form.rating);
    if (!form.image.trim()) return page.fail("Please add an image (upload one or paste a link).");
    if (!(rating >= 0 && rating <= 5)) return page.fail("Rating must be a number between 0 and 5.");
    if (form.gallery.some((item) => !item.image.trim())) return page.fail("Add an image URL or remove each empty gallery row.");

    const name = form.name.trim();
    const description = form.description.trim();
    // the hero keeps following the name / description until the admin writes something different
    const follow = (value, oldSource, newSource) => {
      const text = value.trim();
      return !text || text === oldSource ? newSource : text;
    };
    // the duration follows the package length unless the admin typed their own
    const durationTyped = form.duration.trim() !== String(startForm.duration || "").trim();
    const hasPackageDays = form.enabled && packageDays !== undefined && packageDays !== null && packageDays !== "";
    const fields = {
      name,
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      state: form.state.trim(),
      price: form.price.trim(),
      rating: rating.toFixed(1),
      description,
      detailedDescription: form.detailedDescription.trim(),
      image: form.image.trim(),
      category: categories.find((item) => item.id === form.categories[0])?.name || "",
      categories: form.categories,
      duration: hasPackageDays && !durationTyped
        ? `${packageDays} Days / ${Math.max(0, Number(packageDays) - 1)} Nights`
        : form.duration.trim() || "Flexible",
      gallery: form.gallery,
      published: form.published,
      tag: form.tag.trim(),
      highlights: form.highlights.split(",").map((h) => h.trim()).filter(Boolean),
      heroTitle: follow(form.heroTitle, startForm.name, name),
      heroTagline: follow(form.heroTagline, startForm.description, description),
      aboutTitle: form.aboutTitle,
      aboutDescription: form.aboutDescription,
      bestTime: form.bestTime.trim() || "Any time",
      reviews: form.reviews,
      experiences: form.experiences.split("\n").map((item) => item.trim()).filter(Boolean),
      itineraryTitle: form.itineraryTitle,
      itinerary: parseRows(form.itinerary, (title, text) => ({ title, description: text })),
      additionalInfoTitle: form.additionalInfoTitle,
      additionalInfo: parseRows(form.additionalInfo, (label, value) => label || value ? { label, value } : null),
      sections: form.sections,
    };
    const recommended = form.recommendedPackage;
    onSubmit({
      fields,
      planner: {
        enabled: form.enabled,
        minDays: dayLimit(form.minDays),
        maxDays: dayLimit(form.maxDays),
        ...(recommended ? {
          recommendedPackage: {
            days: recommended.days,
            hotelId: recommended.hotelId,
            transportOption: recommended.transportOption,
            interests: recommended.interests,
            ...(Array.isArray(recommended.activities) ? { activities: recommended.activities } : {}),
            timeOfDay: recommended.timeOfDay,
          },
        } : {}),
      },
    });
  };

  return (
    <form className="destination-form-card" onSubmit={handleSubmit}>
      <div className="destination-form-grid">
        <details className="admin-edit-section" open>
          <summary><span><strong>Destination profile</strong><small>Home page · Explore · destination overview</small></span></summary>
          <div className="admin-edit-section-grid">
        <div className="destination-field">
          <label>Destination Name</label>
          <input type="text" name="name" placeholder="e.g. Goa" value={form.name} onChange={handleChange} required />
        </div>

        <div className="destination-field">
          <label>Detail page URL slug</label>
          <input type="text" name="slug" placeholder="Generated from destination name" value={form.slug} onChange={handleChange} />
          <small>{initial?.slug ? "Keep this value to preserve existing links." : "A unique URL slug is generated when left blank."}</small>
        </div>

        <div className="destination-field">
          <label>State / Country</label>
          <input type="text" name="state" placeholder="e.g. Goa, India" value={form.state} onChange={handleChange} required />
        </div>

        <div className="destination-field">
          <label>Rating (0 - 5)</label>
          <input type="number" name="rating" step="0.1" min="0" max="5" placeholder="4.8" value={form.rating} onChange={handleChange} required />
        </div>

        <div className="destination-field destination-field-wide">
          <label>Explore categories</label>
          {categories.length > 0 && (
            <div className="destination-checkbox-grid" role="group" aria-label="Explore categories">
              {categories.map((category) => (
                <label className="destination-checkbox-option" key={category.id}>
                  <input type="checkbox" checked={form.categories.includes(category.id)} onChange={() => toggleCategory(category.id)} />
                  <span>{category.name}</span>
                </label>
              ))}
            </div>
          )}
          {!categories.length && <small>Add categories in Admin → Content → Explore Page first.</small>}
        </div>

        <div className="destination-field">
          <label>Tag (small badge)</label>
          <input type="text" name="tag" placeholder="e.g. Most Loved" value={form.tag} onChange={handleChange} />
        </div>

        <div className="destination-field">
          <label>Highlights (separate with commas)</label>
          <input type="text" name="highlights" placeholder="Beaches, Sunsets, Nightlife" value={form.highlights} onChange={handleChange} />
        </div>

        <div className="destination-field destination-checkbox-field">
          <label>Published on public pages</label>
          <label className="destination-checkbox-option">
            <input type="checkbox" name="published" checked={form.published} onChange={(e) => edit({ published: e.target.checked })} />
            <span>Visible</span>
          </label>
        </div>

        <div className="destination-field">
          <label>Image link</label>
          <input type="text" name="image" placeholder="Paste an image link" value={form.image.startsWith("data:") ? "" : form.image} onChange={handleChange} />
          <input type="file" accept="image/*" onChange={handleFile} style={{ marginTop: 8 }} />
          {form.image && (
            <img src={form.image} alt="Preview" style={{ marginTop: 8, width: 140, height: 90, objectFit: "cover", borderRadius: 8 }} />
          )}
        </div>

        <div className="destination-field" style={{ gridColumn: "1 / -1" }}>
          <label>Description</label>
          <textarea name="description" rows={3} placeholder="A short description" value={form.description} onChange={handleChange} required style={{ width: "100%", font: "inherit", padding: 10, borderRadius: 8, border: "1px solid #ddd" }} />
        </div>

        <div className="destination-field" style={{ gridColumn: "1 / -1" }}>
          <label>Detailed description</label>
          <textarea name="detailedDescription" rows={4} value={form.detailedDescription} onChange={handleChange} style={{ width: "100%", font: "inherit", padding: 10, borderRadius: 8, border: "1px solid #ddd" }} />
        </div>

          </div>
        </details>

        <details className="admin-edit-section">
          <summary><span><strong>Destination detail page</strong><small>Hero · about · itinerary · section visibility</small></span></summary>
          <div className="admin-edit-section-grid">
            {[
              ["heroTitle", "Hero title"],
              ["heroTagline", "Hero tagline"],
              ["aboutTitle", "About section heading"],
              ["bestTime", "Best time to visit"],
              ["duration", "Duration"],
              ["price", "Starting price"],
              ["reviews", "Traveller review count"],
              ["itineraryTitle", "Itinerary heading"],
              ["additionalInfoTitle", "Additional information heading"],
            ].map(([name, label]) => (
              <div className="destination-field" key={name}>
                <label htmlFor={name}>{label}</label>
                <input id={name} name={name} value={form[name] || ""} onChange={handleChange} />
                {name === "duration" && <small>Follows the recommended package length unless you type your own.</small>}
                {name === "price" && <small>Used only when the recommended package has no price. Otherwise it is calculated automatically.</small>}
              </div>
            ))}

            {[
              ["aboutDescription", "About destination text", 4],
              ["experiences", "Experiences (one per line)", 5],
              ["itinerary", "Itinerary (one per line: day/title | description)", 5],
              ["additionalInfo", "Additional information (one per line: label | value)", 5],
            ].map(([name, label, rows]) => (
              <div className="destination-field destination-field-wide" key={name}>
                <label htmlFor={name}>{label}</label>
                <textarea id={name} name={name} rows={rows} value={form[name] || ""} onChange={handleChange} />
              </div>
            ))}

            <div className="destination-field destination-field-wide">
              <label>Detail page sections</label>
              <div className="destination-checkbox-grid destination-section-checkboxes" role="group" aria-label="Detail page sections">
                {Object.entries(sectionLabels).map(([key, label]) => (
                  <label className="destination-checkbox-option" key={key}>
                    <input type="checkbox" checked={form.sections?.[key] !== false} onChange={(event) => edit({
                      sections: { ...form.sections, [key]: event.target.checked },
                    })} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </details>

        <details className="admin-edit-section">
          <summary><span><strong>Gallery</strong><small>Public place cards and photos</small></span></summary>
          <div className="admin-edit-section-body">
        <div className="destination-field destination-field-wide">
          <label>Destination gallery</label>
          <GalleryEditor value={form.gallery} imagesReadOnly={Boolean(livePlanner?.goaInventoryVersion)} onChange={(gallery) => edit({ gallery })} />
        </div>
          </div>
        </details>

        <details className="admin-edit-section">
          <summary><span><strong>Trip planning &amp; recommended package</strong><small>Planner switch · day limits · starting-price package</small></span></summary>
          <div className="admin-edit-section-body">
            <section className="planner-fields">
              <div className="planner-fields-heading">
                <div>
                  <h3>Trip planning</h3>
                  <p>Stays, transport, interests and places are managed on their own pages.</p>
                </div>
                <label className="destination-checkbox-option">
                  <input type="checkbox" checked={form.enabled === true} onChange={(event) => edit({ enabled: event.target.checked })} />
                  <span>Allow trip planning for this destination</span>
                </label>
              </div>

              <div className="planner-fields-group">
                <div className="planner-fields-row">
                  <label>Minimum days<input type="number" min="1" step="1" value={form.minDays} onChange={(event) => edit({ minDays: event.target.value })} /></label>
                  <label>Maximum days<input type="number" min="1" step="1" value={form.maxDays} onChange={(event) => edit({ maxDays: event.target.value })} /></label>
                </div>
              </div>

              {editing ? (
                <>
                  {packageWarnings.length > 0 && (
                    <div className="destination-package-warning" role="alert">
                      <strong>The recommended package needs attention</strong>
                      <ul>{packageWarnings.map((text) => <li key={text}>{text}</li>)}</ul>
                      <p>Choose replacements in the recommended package below, then save.</p>
                    </div>
                  )}
                  <RecommendedPackageEditor value={planner} rules={rules} onChange={changePackage} />
                </>
              ) : (
                <p className="planner-fields-hint">Save the destination first, then add its stays, transport and places. You can build the recommended package afterwards.</p>
              )}
            </section>
          </div>
        </details>
      </div>

      <SaveBar page={page} submitLabel={submitLabel} onClose={onCancel} />
    </form>
  );
}
