import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiMapPin, FiPlus } from "react-icons/fi";
import { recommendations } from "../../../shared/planner/recommendations";
import { useDestinations } from "../../services/destinationService";
import { reviewRecommendation } from "../../services/recommendationService";
import { usePlannerRules } from "../../hooks/useAsync";
import { DEFAULT_PLANNER, RecommendedPackageEditor } from "../../components/PlannerFields";
import { SaveBar } from "../../components/DestinationFormFields";
import { DESTINATIONS_PATH, DestinationAdminShell, DestinationNotFound, saveDestinationPart, useSavePage } from "./AdminDestinationForm";
import "./AdminRecommendation.css";

export default function AdminRecommendation() {
  const { id } = useParams();
  const destination = useDestinations().getById(id);
  return destination ? <Editor key={id} destination={destination} /> : <DestinationNotFound />;
}

function Editor({ destination }) {
  const navigate = useNavigate();
  const { rules } = usePlannerRules();
  const page = useSavePage();
  const planner = destination.planner || DEFAULT_PLANNER;
  const [items, setItems] = useState(() => recommendations(planner));
  const [index, select] = useState(0);
  const current = items[index];
  const reviews = items.map(item => reviewRecommendation({ ...destination, published: true, planner: { ...planner, enabled: true } }, item, rules));

  function change(next, selected = index) {
    page.markDirty();
    page.fail("");
    setItems(next);
    select(selected);
  }

  function save(event) {
    event.preventDefault();
    const invalid = reviews.findIndex(review => review.issue);
    if (invalid >= 0) {
      select(invalid);
      return page.fail(reviews[invalid].issue);
    }
    page.run(() => saveDestinationPart(destination.id, { planner: { recommendedPackages: items } }, rules));
  }

  return <DestinationAdminShell destination={destination} active="recommendation" dirty={page.dirty}
    subtitle="Build round trips for travelers to preview before filling out the form.">
    <form className="destination-form-card rec-admin" onSubmit={save}>
      <fieldset disabled={page.busy} className="rec-workspace">
        <aside>
          <h2>Recommendations ({reviews.filter(r => !r.issue).length} of {items.length} available)</h2>
          <p>The first trip sets the destination’s starting price.</p>
          <div className="rec-departures">
            {reviews.map(({ city, hotel, issue }, i) => (
              <button type="button" key={i} aria-pressed={index === i} onClick={() => select(i)}>
                <FiMapPin /><span><strong>{city?.name || "New trip"}</strong>
                <small>{items[i].days} days · {hotel?.name || "Choose a hotel"}</small>
                {issue && <small className="rec-warning">{issue}</small>}
                {alternateDate && <small>Next available departure · {alternateDate}</small>}</span>
              </button>
            ))}
          </div>
          <button type="button" className="rec-add" onClick={() => change([...items, { days: planner.minDays || 1, activities: [] }], items.length)}>
            <FiPlus /> Add recommendation
          </button>
        </aside>
        {current ? <section>
          <header>
            <h3>{reviews[index].city?.name || "Starting city"} → {destination.name}</h3>
            {index > 0 && <button type="button" onClick={() => change([current, ...items.filter((_, i) => i !== index)], 0)}>Make first</button>}
            <button type="button" className="rec-remove" onClick={() => {
              if (window.confirm("Remove this recommendation? Save to confirm your changes.")) {
                change(items.filter((_, i) => i !== index), Math.max(0, index - 1));
              }
            }}>Remove</button>
          </header>
          <RecommendedPackageEditor key={index} value={{ ...planner, recommendedPackage: current }} rules={rules}
            onChange={(next, meta) => {
              const updated = items.map((item, i) => i === index ? next.recommendedPackage : item);
              if (meta?.auto) setItems(updated);
              else change(updated);
            }} />
        </section> : <section><h3>Plan a first departure</h3>
          <p>Add a recommendation to connect a starting city with transport, a stay and activities. Without recommendations, travelers go straight to the form.</p>
        </section>}
      </fieldset>
      <SaveBar page={page} submitLabel="Save recommendations" onClose={() => navigate(DESTINATIONS_PATH)} />
    </form>
  </DestinationAdminShell>;
}
