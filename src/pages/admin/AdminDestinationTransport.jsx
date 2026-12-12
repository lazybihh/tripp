// AdminDestinationTransport: Destination > Transport. Transport modes, prices and ticket classes for one destination.
// Saves only planner.transport onto the latest saved record, so Stays and Places edits are never overwritten.
import { useMemo, useState } from "react";
import "./AdminDestinationTransport.css";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useDestinations } from "../../services/destinationService";
import { usePlannerRules } from "../../hooks/useAsync";
import { DEFAULT_PLANNER, PlannerStatusNote, TransportEditor } from "../../components/PlannerFields";
import { SaveBar } from "../../components/DestinationFormFields";
import { DESTINATIONS_PATH, DestinationAdminShell, DestinationNotFound, saveDestinationPart, useSavePage } from "./AdminDestinationForm";

export default function AdminDestinationTransport() {
  const { id } = useParams();
  const { getById } = useDestinations();
  const destination = getById(id);
  if (!destination) return <DestinationNotFound />;
  return <AdminDestinationTransportEditor key={id} destination={destination} />;
}

function AdminDestinationTransportEditor({ destination }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCityFilter = searchParams.get("city") || "all";
  const { rules } = usePlannerRules();
  const page = useSavePage();
  const [transport, setTransport] = useState(() => destination.planner?.transport || []);

  // the rest of the planner is the latest saved data, so the estimate matches what the other pages saved
  const planner = useMemo(() => ({ ...DEFAULT_PLANNER, ...(destination.planner || {}), transport }), [destination.planner, transport]);

  const change = (next) => {
    page.markDirty();
    setTransport(next.transport || []);
  };

  const save = (event) => {
    event.preventDefault();
    page.run(() => saveDestinationPart(destination.id, { planner: { transport } }, rules));
  };

  return (
    <DestinationAdminShell destination={destination} active="transport" subtitle="Transport modes, prices and ticket classes." dirty={page.dirty}>
      <form className="destination-form-card destination-transport-editor" onSubmit={save}>
        <section className="destination-editor-section">
          <div className="destination-section-head">
            <h2>Transport routes</h2>
            <p>
              One route per pickup city and mode. Expand a route to edit its pickup city, mode, pickup type,
              outbound and return prices, ticket classes and availability.
            </p>
          </div>
          <div className="destination-transport-body">
            <TransportEditor value={planner} onChange={change} rules={rules} initialCityFilter={initialCityFilter} />
            <PlannerStatusNote value={planner} rules={rules} />
          </div>
        </section>

        <SaveBar page={page} submitLabel="Save Transport" onClose={() => navigate(DESTINATIONS_PATH)} />
      </form>
    </DestinationAdminShell>
  );
}
