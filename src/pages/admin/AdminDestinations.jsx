// AdminDestinations: Application module for pages/admin/AdminDestinations.jsx.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./AdminDestinations.css";
import destinationService from "../../services/destinationService";
import { useDestinations, destinationPath } from "../../services/destinationService";
import { getDestinationPriceText } from "../../services/plannerService.js";

const sections = [
  ["content", "Content"],
  ["stays", "Stays"],
  ["transport", "Transport"],
  ["places", "Places"],
];

export default function AdminDestinations() {
  const navigate = useNavigate();
  // the sidebar sends us here with the page the admin wants (Stays, Transport...) when no destination is open
  const { state } = useLocation();
  const target = sections.find(([key]) => key === state?.section);

  const { destinations } = useDestinations();

  const [search, setSearch] = useState("");

  const deleteDestination = async (destination) => {
    const used = destinationService.getDestinationUsage(destination.id);
    const confirmDelete = window.confirm(
      `Delete "${destination.name}"?\n\nIt is currently used in:\n- ${used.join(
        "\n- "
      )}\n\nIt will disappear from all of these.`
    );

    if (confirmDelete) {
      try {
        await destinationService.saveDestinations(
          destinationService
            .getDestinations()
            .filter((item) => item.id !== destination.id)
        );
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const q = search.toLowerCase();
  const filteredDestinations = destinations.filter(
    (destination) =>
      destination.name.toLowerCase().includes(q) ||
      (destination.state || "").toLowerCase().includes(q) ||
      (destination.category || "").toLowerCase().includes(q)
  );

  return (
    <div className="admin-destinations-page">

      {/* HEADER */}
      <div className="admin-destinations-header">

        <div>
          <h1>Destinations</h1>
          <p>The master list. Explore and Home use whatever is added here.</p>
        </div>

        {/* ADD DESTINATION */}
        <button
          className="add-destination-btn"
          onClick={() =>
            navigate("/admin-secret/destinations/new")
          }
        >
          ＋ Add Destination
        </button>

      </div>

      {target && (
        <p className="destinations-pick-hint" role="status">
          Choose a destination, then open its {target[1] === "Places" ? "Places & Activities" : target[1]} page.
        </p>
      )}

      {/* SEARCH */}
      <div className="destinations-toolbar">

        <input
          type="text"
          placeholder="Search destination..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <span>
          {filteredDestinations.length} Destinations
        </span>

      </div>

      {/* TABLE */}
      <div className="destinations-table">

        <div className="destination-row destination-head">
          <span>Destination</span>
          <span>State</span>
          <span>Category</span>
          <span>Starting Price</span>
          <span>Rating</span>
          <span>Action</span>
        </div>

        {filteredDestinations.length > 0 ? (
          filteredDestinations.map((destination) => (

            <div
              className="destination-row"
              key={destination.id}
            >

              <strong>
                📍 {destination.name}
                <small className={destination.published === false ? "destination-draft" : "destination-published"}>
                  {destination.published === false ? "Draft" : "Published"}
                </small>
              </strong>

              <span>
                {destination.state}
              </span>

              <span>
                {destination.category}
              </span>

              <span>
                {getDestinationPriceText(destination)}
              </span>

              <b className="destination-active">
                ★ {destination.rating}
              </b>

              <div className="destination-actions">

                {sections.map(([key, label]) => (
                  <button
                    key={key}
                    className={`destination-edit${target?.[0] === key ? " is-target" : ""}`}
                    onClick={() => navigate(`/admin-secret/destinations/${destination.id}/${key}`)}
                  >
                    {label}
                  </button>
                ))}

                <Link
                  className="destination-preview"
                  to={destinationPath(destination)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Preview
                </Link>

                {/* DELETE */}
                <button
                  className="destination-delete"
                  onClick={() =>
                    deleteDestination(destination)
                  }
                >
                  Delete
                </button>

              </div>

            </div>

          ))
        ) : (
          <div className="no-destinations">
            No destinations found
          </div>
        )}

      </div>

    </div>
  );
}