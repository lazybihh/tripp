// AdminDestinations: the master destination list with search, status and planner filters.
// Every column reads a value that is already on the destination record.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AsyncState } from "../../components/SharedUi";
import "./AdminDestinations.css";
import destinationService from "../../services/destinationService";
import { useDestinations, destinationPath } from "../../services/destinationService";
import { getDestinationPriceText } from "../../services/plannerService.js";

const sections = [
  ["content", "Content"],
  ["stays", "Stays"],
  ["transport", "Transport"],
  ["places", "Places"],
  ["recommendation", "Recommendation"],
];

const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
];

const PLANNER_FILTERS = [
  { value: "all", label: "All planners" },
  { value: "enabled", label: "Planner enabled" },
  { value: "disabled", label: "Planner disabled" },
];

export default function AdminDestinations() {
  const navigate = useNavigate();
  // the sidebar sends us here with the page the admin wants (Stays, Transport...) when no destination is open
  const { state } = useLocation();
  const target = sections.find(([key]) => key === state?.section);

  const { destinations } = useDestinations();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [plannerFilter, setPlannerFilter] = useState("all");
  // the row whose delete confirmation is open (only one at a time)
  const [confirmId, setConfirmId] = useState("");
  const [busyId, setBusyId] = useState("");
  const [deleteError, setDeleteError] = useState("");

  // the same call this page always made: save the master list without the deleted record
  const removeDestination = async (destination) => {
    setBusyId(destination.id);
    setDeleteError("");
    try {
      await destinationService.saveDestinations(
        destinationService
          .getDestinations()
          .filter((item) => item.id !== destination.id)
      );
      setConfirmId("");
    } catch (err) {
      setDeleteError(err.message || "Could not delete this destination.");
    } finally {
      setBusyId("");
    }
  };

  const q = search.trim().toLowerCase();
  const filteredDestinations = destinations.filter((destination) => {
    const published = destination.published !== false;
    const plannerEnabled = destination.planner?.enabled === true;
    const matchesSearch =
      !q ||
      String(destination.name || "").toLowerCase().includes(q) ||
      String(destination.state || "").toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "all" || (statusFilter === "published" ? published : !published);
    const matchesPlanner =
      plannerFilter === "all" || (plannerFilter === "enabled" ? plannerEnabled : !plannerEnabled);
    return matchesSearch && matchesStatus && matchesPlanner;
  });

  const loadState = AsyncState({ loading: false, error: deleteError, className: "destinations-error" });

  const emptyMessage = destinations.length === 0
    ? "No destinations yet. Add your first destination to show it on Explore and Home."
    : "No destinations match these filters.";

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
          onClick={() => navigate("/admin-secret/destinations/new")}
        >
          ＋ Add Destination
        </button>

      </div>

      {target && (
        <p className="destinations-pick-hint" role="status">
          Choose a destination, then open its {target[1] === "Places" ? "Places & Activities" : target[1]} page.
        </p>
      )}

      {/* SEARCH + FILTERS (local only) */}
      <div className="destinations-toolbar">

        <label className="destinations-search">
          <span>Search</span>
          <input
            type="text"
            placeholder="Search by name or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <div className="destinations-filters">

          <label className="destinations-filter">
            <span>Status</span>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              {STATUS_FILTERS.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>

          <label className="destinations-filter">
            <span>Planner</span>
            <select value={plannerFilter} onChange={(e) => setPlannerFilter(e.target.value)}>
              {PLANNER_FILTERS.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>

        </div>

        <span className="destinations-count">
          {filteredDestinations.length} Destinations
        </span>

      </div>

      {/* TABLE */}
      <div className="destinations-table">

        <div className="destination-row destination-head">
          <span>Destination</span>
          <span>Location</span>
          <span>Status</span>
          <span>Planner</span>
          <span>Starting Price</span>
          <span>Actions</span>
        </div>

        {loadState || (filteredDestinations.length > 0 ? (
          filteredDestinations.map((destination) => {
            const published = destination.published !== false;
            const plannerEnabled = destination.planner?.enabled === true;
            const isConfirming = confirmId === destination.id;
            const used = isConfirming ? destinationService.getDestinationUsage(destination.id) : [];
            const manageSection = target?.[0] || "content";

            return (
              <div
                className={isConfirming ? "destination-row is-confirming" : "destination-row"}
                key={destination.id}
              >

                {/* DESTINATION: thumbnail + name */}
                <span className="destination-identity">
                  {destination.image ? (
                    <img
                      className="destination-thumb"
                      src={destination.image}
                      alt=""
                      loading="lazy"
                    />
                  ) : (
                    <span className="destination-thumb destination-thumb-empty" aria-hidden="true">
                      {(destination.name || "?").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <strong className="destination-name">{destination.name}</strong>
                </span>

                {/* LOCATION */}
                <span className="destination-cell" data-label="Location">
                  {destination.state || "—"}
                </span>

                {/* STATUS */}
                <span className="destination-cell" data-label="Status">
                  <span className={`destination-status ${published ? "is-published" : "is-draft"}`}>
                    {published ? "Published" : "Draft"}
                  </span>
                </span>

                {/* PLANNER */}
                <span className="destination-cell" data-label="Planner">
                  <span className={`destination-status ${plannerEnabled ? "is-enabled" : "is-disabled"}`}>
                    {plannerEnabled ? "Enabled" : "Disabled"}
                  </span>
                </span>

                {/* STARTING PRICE (calculated) */}
                <span className="destination-cell destination-price" data-label="Starting price">
                  {getDestinationPriceText(destination)}
                </span>

                {/* ACTIONS */}
                <span className="destination-actions">

                  <button
                    className={`destination-edit${target?.[0] === manageSection && target ? " is-target" : ""}`}
                    onClick={() => navigate(`/admin-secret/destinations/${destination.id}/${manageSection}`)}
                  >
                    Manage
                  </button>

                  <Link
                    className="destination-preview"
                    to={destinationPath(destination)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Preview
                  </Link>

                  <button
                    className="destination-delete"
                    onClick={() => {
                      setDeleteError("");
                      setConfirmId(isConfirming ? "" : destination.id);
                    }}
                  >
                    Delete
                  </button>

                </span>

                {/* DELETE CONFIRMATION (in page, names the destination) */}
                {isConfirming && (
                  <div
                    className="destination-delete-confirm"
                    role="alertdialog"
                    aria-label={`Delete ${destination.name || "this destination"}`}
                  >
                    <div className="destination-delete-copy">
                      <strong>Delete “{destination.name}”?</strong>
                      <p>It is currently used in:</p>
                      <ul>
                        {used.map((label) => (
                          <li key={label}>{label}</li>
                        ))}
                      </ul>
                      <p>It will disappear from all of these. This cannot be undone.</p>
                    </div>
                    <div className="destination-delete-actions">
                      <button
                        type="button"
                        className="destination-cancel-delete"
                        onClick={() => setConfirmId("")}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="destination-confirm-delete"
                        disabled={busyId === destination.id}
                        onClick={() => removeDestination(destination)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}

              </div>
            );
          })
        ) : (
          <div className="no-destinations">
            {emptyMessage}
          </div>
        ))}

      </div>

    </div>
  );
}
