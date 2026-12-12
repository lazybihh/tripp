// AdminDestinationPlaces: Destination > Places & Activities. The planner interests ("Things you love", the
// categories that group places), then places, activities and the auto schedule for one destination.
// Saves only planner.interests, planner.places and planner.schedule onto the latest saved record.
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDestinations } from "../../services/destinationService";
import { usePlannerRules } from "../../hooks/useAsync";
import ScheduleFields from "../../components/ScheduleFields";
import { DEFAULT_PLANNER, InterestsEditor } from "../../components/PlannerFields";
import { DESTINATIONS_PATH, DestinationAdminShell, DestinationNotFound, saveDestinationPart, useSavePage } from "./AdminDestinationForm";
import "./AdminDestinationPlaces.css";

export default function AdminDestinationPlaces() {
  const { id } = useParams();
  const { getById } = useDestinations();
  const destination = getById(id);
  if (!destination) return <DestinationNotFound />;
  return <AdminDestinationPlacesEditor key={id} destination={destination} />;
}

function AdminDestinationPlacesEditor({ destination }) {
  const navigate = useNavigate();
  const { rules } = usePlannerRules();
  const page = useSavePage();
  // only the keys this page owns; renaming an interest also renames its places, so they are saved together
  const [part, setPart] = useState(() => {
    const saved = destination.planner || {};
    return {
      interests: saved.interests || [],
      places: saved.places || [],
      ...(saved.schedule ? { schedule: saved.schedule } : {}),
    };
  });

  const planner = useMemo(() => ({ ...DEFAULT_PLANNER, ...(destination.planner || {}), ...part }), [destination.planner, part]);

  const changeInterests = (next) => {
    page.markDirty();
    setPart((current) => ({ ...current, interests: next.interests || [], places: next.places || [] }));
  };
  // ScheduleFields reports { places } or { schedule }
  const changeSchedule = (patch) => {
    page.markDirty();
    setPart((current) => ({ ...current, ...patch }));
  };

  const save = (event) => {
    event.preventDefault();
    page.run(() => saveDestinationPart(destination.id, { planner: part }, rules));
  };

  const handleClose = () => {
    if (page.dirty && !window.confirm("You have unsaved changes. Leave without saving?")) return;
    navigate(DESTINATIONS_PATH);
  };

  return (
    <DestinationAdminShell destination={destination} active="places" subtitle="Interests, places, activities and the auto schedule." dirty={page.dirty}>
      <form className="destination-form-card places-admin-page" onSubmit={save}>

        <section className="places-section places-interests-section">
          <div className="places-section-head">
            <h3>Interests (“Things you love”)</h3>
            <p>
              {(planner.interests || []).length} interests · {(planner.places || []).length} places. Interests group
              places, activities and the schedule. Renaming an interest moves its places with it.
            </p>
          </div>
          <InterestsEditor value={planner} onChange={changeInterests} />
        </section>

        <section className="planner-fields places-admin-shell">
          <ScheduleFields
            planner={planner}
            rules={rules}
            destinationName={destination.name}
            destinationSlug={destination.slug}
            onChange={changeSchedule}
          />
        </section>

        <div className="places-save-bar">
          <div className="places-save-bar-status">
            {page.error ? (
              <p className="places-save-state is-error" role="alert">{page.error}</p>
            ) : page.dirty ? (
              <p className="places-save-state is-dirty" role="status">
                <span className="places-status-dot" aria-hidden="true" />
                Unsaved changes
              </p>
            ) : (
              <p className="places-save-state is-saved" role="status">
                <span className="places-status-dot" aria-hidden="true" />
                All changes saved
              </p>
            )}
            {page.warnings.length > 0 && (
              <ul className="destination-save-warnings" role="status">
                {page.warnings.map((text) => <li key={text}>⚠ {text}</li>)}
              </ul>
            )}
          </div>
          <div className="places-save-bar-actions">
            <button type="button" className="places-btn places-btn-secondary" onClick={handleClose}>
              Close
            </button>
            <button type="submit" className="places-btn places-btn-primary" disabled={!page.dirty || page.busy}>
              {page.busy ? "Saving..." : "Save Places & Activities"}
            </button>
          </div>
        </div>
      </form>
    </DestinationAdminShell>
  );
}
