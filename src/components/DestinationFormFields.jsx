// The Destination > Content form (also used by Add Destination).
// It holds the profile, the detail-page fields (hero, about, itinerary, gallery, section visibility),
// the Recommended Package and the "Allow trip planning" switch with its day limits.
// Stays, transport, interests, places and the schedule are edited on their own pages.
// The legacy price is computed from the recommended package.
import { useMemo, useState } from "react";
import destinationService from "../services/destinationService";
import uploadService from "../services/uploadService";
import { DEFAULT_DESTINATION_BANNER_URL, getDestinationBannerImage, useDestinations } from "../services/destinationService";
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
  bannerImage: "",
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
  bannerImage: d.bannerImage && d.bannerImage !== DEFAULT_DESTINATION_BANNER_URL
    ? d.bannerImage
    : getDestinationBannerImage(d),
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
                {item.place?.image && <img className="destination-image-preview" src={item.place.image} alt="" />}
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
      {error && <small className="destination-gallery-error" role="alert">{error}</small>}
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

  const handleBannerFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadService.uploadFile(file);
      edit({ bannerImage: url });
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
      bannerImage: form.bannerImage.trim(),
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
            ...(recommended.date ? { date: recommended.date } : {}),
            hotelId: recommended.hotelId,
            ...(recommended.pickupCityId ? { pickupCityId: recommended.pickupCityId } : {}),
            transportOption: recommended.transportOption,
            ...(recommended.returnTransportOption ? { returnTransportOption: recommended.returnTransportOption } : {}),
            interests: recommended.interests,
            ...(Array.isArray(recommended.activities) ? { activities: recommended.activities } : {}),
          },
        } : {}),
      },
    });
  };

  return (
    <form className="destination-form-card destination-content-editor" onSubmit={handleSubmit}>
      <section className="destination-editor-section">
        <div className="destination-section-head">
          <h2>Basic information</h2>
          <p>Shown on the Destinations list, Explore and the top of the destination page.</p>
        </div>
        <div className="destination-editor-grid">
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
            <label>Tag (small badge)</label>
            <input type="text" name="tag" placeholder="e.g. Most Loved" value={form.tag} onChange={handleChange} />
          </div>

          <div className="destination-field">
            <label>Rating (0 - 5)</label>
            <input type="number" name="rating" step="0.1" min="0" max="5" placeholder="4.8" value={form.rating} onChange={handleChange} required />
            <small>Shown as the star rating on cards. Use a number between 0 and 5.</small>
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
            <small>Choose at least one so the destination appears under that category on Explore.</small>
          </div>

          <div className="destination-field destination-field-wide">
            <label>Image link</label>
            <input type="text" name="image" placeholder="Paste an image link" value={form.image.startsWith("data:") ? "" : form.image} onChange={handleChange} />
            <input className="destination-file-input" type="file" accept="image/*" onChange={handleFile} />
            <small>Upload an image or paste a link. This is the card image on Explore and Home.</small>
            {form.image && (
              <img className="destination-image-preview" src={form.image} alt="Preview" />
            )}
          </div>

          <div className="destination-field destination-field-wide destination-banner-editor">
            <label htmlFor="destinationBannerImage">Destination banner image</label>
            <input id="destinationBannerImage" type="url" value={form.bannerImage.startsWith("data:") ? "" : form.bannerImage} placeholder="Paste a banner image URL" onChange={(event) => edit({ bannerImage: event.target.value })} />
            <label className="destination-banner-upload">
              <span>Upload a banner image</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleBannerFile} aria-label="Upload destination banner image" />
            </label>
            <small>This destination&apos;s banner is used on its detail, destination listing, trip form, options and review pages. The default is unique to each destination; change the URL or upload a photo here. The main destination card image is kept separate.</small>
            <img className="destination-banner-preview" src={form.bannerImage || getDestinationBannerImage(initial)} alt={`${form.name || "Destination"} banner preview`} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = DEFAULT_DESTINATION_BANNER_URL; }} />
          </div>
        </div>
      </section>

      <section className="destination-editor-section">
        <div className="destination-section-head">
          <h2>Location</h2>
          <p>Shown under the destination name on the list and on the destination page.</p>
        </div>
        <div className="destination-editor-grid">
          <div className="destination-field">
            <label>State / Country</label>
            <input type="text" name="state" placeholder="e.g. Goa, India" value={form.state} onChange={handleChange} required />
          </div>
        </div>
      </section>

      <section className="destination-editor-section">
        <div className="destination-section-head">
          <h2>Description</h2>
          <p>The short description is used on cards; the detailed text and about section appear on the destination page.</p>
        </div>
        <div className="destination-editor-grid">
          <div className="destination-field destination-field-wide">
            <label>Description</label>
            <textarea className="destination-textarea" name="description" rows={3} placeholder="A short description" value={form.description} onChange={handleChange} required />
          </div>

          <div className="destination-field destination-field-wide">
            <label>Detailed description</label>
            <textarea className="destination-textarea" name="detailedDescription" rows={4} value={form.detailedDescription} onChange={handleChange} />
          </div>

          <div className="destination-field">
            <label htmlFor="heroTitle">Hero title</label>
            <input id="heroTitle" name="heroTitle" value={form.heroTitle || ""} onChange={handleChange} />
          </div>

          <div className="destination-field">
            <label htmlFor="heroTagline">Hero tagline</label>
            <input id="heroTagline" name="heroTagline" value={form.heroTagline || ""} onChange={handleChange} />
          </div>

          <div className="destination-field">
            <label htmlFor="aboutTitle">About section heading</label>
            <input id="aboutTitle" name="aboutTitle" value={form.aboutTitle || ""} onChange={handleChange} />
          </div>

          <div className="destination-field destination-field-wide">
            <label htmlFor="aboutDescription">About destination text</label>
            <textarea id="aboutDescription" name="aboutDescription" rows={4} value={form.aboutDescription || ""} onChange={handleChange} />
          </div>
        </div>
      </section>

      <section className="destination-editor-section">
        <div className="destination-section-head">
          <h2>Gallery</h2>
          <p>Photos shown as public place cards. Each image can open its own place page.</p>
        </div>
        <div className="destination-field destination-field-wide">
          <label>Destination gallery</label>
          <GalleryEditor value={form.gallery} imagesReadOnly={Boolean(livePlanner?.goaInventoryVersion)} onChange={(gallery) => edit({ gallery })} />
        </div>
      </section>

      <section className="destination-editor-section">
        <div className="destination-section-head">
          <h2>Highlights</h2>
          <p>Short lists shown on the destination page. Separate highlights with commas; put one experience per line.</p>
        </div>
        <div className="destination-editor-grid">
          <div className="destination-field destination-field-wide">
            <label>Highlights (separate with commas)</label>
            <input type="text" name="highlights" placeholder="Beaches, Sunsets, Nightlife" value={form.highlights} onChange={handleChange} />
          </div>

          <div className="destination-field destination-field-wide">
            <label htmlFor="experiences">Experiences (one per line)</label>
            <textarea id="experiences" name="experiences" rows={5} value={form.experiences || ""} onChange={handleChange} />
          </div>
        </div>
      </section>

      <section className="destination-editor-section">
        <div className="destination-section-head">
          <h2>Recommended package</h2>
          <p>The trip the planner suggests first. Its price becomes the destination’s starting price.</p>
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
          <p className="destination-section-help">Save the destination first, then add its stays, transport and places. You can build the recommended package afterwards.</p>
        )}
      </section>

      <section className="destination-editor-section">
        <div className="destination-section-head">
          <h2>Planner availability</h2>
          <p>Turning trip planning off hides this destination from the trip planner. It stays visible on Explore and Home.</p>
        </div>
        <div className="destination-editor-grid">
          <div className="destination-field destination-field-wide">
            <label className="destination-checkbox-option">
              <input type="checkbox" checked={form.enabled === true} onChange={(event) => edit({ enabled: event.target.checked })} />
              <span>Allow trip planning for this destination</span>
            </label>
          </div>

          <div className="destination-field">
            <label>Minimum days<input type="number" min="1" step="1" value={form.minDays} onChange={(event) => edit({ minDays: event.target.value })} /></label>
          </div>

          <div className="destination-field">
            <label>Maximum days<input type="number" min="1" step="1" value={form.maxDays} onChange={(event) => edit({ maxDays: event.target.value })} /></label>
          </div>
        </div>
      </section>

      <section className="destination-editor-section">
        <div className="destination-section-head">
          <h2>Publishing</h2>
          <p>Drafts are kept here and are not linked from Explore or Home.</p>
        </div>
        <div className="destination-field destination-checkbox-field">
          <label>Published on public pages</label>
          <label className="destination-checkbox-option">
            <input type="checkbox" name="published" checked={form.published} onChange={(e) => edit({ published: e.target.checked })} />
            <span>Visible</span>
          </label>
        </div>
      </section>

      <section className="destination-editor-section">
        <div className="destination-section-head">
          <h2>Other details</h2>
          <p>Trip facts, the itinerary and additional information shown on the destination page.</p>
        </div>
        <div className="destination-editor-grid">
          <div className="destination-field">
            <label htmlFor="bestTime">Best time to visit</label>
            <input id="bestTime" name="bestTime" value={form.bestTime || ""} onChange={handleChange} />
          </div>

          <div className="destination-field">
            <label htmlFor="duration">Duration</label>
            <input id="duration" name="duration" value={form.duration || ""} onChange={handleChange} />
            <small>Follows the recommended package length unless you type your own.</small>
          </div>

          <div className="destination-field">
            <label htmlFor="price">Starting price</label>
            <input id="price" name="price" value={form.price || ""} onChange={handleChange} />
            <small>Used only when the recommended package has no price. Otherwise it is calculated automatically.</small>
          </div>

          <div className="destination-field">
            <label htmlFor="reviews">Traveller review count</label>
            <input id="reviews" name="reviews" value={form.reviews || ""} onChange={handleChange} />
          </div>

          <div className="destination-field">
            <label htmlFor="itineraryTitle">Itinerary heading</label>
            <input id="itineraryTitle" name="itineraryTitle" value={form.itineraryTitle || ""} onChange={handleChange} />
          </div>

          <div className="destination-field">
            <label htmlFor="additionalInfoTitle">Additional information heading</label>
            <input id="additionalInfoTitle" name="additionalInfoTitle" value={form.additionalInfoTitle || ""} onChange={handleChange} />
          </div>

          <div className="destination-field destination-field-wide">
            <label htmlFor="itinerary">Itinerary (one per line: day/title | description)</label>
            <textarea id="itinerary" name="itinerary" rows={5} value={form.itinerary || ""} onChange={handleChange} />
          </div>

          <div className="destination-field destination-field-wide">
            <label htmlFor="additionalInfo">Additional information (one per line: label | value)</label>
            <textarea id="additionalInfo" name="additionalInfo" rows={5} value={form.additionalInfo || ""} onChange={handleChange} />
          </div>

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
            <small>Unticked sections stay hidden on the destination page.</small>
          </div>
        </div>
      </section>

      <SaveBar page={page} submitLabel={submitLabel} onClose={onCancel} />
    </form>
  );
}
