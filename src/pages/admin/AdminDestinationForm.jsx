// AdminDestinationForm: "Add Destination" page, plus the pieces shared by the four destination pages
// (Content, Stays, Transport, Places & Activities): header with tabs, save state, and the save helper.
//
// SAVING RULE: the destination stays ONE record. Each page saves only the fields it owns, merged onto the
// LATEST saved record (saveDestinationPart), so saving Stays never overwrites Transport or Places edits.
import { useCallback, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import "./AdminDestinationForm.css";
import destinationService from "../../services/destinationService";
import { destinationPath } from "../../services/destinationService";
import { getDestinationPriceText, getPackageEstimate, validatePlannerData } from "../../services/plannerService.js";
import { usePlannerRules } from "../../hooks/useAsync";
import DestinationFormFields from "../../components/DestinationFormFields";
import { DEFAULT_PLANNER, getPackageWarnings } from "../../components/PlannerFields";
import { resolvePlaceActivityKeys } from "../../../shared/migratePlaces.js";

export const DESTINATIONS_PATH = "/admin-secret/destinations";

export const destinationTabs = [
  { key: "content", label: "Content" },
  { key: "stays", label: "Stays" },
  { key: "transport", label: "Transport" },
  { key: "places", label: "Places & Activities" },
];

/* ---------------------------------------------------------
   SAVE HELPERS
--------------------------------------------------------- */

// Loads the latest saved list first (server mode asks the server again), so edits made elsewhere are not lost.
async function loadLatest() {
  const failure = await destinationService.init();
  if (failure) throw new Error(`The latest saved version could not be loaded, so nothing was saved. ${failure}`);
  return destinationService.getDestinations();
}

const plannerHint = (message) => (message.startsWith("Add at least one")
  ? `${message} Add them on the Stays, Transport and Places & Activities pages.`
  : message);

// Read-modify-write for one page.
//   fields  - top-level destination fields the page owns (name, gallery, ...)
//   planner - ONLY the planner keys the page owns (hotels / transport / interests+places+schedule / ...)
// Returns the warnings to show after saving (for example a recommended package that needs attention).
export async function saveDestinationPart(id, { fields = {}, planner: plannerPart = {} }, rules) {
  const list = await loadLatest();
  const latest = list.find((item) => item.id === id);
  if (!latest) throw new Error("This destination no longer exists.");

  const base = latest.planner && typeof latest.planner === "object" ? latest.planner : DEFAULT_PLANNER;
  let planner = { ...base, ...plannerPart };
  const recommendedPackage = planner.recommendedPackage;
  if (Array.isArray(recommendedPackage?.activities)) {
    const activities = resolvePlaceActivityKeys({ planner }, recommendedPackage.activities);
    const places = Array.isArray(planner.places) ? planner.places : [];
    const interests = [...new Set(places
      .filter((place) => activities.includes(String(place.id || place.name || "")) ||
        (place.activities || []).some((activity) => activities.includes(`${place.id}:${activity.id}`)))
      .map((place) => place.interest)
      .filter(Boolean))];
    planner = {
      ...planner,
      recommendedPackage: { ...recommendedPackage, activities, interests },
    };
  }
  const plannerError = validatePlannerData(planner);
  if (plannerError) throw new Error(plannerHint(plannerError));

  const merged = { ...latest, ...fields, planner, slug: fields.slug || latest.slug };
  // the starting price follows the recommended package whenever it can be calculated
  const estimate = getPackageEstimate(merged, rules);
  const price = estimate.ok ? getDestinationPriceText(merged, rules) : (fields.price ?? latest.price);

  await destinationService.saveDestinations(list.map((item) => (item.id === id ? { ...merged, price } : item)));
  return getPackageWarnings(planner, rules);
}

// Creates the destination and returns its id (the page then continues on its Content page).
export async function createDestination(fields, plannerPart) {
  const list = await loadLatest();
  const planner = { ...DEFAULT_PLANNER, ...plannerPart };
  const plannerError = validatePlannerData(planner);
  if (plannerError) throw new Error(plannerHint(plannerError));
  const id = destinationService.makeDestinationId();
  const slug = fields.slug || destinationService.makeDestinationSlug(fields.name);
  await destinationService.saveDestinations([...list, { id, ...fields, slug, planner }]);
  return id;
}

/* ---------------------------------------------------------
   SAVE STATE (shared by every page)
   dirty    - the page has edits that are not saved yet
   saved    - the last save worked and nothing was edited since
   warnings - non-blocking notes shown after saving
--------------------------------------------------------- */
export function useSavePage(initialSaved = false) {
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState([]);

  const markDirty = useCallback(() => {
    setDirty(true);
    setSaved(false);
  }, []);

  const fail = useCallback((message) => setError(message), []);

  // job() saves and may resolve to a list of warnings
  const run = async (job) => {
    setBusy(true);
    setError("");
    try {
      const notes = await job();
      setWarnings(Array.isArray(notes) ? notes : []);
      setDirty(false);
      setSaved(true);
    } catch (err) {
      setError(err.message || "Could not save.");
    }
    setBusy(false);
  };

  return { dirty, saved, busy, error, warnings, markDirty, fail, run };
}

/* ---------------------------------------------------------
   PAGE PARTS
--------------------------------------------------------- */
export function DestinationNotFound() {
  const navigate = useNavigate();
  return (
    <div className="destination-form-page">
      <div className="destination-form-card">This destination no longer exists.</div>
      <button className="destination-back-btn destination-back-standalone" type="button" onClick={() => navigate(DESTINATIONS_PATH)}>← Back</button>
    </div>
  );
}

// Header (name, published badge, Preview, Back) and tab links shared by the four destination pages.
export function DestinationAdminShell({ destination, active, subtitle, dirty = false, children }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // the highlighted tab follows the address bar, so a refresh or a pasted link shows the right page
  const routeSection = destinationTabs.find((tab) => pathname.endsWith(`/${destination.id}/${tab.key}`))?.key;
  const currentTab = routeSection || active;
  const published = destination.published !== false;
  const leave = (event) => {
    if (dirty && !window.confirm("You have unsaved changes on this page. Leave without saving?")) event.preventDefault();
  };

  return (
    <div className="destination-form-page">
      <div className="destination-form-header">
        <div className="destination-form-heading">
          <div className="destination-form-title">
            <h1>{destination.name}</h1>
            <span className={`destination-form-badge ${published ? "is-published" : "is-draft"}`}>
              {published ? "Published" : "Draft"}
            </span>
          </div>
          <p>{subtitle}</p>
        </div>
        <div className="destination-header-actions">
          <Link className="destination-back-btn" to={destinationPath(destination)} target="_blank" rel="noreferrer">Preview</Link>
          <button className="destination-back-btn" type="button" onClick={() => {
            if (dirty && !window.confirm("You have unsaved changes on this page. Leave without saving?")) return;
            navigate(DESTINATIONS_PATH);
          }}>← Back</button>
        </div>
      </div>

      <nav className="destination-tabs" aria-label="Destination sections">
        {destinationTabs.map((tab) => (
          <NavLink
            key={tab.key}
            to={`${DESTINATIONS_PATH}/${destination.id}/${tab.key}`}
            className={`destination-tab${currentTab === tab.key ? " active" : ""}`}
            aria-current={currentTab === tab.key ? "page" : undefined}
            onClick={leave}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      {children}
    </div>
  );
}

/* ---------------------------------------------------------
   ADD DESTINATION
--------------------------------------------------------- */
export default function AdminDestinationForm() {
  const navigate = useNavigate();
  const { rules } = usePlannerRules();
  const page = useSavePage();

  const handleSubmit = ({ fields, planner }) => page.run(async () => {
    const newId = await createDestination(fields, planner);
    // continue on the new destination's Content page, so a second save does not create a copy
    navigate(`${DESTINATIONS_PATH}/${newId}/content`, { replace: true, state: { saved: true } });
  });

  return (
    <div className="destination-form-page">
      <div className="destination-form-header">
        <div><h1>Add Destination</h1><p>Create a new travel destination. It will be available on Explore and Home automatically.</p></div>
        <button className="destination-back-btn" onClick={() => navigate(DESTINATIONS_PATH)}>← Back</button>
      </div>
      <DestinationFormFields page={page} submitLabel="Save Destination" onSubmit={handleSubmit} onCancel={() => navigate(DESTINATIONS_PATH)} />
    </div>
  );
}
