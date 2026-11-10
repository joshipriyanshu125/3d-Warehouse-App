# WareTrack

A full-stack, 3D warehouse operations console built with the MERN stack. WareTrack combines a live Three.js yard view with inventory, shipment, site, notification, and activity workflows — backed by a real Express API, MongoDB persistence, rotating JWT sessions, and Socket.IO updates.

> Inspired by the "WareTrack" 3D warehouse concept. All application code, UI, and procedural 3D assets in this repository are original work.

![Stack](https://img.shields.io/badge/stack-MERN-2563eb) ![Client](https://img.shields.io/badge/client-React%2018%20%2B%20TypeScript-0ea5e9) ![Server](https://img.shields.io/badge/server-Express%20%2B%20MongoDB-059669)

---

## Highlights

- **Interactive 3D yard** — orbit/zoom a procedural low-poly warehouse, click trucks, forklifts, docks, and shipments to inspect them, and switch to a focused full-screen view.
- **Live operations dashboard** — KPI cards, sparklines, active shipments, dock utilization, forklift battery status, and a realtime yard feed.
- **Inventory management** — searchable ledger, category/zone detail, low-stock filters, stock adjustments, and CSV export. Adjustments are restricted to managers and admins.
- **Shipment queue** — status filters, timeline stages, priority badges, customer/SKU search, CSV export, and a "Locate truck in live yard" hand-off into the 3D scene.
- **Warehouse network** — site comparison cards with capacity, on-time delivery, and one-click yard entry.
- **Authentication** — register, sign in, silent refresh, sign out, profile editing, password changes, session-expiry handling, and role-based UI.
- **Realtime updates** — a server-side simulation moves trucks, updates batteries, advances shipments, and emits notifications over Socket.IO every 30 seconds.
- **Responsive by design** — desktop dashboard composition at `lg` and above, stacked mobile layout with a bottom-sheet inspector below it.
- **Command palette** — `Ctrl/Cmd + K` searches sites, trucks, forklifts, shipments, SKUs, and docks, then opens the matching object in the yard.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Client | React 18, TypeScript, Vite, Tailwind CSS, Radix UI primitives |
| 3D | Three.js, React Three Fiber, Drei |
| Data fetching | TanStack Query |
| Client state | Zustand |
| Charts / motion | Custom SVG sparklines and CSS animations |
| Notifications | Sonner |
| Server | Node.js, Express, Mongoose |
| Database | MongoDB Atlas or MongoDB Memory Server (development fallback) |
| Auth | JWT access tokens + rotating, hashed refresh tokens in HttpOnly cookies |
| Realtime | Socket.IO |

---

## Quick start

### Prerequisites

- Node.js **20 or newer**
- npm **10 or newer**
- A MongoDB Atlas cluster (recommended) or no database at all for the in-memory development fallback

### 1. Install

```bash
npm install
```

This installs both workspaces (`client` and `server`).

### 2. Configure the server

```bash
cp server/.env.example server/.env
```

Then edit `server/.env`. At minimum, set `MONGO_URI` to your Atlas connection string if you want data to persist.

The database name is forced to `waretrack` unless you set `MONGO_DB_NAME`.

> If `MONGO_URI` is left blank in development, the API starts a temporary in-memory MongoDB, seeds the demo dataset, and throws the data away when the process exits. Production requires a real `MONGO_URI`.

### 3. Run

```bash
npm run dev
```

- Client: <http://localhost:5173>
- API: <http://localhost:5000>
- Health check: <http://localhost:5000/api/health>

The Vite dev server proxies `/api` and `/socket.io` to the API, so no CORS setup is needed locally.

### 4. Build the client

```bash
npm run build
```

The production bundle is written to `client/dist`.

---

## Demo accounts

The seed creates three users and one-click demo buttons for the manager and admin accounts on the sign-in screen. All three credentials are listed there and below.

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| Manager | Alex Chen | `manager@waretrack.demo` | `Demo1234!` |
| Administrator | Maya Chen | `admin@waretrack.demo` | `Admin123!` |
| Operator | Sam Haddad | `operator@waretrack.demo` | `Demo1234!` |

- **Manager / Admin** can adjust stock.
- **Operator** has read-only inventory access.
- New registrations are created with the `operator` role.

The seed also creates **3 warehouse sites**, 12 inventory SKUs, 7 shipments, docks, forklifts, trucks, activity entries, and notifications. Seeding is skipped automatically whenever at least one site already exists.

---

## Environment variables

All server variables live in `server/.env` (gitignored). See `.env.example` for a template.

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Standard Node environment. |
| `PORT` | `5000` | API port. |
| `CLIENT_URL` | `http://localhost:5173` | Allowed browser origin(s), comma-separated. `*` is not supported with credentials. |
| `MONGO_URI` | _blank_ | MongoDB connection string. Blank = in-memory dev database; required in production. |
| `MONGO_DB_NAME` | `waretrack` | Database name used with `MONGO_URI`. |
| `JWT_ACCESS_SECRET` | dev fallback | Access token signing secret. Set a strong value in production. |
| `JWT_REFRESH_SECRET` | dev fallback | Refresh token signing secret. Set a strong value in production. |
| `ACCESS_TOKEN_TTL` | `1h` | Access token lifetime. |
| `REFRESH_TOKEN_TTL` | `7d` | Refresh token lifetime. |
| `SIMULATION` | `true` | Set to `false` to disable the live yard simulation and socket updates. |

The client uses relative `/api` URLs, so it needs no runtime environment variables when using the Vite proxy.

---

## Authentication flow

1. `POST /api/auth/login` verifies the password and returns a short-lived **access JWT**.
2. The access token is kept **in memory only** — it is never written to `localStorage`.
3. A long-lived refresh token is stored in an **HttpOnly cookie** (`wt_refresh`) scoped to `/api/auth` — `SameSite=Lax` in development and `SameSite=None; Secure` in production. Only a hash of the token is stored in MongoDB.
4. On page load, the client calls `POST /api/auth/refresh` to restore the session. Refresh tokens are **rotated on every use**; the previous token is revoked.
5. When a protected request returns `401`, the client performs a **single-flight refresh** and retries the request once. If refresh also fails, it emits `waretrack:session-expired`, clears auth state, and returns the user to `/login` with a "Session expired" toast.
6. Signing out revokes the refresh token server-side and clears the cookie.

Other safeguards: password hashing with bcrypt, Zod request validation, Helmet, CORS allow-listing, auth route rate limiting (60 requests / 15 min), and a global API limit (1,000 requests / 15 min).

---

## App tour

| Route | What it does |
| --- | --- |
| `/` | Live 3D yard, KPI strip, active shipments, dock board, forklift fleet, inspector. |
| `/inventory` | Stock ledger with filters, per-SKU detail, adjustments, and CSV export. |
| `/shipments` | Shipment queue with status filters, detail timelines, and yard hand-off. |
| `/sites` | Warehouse network overview and per-site yard entry. |
| `/settings` | Profile, password, 3D preferences, and API/session status. |
| `/login`, `/register` | Public auth screens with demo access. |

### 3D controls

- **Orbit:** drag
- **Zoom:** scroll or pinch
- **Inspect:** click a truck, forklift, dock, or shipment marker
- **Focus mode:** expand the yard from the scene toolbar; `Esc` returns
- **Command palette:** `Ctrl/Cmd + K`, then search by site, truck, SKU, carrier, or destination
- **Labels:** toggle 3D labels from Settings

---

## Project structure

```text
3d-Warehouse-App/
├── client/
│   ├── src/
│   │   ├── components/        # layout, dashboard panels, UI primitives
│   │   ├── hooks/             # queries, realtime, clock, debounce
│   │   ├── lib/               # API client, query client, formatting
│   │   ├── pages/             # dashboard, inventory, shipments, sites, settings, auth
│   │   ├── scene/             # procedural Three.js models and yard scene
│   │   ├── stores/            # Zustand auth, site, scene, and UI stores
│   │   ├── App.tsx            # routing, session bootstrap, toaster
│   │   └── types.ts
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── config/            # env + database connection/fallback
│   │   ├── middleware/        # auth, validation, error handling
│   │   ├── models/            # User, Site, Dock, Truck, Forklift, InventoryItem, Shipment, Activity, Notification
│   │   ├── realtime/          # Socket.IO server + yard simulation
│   │   ├── routes/            # auth, sites, inventory, shipments, search, notifications, activity
│   │   ├── seed/              # idempotent seed + destructive force seed
│   │   ├── utils/             # tokens, async handler
│   │   ├── app.js
│   │   └── index.js
│   └── .env.example
├── package.json               # npm workspaces + root scripts
└── README.md
```

---

## API overview

All routes except `/api/health` and the auth endpoints require `Authorization: Bearer <access-token>`.

| Method | Endpoint | Notes |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness probe. |
| `POST` | `/api/auth/register` | Create an operator account. |
| `POST` | `/api/auth/login` | Returns access token and sets refresh cookie. |
| `POST` | `/api/auth/refresh` | Rotates the refresh token. |
| `POST` | `/api/auth/logout` | Revokes the refresh token. |
| `GET` | `/api/auth/me` | Current user profile. |
| `PATCH` | `/api/auth/me` | Update name, title, and avatar color. |
| `PATCH` | `/api/auth/password` | Change password with current-password verification. |
| `GET` | `/api/sites` | Site list with capacity and truck counts. |
| `GET` | `/api/sites/:id` | Single site. |
| `GET` | `/api/sites/:id/overview` | Full yard payload: site, summary, docks, trucks, forklifts, inventory, shipments, trends. |
| `GET` | `/api/inventory` | Filter by `siteId`, `q`, and `lowStock`. |
| `PATCH` | `/api/inventory/:id` | Adjust stock. **Admin/manager only.** |
| `GET` | `/api/shipments` | Filter by `siteId` and optional `status`/`q`. |
| `GET` | `/api/shipments/:id` | Shipment detail. |
| `GET` | `/api/search` | Unified search across sites, trucks, forklifts, shipments, inventory, and docks. |
| `GET` | `/api/notifications` | Notifications for a site. |
| `PATCH` | `/api/notifications/:id/read` | Mark one notification read. |
| `POST` | `/api/notifications/read-all` | Mark all notifications read. |
| `GET` | `/api/activity` | Recent site activity. |

---

## Data and simulation

- `server/src/seed/seed.js` builds the demo dataset. Normal startup calls it **without** force and skips if sites already exist.
- `npm run seed` calls it with `force: true` — it **deletes all WareTrack collections first**, including users, then re-creates the demo data. Use it only when you want a clean slate.
- The simulation runs every 30 seconds when `SIMULATION` is not `false`. It:
  - advances shipment stages and occasionally marks a shipment delayed,
  - loads/unloads trucks at docks,
  - moves forklifts, drains/charges batteries, and updates speed/move counts,
  - writes activity entries and notifications,
  - emits `site:update` and `notification:new` events over Socket.IO.
- The client invalidates the relevant TanStack Query caches on socket events, so dashboards, inventory, and shipments stay in sync without a refresh.

---

## Scripts

Run from the repository root:

| Script | Description |
| --- | --- |
| `npm run dev` | Runs API and Vite client together. |
| `npm run dev:server` | API only (watch mode). |
| `npm run dev:client` | Vite client only. |
| `npm run build` | Type-check and build the client into `client/dist`. |
| `npm start` | Start the API in normal (non-watch) mode. |
| `npm run seed` | **Destructive** reset and re-seed of the database. |

The API can also be started directly from `server/` with `npm start`.

---

## Production notes

1. Set `NODE_ENV=production`, a real `MONGO_URI`, strong JWT secrets, and your deployed `CLIENT_URL` on the API host.
2. Build the client with `npm run build`.
3. Serve `client/dist` from a static host or CDN.
4. Reverse-proxy `/api` and `/socket.io` (WebSocket upgrade enabled) to the Express server.
5. Use HTTPS in production — refresh cookies are issued with `SameSite=None; Secure` there, while development uses `SameSite=Lax`.
6. Set `SIMULATION=false` if you do not want demo data changing in a production environment.

The repository does **not** commit secrets. `server/.env`, `node_modules`, and build output are gitignored.

---

## Design notes

- The 3D assets are built from primitive geometry in `client/src/scene/models.tsx` — no proprietary models or textures are used.
- The visual system uses a light "operations console" palette, a compact KPI strip, and a layered glass/panel treatment over the yard.
- Desktop uses a scene-first layout with a persistent inspector; below `lg`, the dashboard stacks and the inspector becomes a bottom sheet.
- All percentages, battery levels, and counts are rounded at the presentation layer to avoid long floating-point values.
