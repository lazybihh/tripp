// AdminTransportCoverage: Cross-destination x pickup-city coverage matrix.
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDestinations } from "../../services/destinationService";
import { usePlannerRules } from "../../hooks/useAsync";
import { DEFAULT_PLANNER_RULES } from "../../services/plannerService.js";
import "./AdminTransportCoverage.css";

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

  return (
    <div className="admin-coverage-page">
      <header className="admin-coverage-header">
        <div>
          <h1>Transport coverage</h1>
          <p>Click any cell to open that destination&apos;s Transport screen filtered to that pickup city.</p>
        </div>
        <div className="admin-coverage-count">Showing {filtered.length} of {(destinations || []).length}</div>
      </header>

      <div className="admin-coverage-filters">
        <input
          type="search"
          placeholder="Search destination..."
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
                <th>Destination</th>
                {pickupCities.map((city) => (
                  <th key={city.id}>{city.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((dest) => (
                <tr key={dest.id}>
                  <th>
                    <strong>{dest.name}</strong>
                    {dest.state && <small>{dest.state}</small>}
                  </th>
                  {pickupCities.map((city) => {
                    const status = cellStatus(dest, city.id);
                    return (
                      <td key={city.id}>
                        <button
                          type="button"
                          className={`cov-matrix-cell is-${status.kind}`}
                          onClick={() => navigate(`/admin-secret/destinations/${dest.id}/transport?city=${encodeURIComponent(city.id)}`)}
                        >
                          {status.label}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
