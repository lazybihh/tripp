// AdminDestinationStays: Destination > Stays. Hotels by star rating, photos and prices for one destination.
// Saves only planner.hotels onto the latest saved record, so Transport and Places edits are never overwritten.
import { useMemo, useState } from "react";
import "./AdminDestinationStays.css";
import { useNavigate, useParams } from "react-router-dom";
import { useDestinations } from "../../services/destinationService";
import { usePlannerRules } from "../../hooks/useAsync";
import { DEFAULT_PLANNER, PlannerStatusNote, StaysEditor } from "../../components/PlannerFields";
import { SaveBar } from "../../components/DestinationFormFields";
import { formatMoney } from "../../services/format";
import { bedPlaces, describeBeds, freeBedAgeOf, roomBeds } from "../../../shared/planner/beds.js";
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

  // read-only overview of the room types that are edited inside each hotel's Rooms tab
  const rooms = useMemo(
    () => hotels.flatMap((hotel) => (Array.isArray(hotel.rooms) ? hotel.rooms : [])
      .map((room) => ({ hotel, room }))),
    [hotels]
  );

  return (
    <DestinationAdminShell destination={destination} active="stays" subtitle="Hotels by star rating, with photos and prices." dirty={page.dirty}>
      <form className="destination-form-card destination-stays-editor" onSubmit={save}>
        <section className="destination-editor-section">
          <div className="destination-section-head">
            <h2>Hotel types</h2>
            <p>
              Add hotels under 1 to 5 stars. Customers pick a star level in the trip form, then see these hotels
              with all their photos.
            </p>
          </div>
          <div className="destination-stays-body">
            <StaysEditor value={planner} onChange={change} rules={rules} />
            <PlannerStatusNote value={planner} rules={rules} />
          </div>
        </section>

        <section className="destination-editor-section">
          <div className="destination-section-head">
            <h2>Rooms</h2>
            <p>
              Each hotel keeps its own room types. Edit the guest limit, beds and price per night in a hotel's Rooms tab;
              every hotel needs at least one room type. The free bed age decides which kids share a bed.
            </p>
          </div>

          {rooms.length ? (
            <div className="destination-table-scroll">
              <table className="destination-rooms-table">
                <thead>
                  <tr>
                    <th>Hotel</th>
                    <th>Room type</th>
                    <th>Capacity</th>
                    <th>Beds</th>
                    <th>Price / night</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map(({ hotel, room }) => {
                    const beds = roomBeds(room);
                    return (
                    <tr key={`${hotel.id}-${room.id}`}>
                      <td>
                        <span className="destination-room-hotel">
                          {hotel.image ? (
                            <img src={hotel.image} alt="" loading="lazy" />
                          ) : (
                            <span className="destination-room-hotel-empty" aria-hidden="true">
                              {(hotel.name || "?").slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <strong>{hotel.name || "Unnamed hotel"}</strong>
                        </span>
                      </td>
                      <td>{room.label || "—"}</td>
                      <td>{room.capacity ? `${room.capacity} guests` : "—"}</td>
                      <td className="destination-room-beds">
                        <span>{describeBeds(beds)}</span>
                        <small>Sleeps {bedPlaces(beds)} · kids up to {freeBedAgeOf(hotel)} share free</small>
                      </td>
                      <td className="destination-room-price">{formatMoney(room.pricePerRoomPerNight ?? 0)}</td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="destination-section-help">No room types yet. Add a hotel above, then open its Rooms tab.</p>
          )}
        </section>

        <SaveBar page={page} submitLabel="Save Stays" onClose={() => navigate(DESTINATIONS_PATH)} />
      </form>
    </DestinationAdminShell>
  );
}
