# Tripper backend

This backend follows the public pages and the data they actually share. Each page route owns its request handlers in the same route file; there are no separate `*Controller.js` files.

## Public page data

| Page / feature | Backend data | Route base |
|---|---|---|
| Home | Home page content and published destinations | `/api/home`, `/api/destinations` |
| Explore | Explore page content and its destination categories | `/api/explore`, `/api/destinations` |
| Destinations | Destinations page content and the shared destination list | `/api/destinations/page`, `/api/destinations` |
| Destination detail / place detail | The same destination record, including its places and planner data | `/api/destinations` |
| About Us | About page content | `/api/about` |
| FAQs | FAQ page content | `/api/faq` |
| Guides | Guides page content | `/api/guides` |
| Contact | Contact page content; submitted messages are stored separately | `/api/contact`, `/api/messages` |
| Wishlist drawer | Shared drawer content; saved destinations belong to each customer | `/api/wishlist` |
| Trip planner | Shared destinations plus planner rules/options | `/api/destinations`, `/api/settings` |

The destination list is deliberately shared. Home, Explore, Destinations, destination details, place details and the trip planner do not get duplicate destination models.

## Separate non-page features

Authentication and customer profiles (`/api/auth`, `/api/customers`), bookings (`/api/bookings`), booking chat (`/api/booking-chat`), reviews (`/api/reviews`), contact submissions (`/api/messages`), site settings (`/api/settings`), uploads (`/api/uploads`), trips (`/api/trips`), trip drafts (`/api/trip-drafts`) and dashboard statistics (`/api/admin`) remain separate because they represent independent records or workflows.

## Route structure

Each route file sits directly in `routes/` and contains both its Express route definitions and their handlers. `server.js` builds the Express app, connects to MongoDB and starts listening. Destination-list and embedded planner validation live directly in `destinationRoutes.js` rather than a separate destination-rules file. The planner's default rules, trip price/rule checks and planner-rule validation live in `utils/plannerRules.js` (it does not read any frontend file) because settings, bookings and trip drafts all use it; shared IDs, schema options, slugs and request validation also remain in `utils/` to avoid duplicating the same code across routes and models.

## Frontend structure and shared data

The frontend `src/` contains only `pages/` (including `pages/admin/`), `components/`, `services/`, `context/` and `hooks/`. Each editable page keeps its defaults and endpoint in its own service file. There is no global `contentService` or separate `pageService` file; the small shared page-persistence helper lives with the existing storage helpers in `services/storage.js`. Destination starter records for the browser-only mode live in `services/destinationService.js`; the database's default destinations and planner options live in `models/Destination.js`. Planner rules, schedule generation and planner defaults are consolidated in one `plannerService.js`.

`AuthContext` manages authentication. `WishlistContext` remains because wishlist state is shared by the navbar, destination pages and wishlist drawer.

## Setup

1. Copy `.env.example` to `.env` and set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN`.
2. Run `npm install` in this folder.
3. Start MongoDB, then run `npm run dev`. When the backend connects to MongoDB it creates the default data (below) if it is missing.
4. Run `npm test` for the local backend checks.

## Default data

The starting content lives inside the models, next to each schema:

| Model | Default data |
|---|---|
| `HomeContent.js`, `ExploreContent.js` (+ filter categories), `DestinationsPageContent.js`, `AboutContent.js`, `FaqContent.js`, `GuidesContent.js`, `ContactContent.js`, `WishlistContent.js` | the page's editable content |
| `Destination.js` | the default destinations and their planner options |
| `Settings.js` | site settings and planner rules |

`server.js` calls `createDefaultData()` (`config/defaultData.js`) right after MongoDB connects. It only creates what is missing: a page or the settings record if none exists, and the destinations only if the destinations collection is empty. It never updates or overwrites existing records, so admin edits are safe when the server restarts (and a destination you delete is not brought back). To change a default, edit the model file; it only affects databases that do not have that record yet.

The planner rules inside `Settings.js` are the one backend copy of the default rules; `utils/plannerRules.js` reads them from there. The backend never imports anything from `frontend/`, so it runs on its own.

The frontend keeps its own planner code in `frontend/src/services/plannerService.js`. If you change the default planner rules, the price calculation or the trip checks, change both copies. When `frontend/` sits next to `backend/`, `npm test` compares the two and fails if they drift apart.

## Important security note

`middleware/adminAuth.js` intentionally matches the original project behavior and currently allows admin requests through without server-side authentication. This is suitable only for local development. Do not expose this API publicly until real admin authentication is implemented.

## Verification limits

The backend JavaScript syntax check, route/module import check, validator checks, planner-rule validation, health endpoint and not-found endpoint were run successfully. The test suite does not connect to MongoDB. Creating the default data in a real MongoDB database has to be checked by starting the server with your own `MONGODB_URI`.

## Pickup migration (existing databases)

For an existing MongoDB created before pickup cities were added (the script only fills missing pickup fields and adds missing seed routes, preserving existing prices and ticket classes):

1. Take a backup first: `mongodump --uri="$MONGODB_URI" --out=./backup-before-pickup`
2. Preview changes with dry-run: `npm run migrate:pickup -- --dry-run`
3. Apply the migration: `npm run migrate:pickup`
