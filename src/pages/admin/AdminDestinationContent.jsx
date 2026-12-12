// AdminDestinationContent: Destination > Content. Profile, detail-page fields, gallery, recommended package
// and the trip-planning switch for one destination. Saves only these fields onto the latest saved record.
import "./AdminDestinationContent.css";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDestinations } from "../../services/destinationService";
import { usePlannerRules } from "../../hooks/useAsync";
import DestinationFormFields from "../../components/DestinationFormFields";
import { DESTINATIONS_PATH, DestinationAdminShell, DestinationNotFound, saveDestinationPart, useSavePage } from "./AdminDestinationForm";

export default function AdminDestinationContent() {
  const { id } = useParams();
  const { getById } = useDestinations();
  const destination = getById(id);
  if (!destination) return <DestinationNotFound />;
  return <AdminDestinationContentEditor key={id} destination={destination} />;
}

function AdminDestinationContentEditor({ destination }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { rules } = usePlannerRules();
  const page = useSavePage(state?.saved === true);

  const handleSubmit = (values) => page.run(() => saveDestinationPart(destination.id, values, rules));

  return (
    <DestinationAdminShell
      destination={destination}
      active="content"
      subtitle="Changes show on Destinations, Explore and Home automatically."
      dirty={page.dirty}
    >
      <DestinationFormFields
        initial={destination}
        page={page}
        submitLabel="Save Content"
        onSubmit={handleSubmit}
        onCancel={() => navigate(DESTINATIONS_PATH)}
      />
    </DestinationAdminShell>
  );
}
