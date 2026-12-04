// AdminPlannerRules: presentation grouping over the existing trip planner rules form.
// Every control, field name, validation message and settingsService.save payload is unchanged.
import { useEffect, useMemo, useState } from "react";
import { mergePlannerRules } from "../../services/plannerService.js";
import { DEFAULT_SETTINGS, settingsService } from "../../services/adminService";
import { useDestinations } from "../../services/destinationService";
import { validatePlannerRules } from "../../services/plannerService.js";
import { arrivalDepartureExample, formatMinutes, slotDay1, slotStartMinutes } from "../../services/plannerService.js";
import ClockTimeInput from "../../components/ClockTimeInput";
import "./AdminPlannerRules.css";

const copyDefaults = () => mergePlannerRules();
const newId = () => `slot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function AdminPlannerRules() {
  const { destinations } = useDestinations();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [rules, setRules] = useState(copyDefaults);
  const [citySearch, setCitySearch] = useState("");
  const [newCityName, setNewCityName] = useState("");
  const [newCityState, setNewCityState] = useState("");
  const [cityError, setCityError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  // which reset button is waiting for an in-page confirmation ("" = none)
  const [resetConfirm, setResetConfirm] = useState("");

  useEffect(() => {
    let active = true;
    settingsService.get()
      .then((value) => {
        if (!active) return;
        setSettings(value);
        setRules(mergePlannerRules(value.plannerRules));
      })
      .catch((cause) => {
        if (active) setError(cause.message || "Could not load planner rules.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const updateRule = (name, value) => {
    setRules((current) => ({ ...current, [name]: value }));
    setSaved(false);
  };
  const updateTier = (index, patch) => {
    setRules((current) => ({
      ...current,
      budgetTiers: current.budgetTiers.map((tier, tierIndex) =>
        tierIndex === index ? { ...tier, ...patch } : tier),
    }));
    setSaved(false);
  };
  const moveTier = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= rules.budgetTiers.length) return;
    const tiers = [...rules.budgetTiers];
    [tiers[index], tiers[target]] = [tiers[target], tiers[index]];
    updateRule("budgetTiers", tiers);
  };
  const removeTier = (index) =>
    updateRule("budgetTiers", rules.budgetTiers.filter((_, tierIndex) => tierIndex !== index));
  const updateRow = (field, index, patch) =>
    updateRule(field, rules[field].map((row, rowIndex) =>
      rowIndex === index ? { ...row, ...patch } : row));
  const moveRow = (field, index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= rules[field].length) return;
    const rows = [...rules[field]];
    [rows[index], rows[target]] = [rows[target], rows[index]];
    updateRule(field, rows);
  };
  const resetAllRules = () => {
    setRules(copyDefaults());
    setSaved(false);
    setError("");
    setResetConfirm("");
  };
  const resetNewRules = () => {
    const defaults = copyDefaults();
    setRules((current) => ({
      ...current,
      timeSlots: defaults.timeSlots,
      travelTypes: defaults.travelTypes,
      maxKids: defaults.maxKids,
      kidAgeBands: defaults.kidAgeBands,
      plannerMessages: defaults.plannerMessages,
      mealPrices: defaults.mealPrices,
    }));
    setSaved(false);
    setError("");
    setResetConfirm("");
  };

  const cityUsageCounts = useMemo(() => {
    const counts = new Map();
    (destinations || []).forEach((dest) => {
      (dest?.planner?.transport || []).forEach((item) => {
        if (item?.pickupId) counts.set(item.pickupId, (counts.get(item.pickupId) || 0) + 1);
      });
    });
    return counts;
  }, [destinations]);

  const pickupCities = Array.isArray(rules.pickupCities) ? rules.pickupCities : [];
  const filteredPickupCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return pickupCities;
    return pickupCities.filter((c) => `${c.name} ${c.state || ""}`.toLowerCase().includes(q));
  }, [pickupCities, citySearch]);

  const addPickupCity = () => {
    const name = newCityName.trim();
    const state = newCityState.trim();
    if (!name) {
      setCityError("Enter a city name.");
      return;
    }
    if (pickupCities.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      setCityError(`"${name}" is already in the list.`);
      return;
    }
    const baseId = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `city-${Date.now()}`;
    let id = baseId;
    let suffix = 2;
    while (pickupCities.some((c) => c.id === id)) {
      id = `${baseId}-${suffix++}`;
    }
    updateRule("pickupCities", [...pickupCities, { id, name, state }]);
    setNewCityName("");
    setNewCityState("");
    setCityError("");
  };

  const removePickupCity = (city) => {
    const usedBy = cityUsageCounts.get(city.id) || 0;
    if (usedBy > 0) {
      setCityError(`Cannot delete "${city.name}" because it is used by ${usedBy} transport item${usedBy === 1 ? "" : "s"}.`);
      return;
    }
    updateRule("pickupCities", pickupCities.filter((c) => c.id !== city.id));
    setCityError("");
  };

  const save = async (event) => {
    event.preventDefault();
    const validation = validatePlannerRules(rules);
    if (validation) {
      setError(validation);
      setSaved(false);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const next = await settingsService.save({ ...settings, plannerRules: rules });
      setSettings(next);
      setRules(mergePlannerRules(next.plannerRules));
      setSaved(true);
    } catch (cause) {
      setError(cause.message || "Could not save planner rules.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="admin-planner-rules-page" role="status">Loading planner rules...</div>;

  return (
    <div className="admin-planner-rules-page">
      <header className="admin-planner-rules-header">
        <div>
          <h1>Trip planner rules</h1>
          <p>Set the budget ranges and limits used by the trip planner.</p>
        </div>

        <div className="planner-header-actions">
          {resetConfirm === "all" ? (
            <div className="planner-confirm" role="group" aria-label="Confirm reset">
              <span>Reset all trip planner rules, including budget tiers, to their defaults?</span>
              <button type="button" className="planner-confirm-yes" onClick={resetAllRules}>Reset</button>
              <button type="button" className="planner-confirm-cancel" onClick={() => setResetConfirm("")}>Cancel</button>
            </div>
          ) : (
            <button type="button" className="planner-reset-btn" onClick={() => setResetConfirm("all")}>
              Reset to defaults
            </button>
          )}
        </div>
      </header>

      <form onSubmit={save}>

        {/* BUDGET & PRICING */}
        <section className="planner-group">
          <div className="planner-group-head">
            <h2 className="planner-group-title">Budget &amp; pricing</h2>
            <p>Ranges and per-day costs used to price a trip.</p>
          </div>

          <section className="planner-rules-card">
            <div className="planner-rules-card-heading">
              <h3>Budget tiers</h3>
              <button type="button" onClick={() => updateRule("budgetTiers", [
                ...rules.budgetTiers,
                { label: "", min: 0, max: null },
              ])}>+ Add tier</button>
            </div>
            <p>Use a blank maximum for the final open-ended tier. Ranges must be sorted and non-overlapping.</p>
            <div className="planner-tier-list">
              {rules.budgetTiers.map((tier, index) => (
                <div className="planner-tier-row" key={`tier-${index}`}>
                  <label>Label<input value={tier.label || ""} onChange={(event) => updateTier(index, { label: event.target.value })} required /></label>
                  <label>Minimum (₹)<input type="number" min="0" step="1" value={tier.min ?? ""} onChange={(event) => updateTier(index, { min: event.target.value === "" ? "" : Number(event.target.value) })} required /></label>
                  <label>Maximum (₹)<input type="number" min="0" step="1" placeholder="No limit" value={tier.max ?? ""} onChange={(event) => updateTier(index, { max: event.target.value === "" ? null : Number(event.target.value) })} /></label>
                  <div className="planner-tier-actions">
                    <button type="button" aria-label="Move tier up" title="Move up" disabled={index === 0} onClick={() => moveTier(index, -1)}>↑</button>
                    <button type="button" aria-label="Move tier down" title="Move down" disabled={index === rules.budgetTiers.length - 1} onClick={() => moveTier(index, 1)}>↓</button>
                    <button type="button" className="planner-tier-delete" disabled={rules.budgetTiers.length <= 1} onClick={() => removeTier(index)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="planner-rules-card">
            <h3>Cost and travel limits</h3>
            <div className="planner-rules-grid">
              <label>Food per person per day (₹)<input type="number" min="0" step="1" value={rules.foodPerPersonPerDay} onChange={(event) => updateRule("foodPerPersonPerDay", Number(event.target.value))} required /></label>
              <label>Minimum days ahead<input type="number" min="0" max="730" step="1" value={rules.minDaysAhead} onChange={(event) => updateRule("minDaysAhead", Number(event.target.value))} required /></label>
              <label>Maximum days in advance<input type="number" min="1" max="730" step="1" value={rules.maxAdvanceDays} onChange={(event) => updateRule("maxAdvanceDays", Number(event.target.value))} required /></label>
              <label>Maximum travellers<input type="number" min="1" step="1" value={rules.maxTravellers} onChange={(event) => updateRule("maxTravellers", Number(event.target.value))} required /></label>
              <label>Pickup edit cutoff (days before trip)<input type="number" min="0" max="365" step="1" value={rules.pickupEditDaysBefore ?? 2} onChange={(event) => updateRule("pickupEditDaysBefore", Number(event.target.value))} required /></label>
            </div>
          </section>

          <section className="planner-rules-card">
            <h3>Meal prices</h3>
            <p>
              Default veg and non-veg price per person per day for each meal plan. A hotel can set its own price;
              leave the hotel field blank to use these, or enter 0 to make it free. Room only has no meal price.
            </p>
            <div className="planner-meal-grid">
              {Object.keys(rules.mealPrices || {}).map((plan) => {
                const prices = rules.mealPrices[plan] || {};
                const updatePrice = (field, value) => updateRule("mealPrices", {
                  ...rules.mealPrices,
                  [plan]: { ...prices, [field]: value === "" ? "" : Number(value) },
                });
                return (
                  <div className="planner-meal-row" key={plan}>
                    <strong>{plan}</strong>
                    <label>Veg (₹)<input type="number" min="0" step="1" value={prices.veg ?? ""} onChange={(event) => updatePrice("veg", event.target.value)} required /></label>
                    <label>Non-veg (₹)<input type="number" min="0" step="1" value={prices.nonVeg ?? ""} onChange={(event) => updatePrice("nonVeg", event.target.value)} required /></label>
                  </div>
                );
              })}
            </div>
          </section>
        </section>

        {/* TIME CONFIGURATION */}
        <section className="planner-group">
          <div className="planner-group-head">
            <h2 className="planner-group-title">Time configuration</h2>
            <p>When the day starts, and the time allowed around real travel tickets.</p>
          </div>

          <section className="planner-rules-card">
            <div className="planner-rules-card-heading">
              <h3>Preferred time of day</h3>
              <button type="button" onClick={() => updateRule("timeSlots", [
                ...rules.timeSlots,
                { id: newId(), label: "New time slot", startHour: 22, enabled: true, day1Mode: "activities", day1Start: "10:00 PM", arrivesAt: "10:00 PM" },
              ])}>+ Add time slot</button>
            </div>
            <p>Enabled slots are available to travellers. Arrival time and the Day 1 settings control the first day of the auto schedule.</p>
            {rules.timeSlots.map((slot, index) => (
              <div className="planner-tier-row planner-slot-row" key={slot.id}>
                <label>Label<input value={slot.label} onChange={(event) => updateRow("timeSlots", index, { label: event.target.value })} required /></label>
                <label>Start time<ClockTimeInput value={slotStartMinutes(slot)} onChange={(minutes) => updateRow("timeSlots", index, { startMinutes: minutes, startHour: Math.floor(minutes / 60) })} /></label>
                <label>Arrives at<ClockTimeInput value={slotDay1(slot).arrivesAt} onChange={(minutes) => updateRow("timeSlots", index, { arrivesAt: formatMinutes(minutes) })} /></label>
                <label>Day 1<select value={slotDay1(slot).mode} onChange={(event) => updateRow("timeSlots", index, { day1Mode: event.target.value })}><option value="activities">Activities</option><option value="checkInOnly">Check-in only</option></select></label>
                {slotDay1(slot).mode === "activities" && (
                  <label>Day 1 activities from<ClockTimeInput value={slotDay1(slot).start} onChange={(minutes) => updateRow("timeSlots", index, { day1Start: formatMinutes(minutes) })} /></label>
                )}
                <label className="destination-checkbox-option"><input type="checkbox" checked={slot.enabled} onChange={(event) => updateRow("timeSlots", index, { enabled: event.target.checked })} /><span>Enabled</span></label>
                <div className="planner-tier-actions">
                  <button type="button" aria-label="Move time slot up" disabled={index === 0} onClick={() => moveRow("timeSlots", index, -1)}>↑</button>
                  <button type="button" aria-label="Move time slot down" disabled={index === rules.timeSlots.length - 1} onClick={() => moveRow("timeSlots", index, 1)}>↓</button>
                  <button type="button" className="planner-tier-delete" disabled={rules.timeSlots.length <= 1} onClick={() => updateRule("timeSlots", rules.timeSlots.filter((_, rowIndex) => rowIndex !== index))}>Remove</button>
                </div>
              </div>
            ))}
          </section>

          <section className="planner-rules-card">
            <h3>Arrival and departure buffers</h3>
            <p>
              Minutes to allow around a real ticket, for each transport mode. They decide when the first activity can
              start on arrival day and when the last activity must end before departure. A destination can add extra
              transfer minutes in its own schedule settings.
            </p>
            {(Object.keys(rules.transportBuffers || {})).map((mode) => (
              <div className="planner-tier-row planner-buffer-row" key={mode}>
                <strong>{mode}</strong>
                {[["toHotel", "To the hotel"], ["toStation", "To the station"], ["safety", "Safety margin"]].map(([key, label]) => (
                  <label key={key}>{label}
                    <input
                      type="number"
                      min="0"
                      max="240"
                      step="5"
                      aria-label={`${mode} ${label.toLowerCase()} minutes`}
                      value={rules.transportBuffers?.[mode]?.[key] ?? 0}
                      onChange={(event) => updateRule("transportBuffers", {
                        ...rules.transportBuffers,
                        [mode]: { ...rules.transportBuffers[mode], [key]: Number(event.target.value) || 0 },
                      })}
                    />
                  </label>
                ))}
              </div>
            ))}
            <p className="planner-live-example" role="status">
              <strong>Live example (Flight):</strong> {arrivalDepartureExample(rules, null, { mode: "Flight" }).arrivalLine}{" "}
              {arrivalDepartureExample(rules, null, { mode: "Flight" }).departureLine}
            </p>
          </section>
        </section>

        {/* TRAVELLER RULES */}
        <section className="planner-group">
          <div className="planner-group-head">
            <h2 className="planner-group-title">Traveller rules</h2>
            <p>Who can travel, and how kids are counted and priced.</p>
          </div>

          <section className="planner-rules-card">
            <div className="planner-rules-card-heading">
              <h3>Adults, kids and travel types</h3>
              {resetConfirm === "options" ? (
                <div className="planner-confirm" role="group" aria-label="Confirm reset">
                  <span>Reset time slots, traveller rules, kid age bands, and messages to their defaults?</span>
                  <button type="button" className="planner-confirm-yes" onClick={resetNewRules}>Reset</button>
                  <button type="button" className="planner-confirm-cancel" onClick={() => setResetConfirm("")}>Cancel</button>
                </div>
              ) : (
                <button type="button" onClick={() => setResetConfirm("options")}>Reset these options</button>
              )}
            </div>
            <div className="planner-rules-grid">
              {rules.travelTypes.map((type, index) => (
                <div className="planner-tier-row" key={type.name}>
                  <strong>{type.name}</strong>
                  <label>Minimum adults<input type="number" min="1" step="1" value={type.minAdults} onChange={(event) => updateRow("travelTypes", index, { minAdults: event.target.value === "" ? "" : Number(event.target.value) })} required /></label>
                  <label>Maximum adults<input type="number" min="1" step="1" value={type.maxAdults} onChange={(event) => updateRow("travelTypes", index, { maxAdults: event.target.value === "" ? "" : Number(event.target.value) })} required /></label>
                  <label className="destination-checkbox-option"><input type="checkbox" checked={type.allowsKids} onChange={(event) => updateRow("travelTypes", index, { allowsKids: event.target.checked })} /><span>Allows kids</span></label>
                </div>
              ))}
              <label>Maximum kids per trip<input type="number" min="0" step="1" value={rules.maxKids} onChange={(event) => updateRule("maxKids", event.target.value === "" ? "" : Number(event.target.value))} required /></label>
            </div>
          </section>

          <section className="planner-rules-card">
            <div className="planner-rules-card-heading">
              <h3>Kid age bands and cost factors</h3>
              <button type="button" onClick={() => updateRule("kidAgeBands", [
                ...rules.kidAgeBands,
                { label: "New age band", minAge: 18, maxAge: 18, factor: 1 },
              ])}>+ Add age band</button>
            </div>
            <p>The factor multiplies adult per-person costs; adults have a factor of 1.</p>
            {rules.kidAgeBands.map((band, index) => (
              <div className="planner-tier-row" key={`${band.label}-${index}`}>
                <label>Label<input value={band.label} onChange={(event) => updateRow("kidAgeBands", index, { label: event.target.value })} required /></label>
                <label>Minimum age<input type="number" min="0" max="120" step="1" value={band.minAge} onChange={(event) => updateRow("kidAgeBands", index, { minAge: event.target.value === "" ? "" : Number(event.target.value) })} required /></label>
                <label>Maximum age<input type="number" min="0" max="120" step="1" value={band.maxAge} onChange={(event) => updateRow("kidAgeBands", index, { maxAge: event.target.value === "" ? "" : Number(event.target.value) })} required /></label>
                <label>Price factor<input type="number" min="0" max="2" step="0.05" value={band.factor} onChange={(event) => updateRow("kidAgeBands", index, { factor: event.target.value === "" ? "" : Number(event.target.value) })} required /></label>
                <button type="button" className="planner-tier-delete" disabled={rules.kidAgeBands.length <= 1} onClick={() => updateRule("kidAgeBands", rules.kidAgeBands.filter((_, rowIndex) => rowIndex !== index))}>Remove</button>
              </div>
            ))}
          </section>
        </section>

        {/* PICKUP CITIES */}
        <section className="planner-group">
          <div className="planner-group-head">
            <h2 className="planner-group-title">Pickup cities</h2>
            <p>Starting points travellers can pick for transport.</p>
          </div>

          <section className="planner-rules-card">
            <div className="planner-rules-card-heading">
              <h3>Pickup cities</h3>
              <input
                type="search"
                className="planner-city-search"
                placeholder="Search cities..."
                aria-label="Search pickup cities"
                value={citySearch}
                onChange={(event) => setCitySearch(event.target.value)}
              />
            </div>
            <p>Cities travellers can choose as their starting point. Cities used by transport routes cannot be deleted.</p>
            <div className="planner-city-table-wrap">
              <table className="planner-city-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>State</th>
                    <th>Usage</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredPickupCities.map((city) => {
                    const usedBy = cityUsageCounts.get(city.id) || 0;
                    return (
                      <tr key={city.id}>
                        <td>
                          <input
                            aria-label="City name"
                            value={city.name}
                            onChange={(e) => updateRule("pickupCities", pickupCities.map((c) => c.id === city.id ? { ...c, name: e.target.value } : c))}
                            required
                          />
                        </td>
                        <td>
                          <input
                            aria-label="City state"
                            value={city.state || ""}
                            onChange={(e) => updateRule("pickupCities", pickupCities.map((c) => c.id === city.id ? { ...c, state: e.target.value } : c))}
                          />
                        </td>
                        <td className="planner-city-usage">used by {usedBy} transport item{usedBy === 1 ? "" : "s"}</td>
                        <td>
                          <button
                            type="button"
                            className="planner-tier-delete"
                            disabled={usedBy > 0}
                            title={usedBy > 0 ? `Used by ${usedBy} transport item(s)` : "Delete city"}
                            onClick={() => removePickupCity(city)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="planner-city-add-row">
                    <td>
                      <input
                        placeholder="New city name"
                        aria-label="New city name"
                        value={newCityName}
                        onChange={(e) => setNewCityName(e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        placeholder="State (optional)"
                        aria-label="New city state"
                        value={newCityState}
                        onChange={(e) => setNewCityState(e.target.value)}
                      />
                    </td>
                    <td />
                    <td>
                      <button type="button" className="planner-city-add-btn" onClick={addPickupCity}>
                        Add city
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            {cityError && <p className="planner-rules-error" role="alert">{cityError}</p>}
          </section>
        </section>

        {/* MESSAGES & DEFAULTS */}
        <section className="planner-group">
          <div className="planner-group-head">
            <h2 className="planner-group-title">Messages &amp; defaults</h2>
            <p>Wording travellers see in the planner.</p>
          </div>

          <section className="planner-rules-card">
            <h3>Messages shown to travellers</h3>
            <div className="planner-rules-grid">
              <label>Kids and travel type<input value={rules.plannerMessages.kidsType} onChange={(event) => updateRule("plannerMessages", { ...rules.plannerMessages, kidsType: event.target.value })} required /></label>
              <label>Automatic travel-type change<input value={rules.plannerMessages.typeSwitch} onChange={(event) => updateRule("plannerMessages", { ...rules.plannerMessages, typeSwitch: event.target.value })} required /></label>
              <label>Trip over budget<input value={rules.plannerMessages.overBudget} onChange={(event) => updateRule("plannerMessages", { ...rules.plannerMessages, overBudget: event.target.value })} required /></label>
            </div>
          </section>
        </section>

        {/* SAVE BAR */}
        <div className="planner-save-bar">
          <div className="planner-save-status">
            {error && <span className="planner-rules-error" role="alert">{error}</span>}
            {!error && saving && <span className="planner-save-busy">Saving…</span>}
            {!error && !saving && saved && <span className="planner-save-ok" role="status">✓ Planner rules saved</span>}
            {!error && !saving && !saved && (
              <span className="planner-save-idle">Changes apply to the trip planner after you save.</span>
            )}
          </div>
          <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save planner rules"}</button>
        </div>
      </form>
    </div>
  );
}
