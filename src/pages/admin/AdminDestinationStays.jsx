// AdminDestinationStays: Destination > Stays. Hotels by star rating, photos and prices for one destination.
// Saves only planner.hotels onto the latest saved record, so Transport and Places edits are never overwritten.
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDestinations } from "../../services/destinationService";
import { usePlannerRules } from "../../hooks/useAsync";
import { DEFAULT_PLANNER, PlannerStatusNote, StaysEditor } from "../../components/PlannerFields";
import { SaveBar } from "../../components/DestinationFormFields";
import { DESTINATIONS_PATH, DestinationAdminShell, DestinationNotFound, saveDestinationPart, useSavePage } from "./AdminDestinationForm";

export default function AdminDestinationStays() {
  const { id } = useParams();
  const { getById } = useDestinations();
  const destination = getById(id);
  if (!destination) return <DestinationNotFound />;
  return <AdminDestinationStaysEditor key={id} destination={destination} />;
}

function AdminDestinationStaysEditor({ destination }) {
  const navigate = useNavigate();
  const { rules } = usePlannerRules();
  const page = useSavePage();
  const [hotels, setHotels] = useState(() => destination.planner?.hotels || []);

  // the rest of the planner is the latest saved data, so the estimate matches what the other pages saved
  const planner = useMemo(() => ({ ...DEFAULT_PLANNER, ...(destination.planner || {}), hotels }), [destination.planner, hotels]);

  const change = (next) => {
    page.markDirty();
    setHotels(next.hotels || []);
  };

  const save = (event) => {
    event.preventDefault();
    page.run(() => saveDestinationPart(destination.id, { planner: { hotels } }, rules));
  };

  return (
    <DestinationAdminShell destination={destination} active="stays" subtitle="Hotels by star rating, with photos and prices." dirty={page.dirty}>
      <form className="destination-form-card" onSubmit={save}>
        <div className="destination-form-grid">
          <details className="admin-edit-section" open>
            <summary><span><strong>Stays</strong><small>Hotels by star rating · photos · prices</small></span></summary>
            <div className="admin-edit-section-body">
              <div className="destination-field destination-field-wide">
                <section className="planner-fields">
                  <StaysEditor value={planner} onChange={change} rules={rules} />
                  <PlannerStatusNote value={planner} rules={rules} />
                </section>
              </div>
            </div>
          </details>
        </div>
        <SaveBar page={page} submitLabel="Save Stays" onClose={() => navigate(DESTINATIONS_PATH)} />
      </form>
    </DestinationAdminShell>
  );
}
