// AdminDestinationStays: Destination > Stays. Hotels by star rating, photos and prices for one destination.
// Saves only planner.hotels onto the latest saved record, so Transport and Places edits are never overwritten.
import { useMemo, useState } from "react";
import "./AdminDestinationStays.css";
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
    <DestinationAdminShell destination={destination} active="stays" subtitle="Choose a property to edit its rooms, family bed rules, meals and photos." dirty={page.dirty}>
      <form className="destination-form-card destination-stays-editor" onSubmit={save}>
        <section className="destination-editor-section">
          <div className="destination-stays-body">
            <StaysEditor value={planner} onChange={change} rules={rules} />
            <PlannerStatusNote value={planner} rules={rules} />
          </div>
        </section>

        <SaveBar page={page} submitLabel="Save Stays" onClose={() => navigate(DESTINATIONS_PATH)} />
      </form>
    </DestinationAdminShell>
  );
}
