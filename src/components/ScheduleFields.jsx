// ScheduleFields: admin editor for Places & Activities, auto-schedule rules and live preview.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiAlertTriangle,
  FiChevronDown,
  FiChevronUp,
  FiEdit2,
  FiMapPin,
  FiPlus,
  FiSearch,
  FiTrash2,
} from "react-icons/fi";
import {
  DEFAULT_SCHEDULE,
  MEAL_KEYS,
  arrivalDepartureExample,
  formatMinutes,
  generateSamplePlaces,
  generateTripSchedule,
  leaveByMinutes,
  normalizeBestTime,
  parseMinutes,
  scheduleSettings,
  scheduleTimeError,
} from "../services/plannerService.js";
import ClockTimeInput from "./ClockTimeInput";
import { uploadService } from "../services/uploadService.js";

const newId = (prefix = "place") => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const num = (value) => (value === "" ? "" : Number(value));
const EMPTY_ITEMS = [];
const activityKey = (place) => String(place?.id || place?.name || "");

function activityKeysThatFit(planner, keys, days, rules, timeOfDay) {
  const places = Array.isArray(planner?.places) ? planner.places : [];
  const selected = places.filter((place) => keys.includes(activityKey(place)) ||
    (place.activities || []).some((activity) => keys.includes(`${activityKey(place)}:${activity.id}`)));
  const interests = [...new Set(selected.map((place) => place.interest).filter(Boolean))];
  const result = generateTripSchedule({
    planner: { ...planner, schedule: { ...scheduleSettings(planner), enabled: true } },
  }, days, interests, rules, timeOfDay, keys);
  const scheduled = new Set((result.days || []).flatMap((day) =>
    (day.schedule || []).map((item) => String(item.title || "").trim().toLowerCase())
  ));
  return selected.filter((place) => scheduled.has(String(place.name || "").trim().toLowerCase()))
    .flatMap((place) => keys.filter((key) => key === activityKey(place) || key.startsWith(`${activityKey(place)}:`)));
}

function seedPreviewActivities(planner, days, rules, timeOfDay, perDay) {
  const places = Array.isArray(planner?.places) ? planner.places : [];
  const interests = Array.isArray(planner?.interests) ? planner.interests : [];
  const groups = interests.map((interest) => places.filter((place) => place.interest === interest.name)
    .flatMap((place) => (place.activities || []).length
      ? place.activities.map((activity) => `${activityKey(place)}:${activity.id}`) : [activityKey(place)]));
  const chosen = [];
  const rounds = Math.max(0, ...groups.map((group) => group.length));
  for (let round = 0; round < rounds && chosen.length < days * perDay; round += 1) {
    for (const group of groups) {
      const key = group[round];
      if (!key || chosen.length >= days * perDay) continue;
      const proposed = [...chosen, key];
      if (activityKeysThatFit(planner, proposed, days, rules, timeOfDay).length === proposed.length) chosen.push(key);
    }
  }
  return chosen;
}

function placeAttentionReasons(place, settings) {
  const reasons = [];
  const dayLength = (parseMinutes(settings.dayEnd) ?? 0) - (parseMinutes(settings.dayStart) ?? 0);
  if (!String(place?.image || "").trim()) reasons.push("Missing image");
  if (!(place?.activities || []).length) reasons.push("No activities");
  if (!(normalizeBestTime(place?.bestTimeOfDay) || normalizeBestTime(place?.bestTime))) {
    reasons.push("No best time of day");
  }
  const durationMins = (Number(place?.durationHours) || settings.defaultDurationHours) * 60;
  if (dayLength > 0 && durationMins > dayLength) reasons.push("Duration longer than the day");
  return reasons;
}

function warningsFor(planner, settings) {
  const warnings = [];
  const places = Array.isArray(planner.places) ? planner.places : [];
  (planner.interests || []).forEach((interest) => {
    const own = places.filter((place) => place.interest === interest.name);
    if (!own.length) warnings.push(`"${interest.name}" has no places, so clients who pick it get nothing for it.`);
    const dayLength = (parseMinutes(settings.dayEnd) ?? 0) - (parseMinutes(settings.dayStart) ?? 0);
    own.forEach((place) => {
      if ((Number(place.durationHours) || settings.defaultDurationHours) * 60 > dayLength) {
        warnings.push(`"${place.name || "Unnamed place"}" is longer than the day, so it is never scheduled.`);
      }
    });
  });
  const unknown = places.filter((place) => !(planner.interests || []).some((item) => item.name === place.interest));
  if (unknown.length) warnings.push(`${unknown.length} place(s) belong to an interest that no longer exists and are never used.`);
  return warnings;
}

export default function ScheduleFields({ planner, rules, destinationName = "", destinationSlug = "", onChange }) {
  const settings = scheduleSettings(planner);
  const places = Array.isArray(planner.places) ? planner.places : EMPTY_ITEMS;
  const interests = Array.isArray(planner.interests) ? planner.interests : EMPTY_ITEMS;
  const slots = useMemo(() => (rules.timeSlots || []).filter((slot) => slot.enabled), [rules.timeSlots]);

  // Toolbar & accordion UI state (collapsed by default)
  const [search, setSearch] = useState("");
  const [interestFilter, setInterestFilter] = useState("all");
  const [onlyAttention, setOnlyAttention] = useState(false);
  const [sortBy, setSortBy] = useState("name");
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [activeTabs, setActiveTabs] = useState({});
  const [editingActivity, setEditingActivity] = useState(null); // { placeId, activityId }
  const [entryFeeModes, setEntryFeeModes] = useState({});
  const [settingsSearch, setSettingsSearch] = useState("");

  // Preview state
  const previewInitialized = useRef(places.length > 0);
  const [previewDays, setPreviewDays] = useState(3);
  const [previewSlot, setPreviewSlot] = useState(() => slots[0]?.id || "");
  const [previewPickerOpen, setPreviewPickerOpen] = useState(false);
  const [previewActivityKeys, setPreviewActivityKeys] = useState(() => seedPreviewActivities(
    planner, Math.min(3, Math.max(1, Number(planner.maxDays) || 1)), rules,
    slots[0]?.id || "", Number(settings.activitiesPerDay) || 3
  ));
  const [previewActivitySearch, setPreviewActivitySearch] = useState("");
  const [previewActivityFilter, setPreviewActivityFilter] = useState("All");

  useEffect(() => {
    if (previewInitialized.current || !places.length) return;
    setPreviewActivityKeys(seedPreviewActivities(
      planner, Math.min(3, Math.max(1, Number(planner.maxDays) || 1)), rules,
      slots[0]?.id || "", Number(settings.activitiesPerDay) || 3
    ));
    previewInitialized.current = true;
  }, [places.length, planner, rules, settings.activitiesPerDay, slots]);

  const setSchedule = (patch) => onChange({ schedule: { ...(planner.schedule || {}), ...patch } });
  const setNested = (key, patch) => setSchedule({ [key]: { ...(planner.schedule?.[key] || {}), ...patch } });
  const setMeal = (key, patch) => setNested("meals", { [key]: { ...(planner.schedule?.meals?.[key] || {}), ...patch } });
  const updatePlace = (id, patch) => onChange({ places: places.map((place) => place.id === id ? { ...place, ...patch } : place) });

  const addPlace = (defaultInterest = "") => {
    const id = newId("place");
    const chosenInterest = defaultInterest || (interestFilter !== "all" ? interestFilter : interests[0]?.name || "");
    const nextPlace = {
      id,
      name: "",
      interest: chosenInterest,
      location: "",
      description: "",
      image: "",
      durationHours: settings.defaultDurationHours,
      entryCostPerPerson: 0,
      activities: [],
    };
    onChange({ places: [nextPlace, ...places] });
    setExpandedIds(new Set([id]));
    setActiveTabs((prev) => ({ ...prev, [id]: "details" }));
  };

  const removePlace = (place) => {
    const actCount = (place.activities || []).length;
    const label = place.name?.trim() || "this place";
    const msg = `Delete ${label} and its ${actCount} ${actCount === 1 ? "activity" : "activities"}?`;
    if (!window.confirm(msg)) return;
    onChange({ places: places.filter((item) => item.id !== place.id) });
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.delete(place.id);
      return next;
    });
  };

  const updateActivity = (placeId, activityId, patch) => onChange({
    places: places.map((place) => place.id !== placeId ? place : {
      ...place,
      activities: (place.activities || []).map((activity) => activity.id === activityId ? { ...activity, ...patch } : activity),
    }),
  });

  const addActivity = (place) => {
    const activityId = newId("activity");
    onChange({
      places: places.map((item) => item.id !== place.id ? item : {
        ...item,
        activities: [...(item.activities || []), {
          id: activityId,
          name: "",
          interest: item.interest || interests[0]?.name || "",
          description: "",
          costPerPerson: 1000,
        }],
      }),
    });
    setEditingActivity({ placeId: place.id, activityId });
  };

  const removeActivity = (placeId, activityId) => {
    onChange({
      places: places.map((place) => place.id !== placeId ? place : {
        ...place,
        activities: (place.activities || []).filter((activity) => activity.id !== activityId),
      }),
    });
    if (editingActivity?.placeId === placeId && editingActivity?.activityId === activityId) {
      setEditingActivity(null);
    }
  };

  const totalActivities = useMemo(
    () => places.reduce((sum, place) => sum + (place.activities || []).length, 0),
    [places]
  );

  const attentionMap = useMemo(() => {
    const map = new Map();
    for (const place of places) {
      map.set(place.id, placeAttentionReasons(place, settings));
    }
    return map;
  }, [places, settings]);

  const attentionCount = useMemo(
    () => places.filter((place) => (attentionMap.get(place.id) || []).length > 0).length,
    [attentionMap, places]
  );

  const interestCounts = useMemo(() => {
    const counts = new Map();
    for (const interest of interests) counts.set(interest.name, 0);
    for (const place of places) {
      if (place.interest) counts.set(place.interest, (counts.get(place.interest) || 0) + 1);
    }
    return counts;
  }, [interests, places]);

  const filteredPlaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = places.filter((place) => {
      if (interestFilter !== "all" && place.interest !== interestFilter) return false;
      if (onlyAttention && !(attentionMap.get(place.id) || []).length) return false;
      if (q) {
        const placeMatch = `${place.name || ""} ${place.location || ""}`.toLowerCase().includes(q);
        const activityMatch = (place.activities || []).some((a) => (a.name || "").toLowerCase().includes(q));
        if (!placeMatch && !activityMatch) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === "interest") {
        const cmp = String(a.interest || "").localeCompare(String(b.interest || ""));
        if (cmp !== 0) return cmp;
      }
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }, [attentionMap, interestFilter, onlyAttention, places, search, sortBy]);

  const allFilteredExpanded = filteredPlaces.length > 0 && filteredPlaces.every((p) => expandedIds.has(p.id));
  const toggleExpandAll = () => {
    if (allFilteredExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(filteredPlaces.map((p) => p.id)));
    }
  };
  const togglePlace = (id) => {
    setExpandedIds((prev) => (prev.has(id) && prev.size === 1 ? new Set() : new Set([id])));
  };
  const setTab = (placeId, tab) => setActiveTabs((prev) => ({ ...prev, [placeId]: tab }));

  const maxDays = Math.max(1, Number(planner.maxDays) || 1);
  const actualPreviewDays = Math.min(previewDays, maxDays);
  const previewPlaces = useMemo(() => places.filter((place) => previewActivityKeys.includes(activityKey(place)) ||
    (place.activities || []).some((activity) => previewActivityKeys.includes(`${activityKey(place)}:${activity.id}`))),
  [places, previewActivityKeys]);
  const previewInterests = useMemo(() => [...new Set(previewPlaces.map((place) => place.interest).filter(Boolean))], [previewPlaces]);
  const previewDestination = useMemo(
    () => ({ planner: { ...planner, schedule: { ...settings, enabled: true } } }),
    [planner, settings]
  );
  const preview = useMemo(
    () => generateTripSchedule(previewDestination, actualPreviewDays, previewInterests, rules, previewSlot || slots[0]?.id, previewActivityKeys),
    [actualPreviewDays, previewActivityKeys, previewDestination, previewInterests, previewSlot, rules, slots]
  );
  const addablePreviewActivityKeys = useMemo(() => {
    if (!previewPickerOpen) return new Set();
    const allPreviewKeys = places.flatMap((place) => (place.activities || []).length
      ? place.activities.map((activity) => `${activityKey(place)}:${activity.id}`) : [activityKey(place)]);
    return new Set(allPreviewKeys.filter((key) => {
      if (previewActivityKeys.includes(key) || previewActivityKeys.includes(key.split(":")[0])) return false;
      const proposed = [...previewActivityKeys, key];
      return activityKeysThatFit(previewDestination.planner, proposed, actualPreviewDays, rules,
        previewSlot || slots[0]?.id).length === proposed.length;
    }));
  }, [actualPreviewDays, places, previewActivityKeys, previewDestination.planner, previewPickerOpen, previewSlot, rules, slots]);

  const visiblePreviewActivities = places.filter((place) => (place.activities || []).length
    ? place.activities.some((activity) => (previewActivityFilter === "All" || activity.interest === previewActivityFilter) &&
      `${place.name || ""} ${activity.name || ""} ${activity.description || ""}`.toLowerCase().includes(previewActivitySearch.trim().toLowerCase()))
    : (previewActivityFilter === "All" || place.interest === previewActivityFilter) &&
      `${place.name || ""} ${place.description || ""}`.toLowerCase().includes(previewActivitySearch.trim().toLowerCase()));

  const timeError = scheduleTimeError(planner.schedule || {});
  const timeMinutes = (value, fallback) => parseMinutes(value) ?? fallback;
  const timelineStart = 6 * 60;
  const timelineEnd = 24 * 60;
  const timelineBands = [
    { label: "Morning", start: timeMinutes(settings.dayStart, 10 * 60), end: 12 * 60, color: "morning" },
    { label: "Afternoon", start: 12 * 60, end: timeMinutes(settings.timing.eveningStartsAt, 17 * 60), color: "afternoon" },
    { label: "Evening", start: timeMinutes(settings.timing.eveningStartsAt, 17 * 60), end: timeMinutes(settings.timing.eveningEndsAt, 23 * 60), color: "evening" },
    { label: "Night", start: timeMinutes(settings.timing.nightStartsAt, 21 * 60), end: timeMinutes(settings.timing.eveningEndsAt, 23 * 60), color: "night" },
  ].map((band) => ({ ...band,
    left: `${Math.max(0, (band.start - timelineStart) / (timelineEnd - timelineStart) * 100)}%`,
    width: `${Math.max(0, Math.min(100, (Math.min(band.end, timelineEnd) - Math.max(band.start, timelineStart)) / (timelineEnd - timelineStart) * 100))}%`,
    range: `${formatMinutes(band.start)}–${formatMinutes(band.end)}`,
  }));
  const searchable = (label) => !settingsSearch.trim() || label.toLowerCase().includes(settingsSearch.trim().toLowerCase());
  const warnings = warningsFor(planner, settings);
  const fillSamples = () => {
    if (!window.confirm("Add sample places for interests without places?")) return;
    onChange({ places: generateSamplePlaces({ ...planner, name: destinationName, slug: destinationSlug }) });
  };

  return (
    <div className="places-editor-root" id="places-editor">
      {/* 1. PAGE HEADER */}
      <header className="places-page-header">
        <div className="places-page-title-block">
          <div className="places-page-title-row">
            <h2>Places &amp; Activities</h2>
            {destinationName && <span className="places-dest-chip">{destinationName}</span>}
          </div>
          <div className="places-summary-chips" aria-label="Summary counts">
            <span className="places-summary-chip">{places.length} {places.length === 1 ? "place" : "places"}</span>
            <span className="places-summary-chip">{totalActivities} {totalActivities === 1 ? "activity" : "activities"}</span>
            <span className={`places-summary-chip${attentionCount > 0 ? " is-warning" : ""}`}>
              {attentionCount} need attention
            </span>
          </div>
        </div>
        <div className="places-header-actions">
          <label className="places-auto-toggle">
            <input
              type="checkbox"
              checked={settings.enabled === true}
              onChange={(event) => setSchedule({ enabled: event.target.checked })}
            />
            <span>Auto schedule on</span>
          </label>
          <button type="button" className="places-btn places-btn-primary" onClick={() => addPlace()}>
            <FiPlus aria-hidden="true" /> Add place
          </button>
        </div>
      </header>

      {/* 2. PLACES + STICKY TOOLBAR */}
      <div className="places-section-head">
        <h3>Places</h3>
        <p>Every place a traveller can visit. Open a place to edit it, its activities and its visit rules.</p>
      </div>
      <div className="places-toolbar" role="region" aria-label="Filter and sort places">
        <label className="places-search-field">
          <FiSearch className="places-search-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search places or activities"
            placeholder="Search places or activities..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <select
          className="places-toolbar-select"
          aria-label="Filter by interest"
          value={interestFilter}
          onChange={(event) => setInterestFilter(event.target.value)}
        >
          <option value="all">All interests ({places.length})</option>
          {interests.map((item) => (
            <option key={item.id || item.name} value={item.name}>
              {item.name} ({interestCounts.get(item.name) || 0})
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`places-btn places-filter-pill${onlyAttention ? " is-active" : ""}`}
          aria-pressed={onlyAttention}
          onClick={() => setOnlyAttention((prev) => !prev)}
        >
          <FiAlertTriangle aria-hidden="true" /> Needs attention ({attentionCount})
        </button>
        <select
          className="places-toolbar-select"
          aria-label="Sort places"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
        >
          <option value="name">Sort: A–Z</option>
          <option value="interest">Sort: Interest</option>
        </select>
        <button
          type="button"
          className="places-btn places-btn-secondary"
          disabled={!filteredPlaces.length}
          onClick={toggleExpandAll}
        >
          {allFilteredExpanded ? "Collapse all" : "Expand all"}
        </button>
      </div>

      {/* 3. COMPACT PLACES LIST (COLLAPSED BY DEFAULT) */}
      <div className="places-list" role="list">
        {!places.length ? (
          <div className="places-empty-state">
            <p>No places yet – Add one to get started.</p>
            <button type="button" className="places-btn places-btn-primary" onClick={() => addPlace()}>
              <FiPlus aria-hidden="true" /> Add place
            </button>
          </div>
        ) : !filteredPlaces.length ? (
          <div className="places-empty-state">
            <p>No places match your filters.</p>
            <button
              type="button"
              className="places-btn places-btn-secondary"
              onClick={() => { setSearch(""); setInterestFilter("all"); setOnlyAttention(false); }}
            >
              Clear filters
            </button>
          </div>
        ) : filteredPlaces.map((place) => {
          const isExpanded = expandedIds.has(place.id);
          const tab = activeTabs[place.id] || "details";
          const actCount = (place.activities || []).length;
          const reasons = attentionMap.get(place.id) || [];
          const bestTime = normalizeBestTime(place.bestTimeOfDay) || normalizeBestTime(place.bestTime) || "Any";
          const duration = Number(place.durationHours) || settings.defaultDurationHours;
          const nameError = !String(place.name || "").trim() ? "Place name is required." : "";
          const durationVal = place.durationHours;
          const durationError = durationVal !== undefined && durationVal !== "" &&
            !(Number(durationVal) >= 0.5 && Number(durationVal) <= 12)
            ? "Duration must be between 0.5 and 12 hours."
            : "";

          return (
            <div className={`places-row-card${isExpanded ? " is-expanded" : ""}`} key={place.id} role="listitem">
              <button
                type="button"
                className="places-row-header"
                aria-expanded={isExpanded}
                onClick={() => togglePlace(place.id)}
              >
                <span className="places-thumb">
                  {place.image ? (
                    <img src={place.image} alt="" />
                  ) : (
                    <FiMapPin aria-hidden="true" />
                  )}
                </span>
                <span className="places-row-main">
                  <strong className="places-row-name">{place.name || "Untitled place"}</strong>
                  {place.location && <small className="places-row-location">{place.location}</small>}
                </span>
                <span className="places-badge places-badge-interest">{place.interest || "No interest"}</span>
                <span className={`places-badge places-badge-time is-${bestTime.toLowerCase()}`}>{bestTime}</span>
                <span className="places-row-meta">{duration}h</span>
                <span className="places-row-meta">{actCount} {actCount === 1 ? "activity" : "activities"}</span>
                <span className="places-row-warn" title={reasons.join(" · ") || undefined}>
                  {reasons.length > 0 && <FiAlertTriangle className="places-warn-icon" aria-label={reasons.join(", ")} />}
                </span>
                <span className="places-row-chevron" aria-hidden="true">
                  {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
                </span>
              </button>

              {isExpanded && (
                <div className="places-expanded-body">
                  {/* 4. TABS */}
                  <div className="places-tabs" role="tablist" aria-label={`${place.name || "Place"} sections`}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === "details"}
                      className={`places-tab${tab === "details" ? " is-active" : ""}`}
                      onClick={() => setTab(place.id, "details")}
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === "activities"}
                      className={`places-tab${tab === "activities" ? " is-active" : ""}`}
                      onClick={() => setTab(place.id, "activities")}
                    >
                      Activities ({actCount})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === "schedule"}
                      className={`places-tab${tab === "schedule" ? " is-active" : ""}`}
                      onClick={() => setTab(place.id, "schedule")}
                    >
                      Schedule
                    </button>
                  </div>

                  {tab === "details" && (
                    <div className="places-tab-panel places-details-grid" role="tabpanel">
                      <div className="places-field">
                        <label htmlFor={`place-name-${place.id}`}>Place name</label>
                        <input
                          id={`place-name-${place.id}`}
                          value={place.name || ""}
                          placeholder="e.g. Baga Beach"
                          onChange={(event) => updatePlace(place.id, { name: event.target.value })}
                        />
                        {nameError && <span className="places-field-error">{nameError}</span>}
                      </div>

                      <div className="places-field">
                        <label htmlFor={`place-interest-${place.id}`}>Interest</label>
                        <select
                          id={`place-interest-${place.id}`}
                          value={place.interest || ""}
                          onChange={(event) => updatePlace(place.id, { interest: event.target.value })}
                        >
                          {!interests.some((i) => i.name === place.interest) && (
                            <option value={place.interest || ""}>{place.interest || "Select interest"}</option>
                          )}
                          {interests.map((item) => (
                            <option key={item.id || item.name} value={item.name}>{item.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="places-field">
                        <label htmlFor={`place-location-${place.id}`}>Location</label>
                        <input
                          id={`place-location-${place.id}`}
                          value={place.location || ""}
                          placeholder="e.g. North Goa"
                          onChange={(event) => updatePlace(place.id, { location: event.target.value })}
                        />
                      </div>

                      <div className="places-field places-image-row">
                        <div className="places-image-inputs">
                          <label htmlFor={`place-image-${place.id}`}>Image URL or upload</label>
                          <input
                            id={`place-image-${place.id}`}
                            value={place.image || ""}
                            placeholder="Paste an image URL"
                            onChange={(event) => updatePlace(place.id, { image: event.target.value })}
                          />
                          <input
                            type="file"
                            accept="image/*"
                            aria-label="Upload place image"
                            onChange={async (event) => {
                              const file = event.target.files?.[0];
                              if (!file) return;
                              try {
                                updatePlace(place.id, { image: await uploadService.uploadFile(file) });
                              } catch (error) {
                                window.alert(error.message);
                              }
                            }}
                          />
                        </div>
                        <div className="places-image-preview-box">
                          {place.image ? (
                            <img src={place.image} alt={`${place.name || "Place"} preview`} />
                          ) : (
                            <span>No image</span>
                          )}
                        </div>
                      </div>

                      <div className="places-field places-field-full">
                        <label htmlFor={`place-desc-${place.id}`}>Description</label>
                        <textarea
                          id={`place-desc-${place.id}`}
                          rows={3}
                          value={place.description || ""}
                          placeholder="Short description shown in the trip itinerary..."
                          onChange={(event) => updatePlace(place.id, { description: event.target.value })}
                        />
                      </div>
                    </div>
                  )}

                  {tab === "activities" && (
                    <div className="places-tab-panel" role="tabpanel">
                      <div className="places-activities-head">
                        <div className="places-activities-title">
                          <h4>Activities</h4>
                          <span className="places-helper">Activities offered at {place.name || "this place"}; the schedule picks from these.</span>
                        </div>
                        <button type="button" className="places-btn places-btn-secondary" onClick={() => addActivity(place)}>
                          <FiPlus aria-hidden="true" /> Add activity
                        </button>
                      </div>

                      {!(place.activities || []).length ? (
                        <div className="places-empty-inline">
                          <span>No activities yet – Add one</span>
                          <button type="button" className="places-btn places-btn-secondary" onClick={() => addActivity(place)}>
                            <FiPlus aria-hidden="true" /> Add activity
                          </button>
                        </div>
                      ) : (
                        <div className="places-activities-table-wrap">
                          <table className="places-activities-table">
                            <thead>
                              <tr>
                                <th>Name</th>
                                <th>Interest</th>
                                <th>Cost</th>
                                <th>Description</th>
                                <th className="places-col-actions">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(place.activities || []).map((activity) => {
                                const isEditing = editingActivity?.placeId === place.id && editingActivity?.activityId === activity.id;
                                if (isEditing) {
                                  return (
                                    <tr key={activity.id} className="places-activity-edit-row">
                                      <td colSpan={5}>
                                        <div className="places-activity-inline-editor">
                                          <div className="places-field">
                                            <label htmlFor={`act-name-${activity.id}`}>Activity name</label>
                                            <input
                                              id={`act-name-${activity.id}`}
                                              value={activity.name || ""}
                                              placeholder="e.g. Parasailing"
                                              onChange={(event) => updateActivity(place.id, activity.id, { name: event.target.value })}
                                            />
                                          </div>
                                          <div className="places-field">
                                            <label htmlFor={`act-int-${activity.id}`}>Interest</label>
                                            <select
                                              id={`act-int-${activity.id}`}
                                              value={activity.interest || place.interest}
                                              onChange={(event) => updateActivity(place.id, activity.id, { interest: event.target.value })}
                                            >
                                              {interests.map((item) => (
                                                <option key={item.id || item.name} value={item.name}>{item.name}</option>
                                              ))}
                                            </select>
                                          </div>
                                          <div className="places-field">
                                            <label htmlFor={`act-cost-${activity.id}`}>Cost per person (₹)</label>
                                            <input
                                              id={`act-cost-${activity.id}`}
                                              type="number"
                                              min="0"
                                              value={activity.costPerPerson ?? 1000}
                                              onChange={(event) => updateActivity(place.id, activity.id, { costPerPerson: num(event.target.value) })}
                                            />
                                          </div>
                                          <div className="places-field places-field-full">
                                            <label htmlFor={`act-desc-${activity.id}`}>Description</label>
                                            <input
                                              id={`act-desc-${activity.id}`}
                                              value={activity.description || ""}
                                              placeholder="Short description..."
                                              onChange={(event) => updateActivity(place.id, activity.id, { description: event.target.value })}
                                            />
                                          </div>
                                          <div className="places-inline-actions">
                                            <button
                                              type="button"
                                              className="places-btn places-btn-ghost-danger"
                                              onClick={() => removeActivity(place.id, activity.id)}
                                            >
                                              <FiTrash2 aria-hidden="true" /> Remove activity
                                            </button>
                                            <button
                                              type="button"
                                              className="places-btn places-btn-secondary"
                                              onClick={() => setEditingActivity(null)}
                                            >
                                              Done
                                            </button>
                                          </div>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                }
                                return (
                                  <tr key={activity.id}>
                                    <td data-label="Name"><strong>{activity.name || "Unnamed activity"}</strong></td>
                                    <td data-label="Interest"><span className="places-badge places-badge-interest">{activity.interest || place.interest}</span></td>
                                    <td data-label="Cost">₹{Number(activity.costPerPerson) || 0}</td>
                                    <td data-label="Description" className="places-desc-cell">{activity.description || "—"}</td>
                                    <td className="places-col-actions">
                                      <div className="places-row-actions">
                                        <button
                                          type="button"
                                          className="places-btn places-btn-ghost"
                                          aria-label={`Edit ${activity.name || "activity"}`}
                                          onClick={() => setEditingActivity({ placeId: place.id, activityId: activity.id })}
                                        >
                                          <FiEdit2 aria-hidden="true" /> Edit
                                        </button>
                                        <button
                                          type="button"
                                          className="places-btn places-btn-ghost-danger"
                                          aria-label={`Remove ${activity.name || "activity"}`}
                                          onClick={() => removeActivity(place.id, activity.id)}
                                        >
                                          <FiTrash2 aria-hidden="true" /> Remove
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {tab === "schedule" && (
                    <div className="places-tab-panel places-schedule-grid" role="tabpanel">
                      <a className="places-helper schedule-edit-rules-link" href="#schedule-rules">Edit day timing rules</a>
                      <div className="places-field">
                        <label htmlFor={`place-dur-${place.id}`}>Visit duration (hours)</label>
                        <input
                          id={`place-dur-${place.id}`}
                          type="number"
                          min="0.5"
                          max="12"
                          step="0.5"
                          value={place.durationHours ?? settings.defaultDurationHours}
                          onChange={(event) => updatePlace(place.id, { durationHours: num(event.target.value) })}
                        />
                        <span className="places-helper">Between 0.5 and 12 hours.</span>
                        {durationError && <span className="places-field-error">{durationError}</span>}
                      </div>

                      <div className="places-field">
                        <label htmlFor={`place-visit-mode-${place.id}`}>Visit option</label>
                        <select
                          id={`place-visit-mode-${place.id}`}
                          value={(entryFeeModes[place.id] ?? (Number(place.entryCostPerPerson) > 0 ? "entry-fee" : "visit-only"))}
                          onChange={(event) => {
                            const mode = event.target.value;
                            setEntryFeeModes((prev) => ({ ...prev, [place.id]: mode }));
                            if (mode === "visit-only") {
                              updatePlace(place.id, { entryCostPerPerson: 0 });
                            }
                          }}
                        >
                          <option value="visit-only">Visit only (Free)</option>
                          <option value="entry-fee">Entry fee (Paid)</option>
                        </select>
                        <span className="places-helper">Shows &quot;Visit only&quot; when free, or &quot;Entry fee&quot; with the price on place cards.</span>
                      </div>

                      {(entryFeeModes[place.id] ?? (Number(place.entryCostPerPerson) > 0 ? "entry-fee" : "visit-only")) === "entry-fee" && (
                        <div className="places-field">
                          <label htmlFor={`place-cost-${place.id}`}>Entry cost per person (₹)</label>
                          <input
                            id={`place-cost-${place.id}`}
                            type="number"
                            min="0"
                            value={place.entryCostPerPerson ?? 0}
                            onChange={(event) => updatePlace(place.id, { entryCostPerPerson: num(event.target.value) })}
                          />
                          <span className="places-helper">Charged per person when the guest selects Visit only.</span>
                        </div>
                      )}

                      <div className="places-field">
                        <label htmlFor={`place-best-${place.id}`}>Best time of day</label>
                        <select
                          id={`place-best-${place.id}`}
                          value={normalizeBestTime(place.bestTimeOfDay) || normalizeBestTime(place.bestTime)}
                          onChange={(event) => updatePlace(place.id, { bestTimeOfDay: event.target.value })}
                        >
                          <option value="">Any time (flexible)</option>
                          {["Morning", "Afternoon", "Evening", "Night", "Any"].map((name) => (
                            <option key={name} value={name}>{name}</option>
                          ))}
                        </select>
                        <span className="places-helper">Evening places are scheduled after the day&apos;s activities.</span>
                      </div>

                      <div className="places-field">
                        <label>Opens at (optional)</label>
                        <div className="places-clock-row">
                          <ClockTimeInput
                            value={parseMinutes(place.opensAt)}
                            onChange={(minutes) => updatePlace(place.id, { opensAt: minutes === null ? "" : formatMinutes(minutes) })}
                          />
                          {place.opensAt && (
                            <button type="button" className="places-btn places-btn-ghost" onClick={() => updatePlace(place.id, { opensAt: "" })}>
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="places-field">
                        <label>Closes at (optional)</label>
                        <div className="places-clock-row">
                          <ClockTimeInput
                            value={parseMinutes(place.closesAt)}
                            onChange={(minutes) => updatePlace(place.id, { closesAt: minutes === null ? "" : formatMinutes(minutes) })}
                          />
                          {place.closesAt && (
                            <button type="button" className="places-btn places-btn-ghost" onClick={() => updatePlace(place.id, { closesAt: "" })}>
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 5. CARD FOOTER */}
                  <div className="places-card-footer">
                    <button
                      type="button"
                      className="places-btn places-btn-danger-outline"
                      onClick={() => removePlace(place)}
                    >
                      <FiTrash2 aria-hidden="true" /> Delete place
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {warnings.length > 0 && (
        <div className="schedule-warnings" role="status">
          <ul>{warnings.slice(0, 6).map((warning) => <li key={warning}>⚠ {warning}</li>)}</ul>
          {warnings.length > 6 && <p>+{warnings.length - 6} more</p>}
        </div>
      )}

      {/* COLLAPSIBLE SCHEDULE RULES */}
      <div className="places-section-head">
        <h3>Schedule</h3>
        <p>Automatic day-by-day rules. These timings drive the generated plan exactly as before.</p>
      </div>
      <details className="places-secondary-section schedule-settings-section" open>
        <summary>
          <span>
            <strong>Schedule rules &amp; timing</strong>
            <small>Day {formatMinutes(parseMinutes(settings.dayStart))}–{formatMinutes(parseMinutes(settings.dayEnd))} · Evening {formatMinutes(parseMinutes(settings.timing.eveningStartsAt))}–{formatMinutes(parseMinutes(settings.timing.eveningEndsAt))} · {settings.meals.enabled ? "3 meals" : "Meals off"}</small>
          </span>
        </summary>
        <div className="places-secondary-body">
          <nav className="schedule-settings-nav" aria-label="Schedule settings sections">
            {["Places", "Schedule rules", "Arrival & departure", "Meals"].map((item, index) => <a key={item} href={index === 0 ? "#places-editor" : `#schedule-${["", "rules", "arrival", "meals"][index]}`}>{item}</a>)}
          </nav>
          <label className="schedule-settings-search"><FiSearch aria-hidden="true" /><input type="search" placeholder="Search settings" value={settingsSearch} onChange={(event) => setSettingsSearch(event.target.value)} /></label>
          <section className="schedule-timeline-card" aria-label="Day timeline">
            <strong>Daily timeline · 6:00 AM to midnight</strong>
            <div className="schedule-timeline-bar">{timelineBands.map((band) => <div key={band.label} className={`schedule-timeline-band is-${band.color}`} style={{ left: band.left, width: band.width }} title={`${band.label} ${band.range}`}>{band.width !== "0%" && <span>{band.label}</span>}</div>)}</div>
            <div className="schedule-timeline-labels">{timelineBands.map((band) => <span key={band.label}>{band.label} {band.range}</span>)}</div>
            <small>Morning ends at 12:00 PM; afternoon runs until evening starts.</small>
          </section>
          {timeError && <p className="schedule-warnings" role="alert">{timeError}</p>}
          <div className="schedule-settings-card" id="schedule-rules"><strong>Daily window</strong><small>Morning, Afternoon and Any places are scheduled inside this window.</small>
          <div className="schedule-rules-grid">
            <label className="schedule-field">Maximum activities per day
              <input type="number" min="1" max="4" placeholder={String(DEFAULT_SCHEDULE.activitiesPerDay)} value={planner.schedule?.activitiesPerDay ?? ""} onChange={(event) => setSchedule({ activitiesPerDay: num(event.target.value) })} />
              <small>Choose 1 to 4 places each day.</small>
            </label>
            <label className="schedule-field">Gap (minutes)
              <input type="number" min="0" max="180" placeholder={String(DEFAULT_SCHEDULE.gapMinutes)} value={planner.schedule?.gapMinutes ?? ""} onChange={(event) => setSchedule({ gapMinutes: num(event.target.value) })} />
              <small>Minimum time between two places.</small>
            </label>
            <label className="schedule-field">Default hours
              <input type="number" min="0.5" max="12" step="0.5" placeholder={String(DEFAULT_SCHEDULE.defaultDurationHours)} value={planner.schedule?.defaultDurationHours ?? ""} onChange={(event) => setSchedule({ defaultDurationHours: num(event.target.value) })} />
              <small>Used when a place has no duration.</small>
            </label>
            {searchable("Leave-by time") && <label className="schedule-field">Leave-by time
              <ClockTimeInput value={leaveByMinutes(settings.departure)} onChange={(minutes) => setNested("departure", { leaveByMinutes: minutes, leaveByHour: Math.floor(minutes / 60) })} />
              <small>Used only when the trip has no return ticket time or travels by own transport.</small>
            </label>}
            {searchable("Day starts") && <label className="schedule-field">Day starts
              <ClockTimeInput value={parseMinutes(settings.dayStart)} onChange={(minutes) => setSchedule({ dayStart: formatMinutes(minutes) })} />
              <small>First activity time from Day 2.</small>
            </label>}
            {searchable("Day ends") && <label className="schedule-field">Day ends
              <ClockTimeInput value={parseMinutes(settings.dayEnd)} onChange={(minutes) => setSchedule({ dayEnd: formatMinutes(minutes) })} />
              <small>Activities must finish by this time.</small>
            </label>}
            <label className="schedule-field">Hotel check-in time (optional)
              <ClockTimeInput value={parseMinutes(settings.arrival.checkInTime)} onChange={(minutes) => setNested("arrival", { checkInTime: formatMinutes(minutes) })} />
              <small>Shown on the Day 1 arrival row only.</small>
              {settings.arrival.checkInTime && <button type="button" className="places-btn places-btn-ghost" onClick={() => setNested("arrival", { checkInTime: "" })}>Clear check-in time</button>}
            </label>
            <label className="schedule-field">Mix interests in a day
              <select value={settings.mixInterests ? "yes" : "no"} onChange={(event) => setSchedule({ mixInterests: event.target.value === "yes" })}><option value="yes">Yes, rotate interests</option><option value="no">No, one interest per day</option></select>
              <small>Not used now: places are always taken in turn from each picked interest.</small>
            </label>
            <label className="schedule-field">When places run out
              <select value="freeTime" onChange={() => setSchedule({ whenPlacesRunOut: "freeTime" })}><option value="freeTime">Show free time</option></select>
              <small>Choose what appears after all places are used.</small>
            </label>
            <label className="schedule-field">If no interest is picked
              <select value={settings.noInterests} onChange={(event) => setSchedule({ noInterests: event.target.value })}><option value="allPlaces">Use all places</option><option value="freeTime">Free time only</option></select>
              <small>Fallback when the client picks no interests.</small>
            </label>
            <label className="schedule-field">Day title
              <input maxLength={80} placeholder={DEFAULT_SCHEDULE.dayTitlePattern} value={planner.schedule?.dayTitlePattern ?? ""} onChange={(event) => setSchedule({ dayTitlePattern: event.target.value })} />
              <small>Use {"{n}"} for the day number and {"{interest}"} for its interests.</small>
            </label>
          </div>
          </div>

          <div className="schedule-message-card schedule-settings-card" id="schedule-meals">
            <strong>Meals</strong>
            <label>
              <input type="checkbox" checked={settings.meals.enabled} onChange={(event) => setNested("meals", { enabled: event.target.checked })} />
              {" "}Show meals (no activities during lunch)
            </label>
            {settings.meals.enabled && MEAL_KEYS.map((key) => (
              <div className="schedule-rules-grid" key={key}>
                <label className="schedule-field">{settings.meals[key].title || key} title
                  <input maxLength={200} value={settings.meals[key].title} onChange={(event) => setMeal(key, { title: event.target.value })} />
                </label>
                <label className="schedule-field">Starts
                  <ClockTimeInput value={parseMinutes(settings.meals[key].start)} onChange={(minutes) => setMeal(key, { start: formatMinutes(minutes) })} />
                </label>
                <label className="schedule-field">Minutes
                  <input type="number" min="1" max="240" step="1" value={settings.meals[key].minutes} onChange={(event) => setMeal(key, { minutes: num(event.target.value) })} />
                </label>
                <label className="schedule-field">Text
                  <input maxLength={200} value={settings.meals[key].text} onChange={(event) => setMeal(key, { text: event.target.value })} />
                </label>
              </div>
            ))}
            {timeError && <p className="schedule-warnings" role="alert">{timeError}</p>}
          </div>

          <div className="schedule-message-card schedule-settings-card" id="schedule-arrival">
            <strong>Arrival &amp; departure</strong>
            <p>
              The auto schedule follows the traveller&apos;s real ticket times. Transfer and safety minutes come from
              Trip planner rules &gt; Arrival and departure buffers; the numbers here are this destination&apos;s own.
            </p>
            <div className="schedule-rules-grid">
              <label className="schedule-field">Allow sightseeing before hotel check-in
                <select value={settings.timing.allowBeforeCheckIn ? "yes" : "no"} onChange={(event) => setNested("timing", { allowBeforeCheckIn: event.target.value === "yes" })}>
                  <option value="yes">Yes, drop luggage and go out</option>
                  <option value="no">No, wait for check-in</option>
                </select>
                <small>No keeps the first activity from starting before the hotel check-in time.</small>
              </label>
              <label className="schedule-field">Latest first activity
                <ClockTimeInput value={parseMinutes(settings.timing.latestFirstActivity)} onChange={(minutes) => setNested("timing", { latestFirstActivity: formatMinutes(minutes) })} />
                <small>Arriving later than this makes Day 1 check-in only.</small>
              </label>
              <label className="schedule-field">Rest after arrival (minutes)
                <input type="number" min="0" max="240" step="5" value={settings.timing.restMinutes} onChange={(event) => setNested("timing", { restMinutes: num(event.target.value) })} />
                <small>Time at the hotel before the first activity.</small>
              </label>
              <label className="schedule-field">Extra transfer minutes
                <input type="number" min="0" max="240" step="5" value={settings.timing.extraTransferMinutes} onChange={(event) => setNested("timing", { extraTransferMinutes: num(event.target.value) })} />
                <small>Added to both transfers for a remote destination.</small>
              </label>
              <label className="schedule-field">Check-out takes (minutes)
                <input type="number" min="0" max="180" step="5" value={settings.timing.checkOutMinutes} onChange={(event) => setNested("timing", { checkOutMinutes: num(event.target.value) })} />
                <small>Shown before &quot;Leave the hotel&quot; on the last day.</small>
              </label>
              <label className="schedule-field">Hotel check-out time (optional)
                <ClockTimeInput value={parseMinutes(settings.timing.hotelCheckOutTime)} onChange={(minutes) => setNested("timing", { hotelCheckOutTime: formatMinutes(minutes) })} />
                <small>Leave blank to check out just before leaving. When set, luggage stays with the hotel until departure.</small>
                {settings.timing.hotelCheckOutTime && (
                  <button type="button" className="places-btn places-btn-ghost" onClick={() => setNested("timing", { hotelCheckOutTime: "" })}>Clear check-out time</button>
                )}
              </label>
              {searchable("Evening starts") && <label className="schedule-field">Evening starts
                <ClockTimeInput value={parseMinutes(settings.timing.eveningStartsAt)} onChange={(minutes) => setNested("timing", { eveningStartsAt: formatMinutes(minutes) })} />
                <small>Evening places (nightlife) start from here.</small>
              </label>}
              {searchable("Night starts") && <label className="schedule-field">Night starts
                <ClockTimeInput value={parseMinutes(settings.timing.nightStartsAt)} onChange={(minutes) => setNested("timing", { nightStartsAt: formatMinutes(minutes) })} />
                <small>Night places start from here.</small>
              </label>}
              {searchable("Evening night end") && <label className="schedule-field">Evening &amp; night end
                <ClockTimeInput value={parseMinutes(settings.timing.eveningEndsAt)} onChange={(minutes) => setNested("timing", { eveningEndsAt: formatMinutes(minutes) })} />
                <small>Evening and night places must finish by this time.</small>
              </label>}
            </div>
            <p className="schedule-live-example" role="status">
              <strong>Live example:</strong> {arrivalDepartureExample(rules, planner).arrivalLine}{" "}
              {arrivalDepartureExample(rules, planner).departureLine}
            </p>
          </div>

          <div className="schedule-message-card">
            <strong>Arrival, departure and free time</strong>
            <p>Title and text are shown to clients in the schedule.</p>
            {[["arrival", "Arrival"], ["departure", "Departure"], ["freeTime", "Free time"]].map(([key, label]) => (
              <div className="schedule-message-row" key={key}>
                <label className="schedule-field">{label} title
                  <input maxLength={200} placeholder={DEFAULT_SCHEDULE[key].title} value={planner.schedule?.[key]?.title ?? ""} onChange={(event) => setNested(key, { title: event.target.value })} />
                </label>
                <label className="schedule-field">{label} text
                  <input maxLength={200} placeholder={DEFAULT_SCHEDULE[key].text || "No additional details"} value={planner.schedule?.[key]?.text ?? ""} onChange={(event) => setNested(key, { text: event.target.value })} />
                </label>
              </div>
            ))}
          </div>

          <div className="places-secondary-actions">
            <button type="button" className="places-btn places-btn-secondary" onClick={fillSamples}>
              Fill sample places (test data)
            </button>
            <button type="button" className="places-btn places-btn-secondary" onClick={() => onChange({ schedule: { enabled: settings.enabled } })}>
              Reset schedule rules to defaults
            </button>
          </div>
        </div>
      </details>

      {/* COLLAPSIBLE LIVE PREVIEW */}
      <details className="places-secondary-section">
        <summary>
          <span>
            <strong>Live schedule preview</strong>
            <small>Preview {actualPreviewDays}-day itinerary using the same generator as the client trip plan</small>
          </span>
        </summary>
        <div className="places-secondary-body">
          <div className="schedule-preview-controls">
            <details
              className="schedule-preview-activity-picker"
              onToggle={(event) => setPreviewPickerOpen(event.currentTarget.open)}
            >
              <summary>{previewPlaces.length ? `${previewPlaces.length} activities selected` : "Choose activities"}</summary>
              <div className="schedule-preview-activity-panel">
                <input
                  type="search"
                  aria-label="Search preview activities"
                  placeholder="Search activities..."
                  value={previewActivitySearch}
                  onChange={(event) => setPreviewActivitySearch(event.target.value)}
                />
                <div className="schedule-preview-filters" role="group" aria-label="Filter preview activities by interest">
                  {["All", ...interests.map((interest) => interest.name).filter((name) => name !== "All")].map((name) => (
                    <button
                      type="button"
                      key={name}
                      className={previewActivityFilter === name ? "active" : ""}
                      onClick={() => setPreviewActivityFilter(name)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div className="schedule-preview-activity-list">
                  {visiblePreviewActivities.length ? visiblePreviewActivities.map((place) => {
                    const key = activityKey(place);
                    const matchingActs = (place.activities || []).filter((activity) =>
                      (previewActivityFilter === "All" || activity.interest === previewActivityFilter) &&
                      `${place.name || ""} ${activity.name || ""} ${activity.description || ""}`.toLowerCase().includes(previewActivitySearch.trim().toLowerCase())
                    );
                    return (
                      <div key={key}>
                        <strong className="schedule-preview-place-title">{place.name || "Unnamed place"}</strong>
                        {matchingActs.length ? matchingActs.map((activity) => {
                          const childKey = `${key}:${activity.id}`;
                          const selected = previewActivityKeys.includes(childKey);
                          const canAdd = selected || addablePreviewActivityKeys.has(childKey);
                          return (
                            <label key={childKey} title={!canAdd ? "This activity does not fit the current schedule." : undefined}>
                              <input
                                type="checkbox"
                                checked={selected}
                                disabled={!canAdd}
                                onChange={() => setPreviewActivityKeys((current) => selected ? current.filter((item) => item !== childKey) : [...current, childKey])}
                              />
                              <span><strong>{activity.name || "Unnamed activity"}</strong><small>{place.interest} · ₹{Number(activity.costPerPerson) || 0}/person</small></span>
                            </label>
                          );
                        }) : !(place.activities || []).length ? (
                          <label>
                            <input
                              type="checkbox"
                              checked={previewActivityKeys.includes(key)}
                              disabled={!previewActivityKeys.includes(key) && !addablePreviewActivityKeys.has(key)}
                              onChange={() => setPreviewActivityKeys((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key])}
                            />
                            <span><strong>Visit {place.name}</strong><small>{place.interest}</small></span>
                          </label>
                        ) : null}
                      </div>
                    );
                  }) : <p>No activities match this search.</p>}
                </div>
              </div>
            </details>
            <label className="schedule-preview-select">Days
              <select value={Math.min(previewDays, maxDays)} onChange={(event) => setPreviewDays(Number(event.target.value))}>
                {Array.from({ length: maxDays }, (_, index) => index + 1).map((days) => <option key={days} value={days}>{days} days</option>)}
              </select>
            </label>
            <label className="schedule-preview-select">Arrival
              <select value={previewSlot || slots[0]?.id || ""} onChange={(event) => setPreviewSlot(event.target.value)}>
                {slots.map((slot) => <option key={slot.id} value={slot.id}>{slot.label}</option>)}
              </select>
            </label>
          </div>
          {preview.unscheduled.length > 0 && (
            <p role="status">Not scheduled: {preview.unscheduled.map((place) => place.name).join(", ")}</p>
          )}
          {preview.days.map((day) => (
            <div className="schedule-preview-day" key={day.day}>
              <strong>{day.title}</strong>
              {day.note && <p>{day.note}</p>}
              <div className="schedule-preview-list">
                {day.schedule.map((item, index) => (
                  <div className="schedule-preview-row" key={`${item.time}-${index}`}>
                    <time>{item.time}</time>
                    <div><strong>{item.title}</strong>{item.text && <p>{item.text}</p>}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
