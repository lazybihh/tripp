# Frontend

## Source layout

- `src/pages/` contains route-level pages; `src/pages/admin/` contains admin pages.
- `src/components/` contains shared UI components. Booking, booking summary, trip creation, and trip options components live in their page files; `TripPlanSections.jsx` contains the trip planner sections.
- `src/hooks/` contains reusable React hooks and page-specific state.
- `src/content/` contains content-editor fields, hooks, defaults, and metadata.
- `src/context/` contains React contexts; `src/services/` contains API and storage services.
- `src/utils/` contains shared formatters and trip-model helpers.
- `src/planner.js` contains planner rules, pricing, hotel options, and transport options. The backend imports this same source.
- `src/planner-schedule.js` contains planner validation, itinerary generation, schedule defaults, and sample place data.
- `src/assets/` contains images, video, and other static assets. `src/App.jsx`, `src/main.jsx`, and `src/index.css` provide app routing, startup, and global styles.

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Schedule editor update

Changed files: `src/content/ScheduleFields.jsx`, `src/content/PlannerFields.css`, `src/content/PlannerFields.jsx`, `src/content/DestinationFormFields.jsx`, `src/content/plannerDefaults.js`, and `src/planner-schedule.js` (which now contains schedule generation, defaults, validation, and samples). The manual Day-by-day editor and its event helpers were removed; `planner.itinerary` remains in the form data and is not deleted.

Verification run: 2,296 generator combinations across the five seeded destinations, all interest pairs, 1-7 days and enabled arrival slots. The checks passed for deterministic output, selected-interest membership, time sorting, non-overlap including the configured gap, daily activity limits, arrival/departure bounds and no early place repeats. Free-time-only days for 3-day/two-interest cases: 0. Seed place counts: Goa 36, Manali 36, Jaipur 18, Kerala 23, Rishikesh 25. Every interest has 3-5 places, IDs are unique, and every destination stays below the 50-place limit. Backend `checkDestinations` passed for all seeds and a planner updated by the sample helper. The helper is idempotent and preserves non-empty admin values.

Browser screenshots of the Schedule section were captured before and after at 1366px and 700px; the after view used a static harness because the authenticated admin page redirected to login. Browser checks of the save flow and real database were not run. Device scale factor was not explicitly configured. The local esbuild binary is unavailable, so the main.jsx esbuild bundle check was not run. The current Vite build passes; `npm run lint` reports nine errors in BookingChat, ContentEditorControls, ContentEditorShared, useBookingCheckout, DestinationDetail, Destinations, and Explore.

Click to test:
1. Admin > Destinations > Edit a destination > Schedule > Fill sample places (test data), confirm, then review the form without saving.
2. Select two interests in Live preview and confirm the three-day schedule uses only those interests in time order.
3. Edit any sample field, run Fill sample places again, and confirm the typed value is retained; press Save only when ready.

Risky / skipped: Saved database destinations are not seeded automatically; the admin must use the fill button and save. Sample filling stops at 50 places per destination. Real database save flow and esbuild bundling were not run.
