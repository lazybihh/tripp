// AdminTransportCoverage: Cross-destination x pickup-city coverage matrix.
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDestinations } from "../../services/destinationService";
import { usePlannerRules } from "../../hooks/useAsync";
import { DEFAULT_PLANNER_RULES } from "../../services/plannerService.js";
import "./AdminTransportCoverage.css";

const STATUS_ICON = { active: "●", draft: "◐", missing: "✕" };

export default function AdminTransportCoverage() {
  const navigate = useNavigate();
  const { destinations } = useDestinations();
  const { rules } = usePlannerRules();
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("All");
  const [onlyMissing, setOnlyMissing] = useState(false);

  const pickupCities = useMemo(
    () => (Array.isArray(rules?.pickupCities) ? rules.pickupCities : DEFAULT_PLANNER_RULES.pickupCities),
    [rules?.pickupCities]
  );

  const states = useMemo(
    () => [...new Set((destinations || []).map((d) => d.state).filter(Boolean))].sort(),
    [destinations]
  );

  const cellStatus = (dest, cityId) => {
    const items = (dest?.planner?.transport || []).filter((t) => t && t.pickupId === cityId);
    const activeCount = items.filter((t) => t.active !== false).length;
    if (activeCount > 0) return { kind: "active", label: `Active (${activeCount})` };
    if (items.length > 0) return { kind: "draft", label: "Draft" };
    return { kind: "missing", label: "Missing" };
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (destinations || []).filter((dest) => {
      if (q && !`${dest.name || ""} ${dest.state || ""}`.toLowerCase().includes(q)) return false;
      if (stateFilter !== "All" && dest.state !== stateFilter) return false;
      if (onlyMissing) {
        const hasMissing = pickupCities.some((city) => cellStatus(dest, city.id).kind === "missing");
        if (!hasMissing) return false;
      }
      return true;
    });
  }, [destinations, search, stateFilter, onlyMissing, pickupCities]);

  // missing cells across the rows currently shown, so the count matches the matrix below
  const missingCount = useMemo(
    () =>
      filtered.reduce(
        (total, dest) => total + pickupCities.filter((city) => cellStatus(dest, city.id).kind === "missing").length,
        0
      ),
    [filtered, pickupCities]
  );

  return (
    <div className="admin-coverage-page">
      <header className="admin-coverage-header">
        <div>
          <h1>Transport coverage</h1>
          <p>
            One row per destination, one column per pickup city. Click any cell to open that destination&apos;s
            Transport screen filtered to that pickup city, or the destination name for the whole screen.
          </p>
        </div>
        <div className="admin-coverage-summary">
          <span className="admin-coverage-count">Showing {filtered.length} of {(destinations || []).length}</span>
          <span className={`admin-coverage-count is-missing${missingCount === 0 ? " is-clear" : ""}`}>
            {missingCount} missing {missingCount === 1 ? "cell" : "cells"}
          </span>
        </div>
      </header>

      <div className="admin-coverage-filters">
        <input
          type="search"
          placeholder="Search destination or state..."
          aria-label="Search destination"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Filter by state" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
          <option value="All">All states</option>
          {states.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
        <label className="admin-coverage-check">
          <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
          <span>Only destinations with missing cities</span>
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="admin-coverage-empty">No destinations match these filters.</div>
      ) : (
        <div className="admin-coverage-table-wrap">
          <table className="admin-coverage-table">
            <thead>
              <tr>
                <th scope="col">Destination</th>
                {pickupCities.map((city) => (
                  <th scope="col" key={city.id}>{city.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((dest) => {
                const rowMissing = pickupCities.filter((city) => cellStatus(dest, city.id).kind === "missing").length;
                return (
                  <tr key={dest.id}>
                    <th scope="row">
                      <Link className="admin-coverage-row-link" to={`/admin-secret/destinations/${dest.id}/transport`}>
                        {dest.name}
                      </Link>
                      {dest.state && <small>{dest.state}</small>}
                      <span className={`admin-coverage-row-status${rowMissing === 0 ? " is-clear" : ""}`}>
                        {rowMissing === 0 ? "All cities covered" : `${rowMissing} missing`}
                      </span>
                    </th>
                    {pickupCities.map((city) => {
                      const status = cellStatus(dest, city.id);
                      return (
                        <td key={city.id}>
                          <button
                            type="button"
                            className={`cov-matrix-cell is-${status.kind}`}
                            aria-label={`${dest.name} · ${city.name}: ${status.label}`}
                            onClick={() => navigate(`/admin-secret/destinations/${dest.id}/transport?city=${encodeURIComponent(city.id)}`)}
                          >
                            <span className="cov-matrix-icon" aria-hidden="true">{STATUS_ICON[status.kind]}</span>
                            <span>{status.label}</span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
