# WareTrack Logistics — 3D Warehouse Management System

A full-stack 3D freight landing experience and interactive warehouse operations console. WareTrack combines a scroll-driven 3D freight showcase at `/` with an authenticated Three.js warehouse yard console at `/app`, complete with inventory, shipment, site, notification, and activity workflows backed by an Express + Socket.IO API and an in-memory simulation engine.

![Client](https://img.shields.io/badge/client-React%2018%20%2B%20TypeScript-0ea5e9) ![3D](https://img.shields.io/badge/3D-Three.js%20%2B%20R3F-2563eb) ![Server](https://img.shields.io/badge/server-Express%20%2B%20Socket.IO-059669) ![Store](https://img.shields.io/badge/store-In--Memory-6366f1)

---

## Live Deployment

| Service | Host | URL |
| --- | --- | --- |
| **Frontend (Web App)** | Vercel | <https://3d-warehouse-app-topaz.vercel.app/> |
| **Backend (API & Socket.IO)** | Render | <https://threed-warehouse-app.onrender.com/> |
| **API Health Check** | Render | <https://threed-warehouse-app.onrender.com/api/health> |

---

## Highlights

- **3D Freight Landing Site (`/`)** — full-screen, scroll-driven Three.js logistics journey (`NordFreightPage` / `client/public/nordfreight`) with interactive hotspots, European route map, shipment tracking demo, and language switcher, cleanly isolated from the operations console.
- **Scene-First 3D Operations Yard (`/app`)** — unobstructed full-bleed isometric Three.js yard on desktop with animated trucks, gate barriers, forklifts, charger bay, expanded staged pallets, floating selection labels, and focus mode; click any asset or the floating **Inspector** button to open the contextual `InspectorPanel`.
- **Live Operations HUD** — top-left KPI strip with SVG sparklines, bottom-left active `ShipmentPanel` milestone stepper, vertical `SceneToolbar` (zoom, reset, labels, focus mode), and a responsive mobile layout with `OpsPanel` and a bottom-sheet inspector.
- **Inventory Management (`/app/inventory`)** — searchable SKU ledger, category/zone breakdown, low-stock filters, stock adjustments (`admin` / `manager` only), and CSV export.
- **Shipment Queue (`/app/shipments`)** — status filters, priority badges, multi-stage timelines, search, CSV export, and one-click "Locate in 3D yard" hand-off.
- **Multi-Site Network (`/app/sites`)** — facility comparison cards across **5 seeded warehouse hubs** with capacity bars, dock counts, on-time delivery stats, and instant site switching.
- **Zero-Database Backend** — runs on a fast, built-in pure-JS in-memory data store (`server/src/store/memory.js`) with zero external database setup required.
- **Authentication & Security** — JWT access tokens kept in memory, rotating hashed HttpOnly refresh cookies (`wt_refresh`), bcrypt password hashing, Zod validation, Helmet, CORS allow-listing, and rate limiting.
- **Realtime Yard Simulation** — server-side tick every **25 seconds** advances trucks, docks, forklifts, batteries, shipments, activities, and notifications over Socket.IO.
- **Command Palette** — press `/` or `Ctrl/Cmd + K` to search sites, trucks, forklifts, shipments, SKUs, and docks and jump directly to them in the 3D scene.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Client | React 18, TypeScript, Vite, Tailwind CSS, Radix UI primitives |
| 3D | Three.js, React Three Fiber, Drei |
| Data Fetching | TanStack Query |
| Client State | Zustand |
| Charts / Notifications | Custom SVG sparklines, CSS animations, Sonner |
| Server | Node.js (>=20), Express, Socket.IO |
| Data Store | Built-in in-memory store (`server/src/store/memory.js`, no external DB) |
| Auth | JWT access tokens + rotating, hashed refresh tokens in HttpOnly cookies |

---

## Quick Start (Local Development)

### Prerequisites

- **Node.js 20+**
- **npm 10+**

### 1. Install dependencies

```bash
npm install
```

This installs both npm workspaces (`client` and `server`).

### 2. Configure environment variables

Create or review `server/.env` and `client/.env`:

```env
# server/.env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_ACCESS_SECRET=dev-access-secret-change-this
JWT_REFRESH_SECRET=dev-refresh-secret-change-this
ACCESS_TOKEN_TTL=1h
REFRESH_TOKEN_TTL=7d
SIMULATION=true
```

```env
# client/.env
VITE_API_URL=http://localhost:5000
# Optional override if Socket.IO runs on a different origin:
# VITE_SOCKET_URL=http://localhost:5000
```

> Both `VITE_API_URL` and `VITE_SOCKET_URL` are normalized automatically — `VITE_API_URL` works whether or not `/api` is appended, and `client/src/lib/socket.ts` automatically derives the Socket.IO origin from `VITE_API_URL` when `VITE_SOCKET_URL` is unset. Leave `VITE_API_URL` blank to use Vite's local `/api` proxy.

### 3. Run locally

```bash
npm run dev
```

- **Landing / Client:** <http://localhost:5173>
- **Operations Console:** <http://localhost:5173/app>
- **API Root / Health:** <http://localhost:5000/> · <http://localhost:5000/api/health>

### 4. Build for production

```bash
npm run build
```

- Client production bundle is written to `client/dist`.
- Server build check (`npm run build --workspace server`) runs `node --check src/index.js`.

---

## Demo Accounts

The in-memory seed populates three demo users and one-click sign-in buttons on `/login`:

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| Administrator | Maya Chen | `admin@waretrack.demo` | `Admin123!` |
| Manager | Alex Chen | `manager@waretrack.demo` | `Demo1234!` |
| Operator | Sam Haddad | `operator@waretrack.demo` | `Demo1234!` |

- **Administrator / Manager** can adjust inventory stock levels.
- **Operator** has read-only inventory access.
- Newly registered accounts via `/register` receive the `operator` role.

Startup seeding populates **5 warehouse sites**, **24 docks**, **21 trucks**, **15 forklifts**, **60 inventory items**, **20 shipments**, **13 activity entries**, and **7 notifications**.

---

## Environment Variables

### Server (`server/.env` / Render Environment)

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Standard Node environment (`production` enforces `Secure; SameSite=None` refresh cookies). |
| `PORT` | `5000` | API and Socket.IO port (set automatically by Render). |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated (e.g. `https://3d-warehouse-app-topaz.vercel.app`). |
| `JWT_ACCESS_SECRET` | dev fallback | Access JWT signing secret. Set a strong secret in production. |
| `JWT_REFRESH_SECRET` | dev fallback | Refresh JWT signing secret. Set a strong secret in production. |
| `ACCESS_TOKEN_TTL` | `1h` | Access token lifetime. |
| `REFRESH_TOKEN_TTL` | `7d` | Refresh token and `wt_refresh` cookie lifetime (`s`, `m`, `h`, `d`). |
| `SIMULATION` | `true` | Set to `false` to disable the 25-second live yard simulation. |

### Client (`client/.env` / Vercel Environment)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `''` (uses `/api` proxy) | Backend URL (e.g. `https://threed-warehouse-app.onrender.com`). |
| `VITE_SOCKET_URL` | derived from `VITE_API_URL` | Optional explicit Socket.IO server origin. |

---

## App Routes

| Route | Description |
| --- | --- |
| `/` | Public scroll-driven 3D freight landing site (`NordFreightPage`). |
| `/login`, `/register` | Public auth pages with one-click demo sign-in. |
| `/app` | Scene-first 3D warehouse yard, KPI cards, active shipment stepper, vertical toolbar, and contextual inspector. |
| `/app/inventory` | Stock ledger with search, category/low-stock filters, stock adjustments, and CSV export. |
| `/app/shipments` | Shipment queue with status filters, timelines, and yard hand-off. |
| `/app/sites` | Network overview across all 5 warehouse sites. |
| `/app/settings` | User profile, password management, 3D scene preferences, and API status. |

*(Legacy `/inventory`, `/shipments`, `/sites`, and `/settings` paths automatically redirect under `/app/*`.)*

### 3D Controls

- **Orbit:** drag
- **Zoom:** scroll, pinch, or toolbar `+`/`-`
- **Inspect:** click any truck, forklift, dock, charger, pallet, or warehouse building (or open via the **Inspector** button)
- **Focus Mode:** expand the yard from the vertical toolbar (`Esc` exits)
- **Command Palette:** `/` or `Ctrl/Cmd + K`

---

## Project Structure

```text
3d-Warehouse-App/
├── client/
│   ├── public/nordfreight/    # Embedded 3D scroll-driven landing site assets
│   ├── src/
│   │   ├── components/        # Layout shell, dashboard HUD panels, UI primitives
│   │   ├── hooks/             # TanStack queries, Socket.IO realtime, clock, media query
│   │   ├── lib/               # Normalized API client, Socket.IO client, CSV & formatting
│   │   ├── pages/             # NordFreightPage (/), DashboardPage (/app), Inventory, Shipments, Sites, Settings, Auth
│   │   ├── scene/             # Procedural Three.js models, yard layout, camera rig, selection rings
│   │   ├── stores/            # Zustand auth, site, scene, and UI stores
│   │   ├── App.tsx            # Routing, AuthBootstrap, Toaster
│   │   └── types.ts
│   ├── .env                   # Client backend URL config (gitignored)
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── config/            # Env cleaner/loader + in-memory DB lifecycle
│   │   ├── middleware/        # JWT auth guard, Zod validation, error handling
│   │   ├── realtime/          # Socket.IO server + 25s yard simulation tick
│   │   ├── routes/            # auth, sites, inventory, shipments, search, notifications, activity
│   │   ├── seed/              # Demo dataset builder (5 sites, 60 SKUs, 20 shipments)
│   │   ├── store/             # Pure-JS in-memory store & serializers
│   │   ├── utils/             # Token signing/cookies, asyncHandler
│   │   ├── app.js             # Express setup, /, /favicon.ico, /api/health, API routes
│   │   └── index.js
│   ├── .env                   # Server env config (gitignored)
│   └── package.json
├── package.json               # npm workspaces + root scripts
└── README.md
```

---

## API Overview

`GET /` and `GET /api/health` are public liveness endpoints (`GET /favicon.ico` returns `204`). All routes below except `/api/auth/*` require `Authorization: Bearer <access-token>`.

| Method | Endpoint | Notes |
| --- | --- | --- |
| `GET` | `/` | Root status JSON (`{ status: "ok", service: "waretrack-api", health: "/api/health" }`). |
| `GET` | `/api/health` | Liveness probe. |
| `POST` | `/api/auth/register` | Create an operator account. |
| `POST` | `/api/auth/login` | Returns access token and sets HttpOnly `wt_refresh` cookie. |
| `POST` | `/api/auth/refresh` | Rotates the refresh token. |
| `POST` | `/api/auth/logout` | Revokes the refresh token and clears the cookie. |
| `GET` | `/api/auth/me` | Current user profile. |
| `PATCH` | `/api/auth/me` | Update name, title, and avatar color. |
| `PATCH` | `/api/auth/password` | Change password and rotate session. |
| `GET` | `/api/sites` | Site list with capacity, dock, and truck counts. |
| `GET` | `/api/sites/:id` | Single site. |
| `GET` | `/api/sites/:id/overview` | Full yard payload: site, summary, docks, trucks, forklifts, inventory, shipments, trends, activity. |
| `GET` | `/api/inventory` | Filter by `siteId`, `category`, `q`, and `lowStock`. |
| `PATCH` | `/api/inventory/:id` | Adjust stock (`admin` / `manager` only). |
| `GET` | `/api/shipments` | Filter by `siteId`, `status`, and `q`. |
| `GET` | `/api/shipments/:id` | Shipment detail. |
| `GET` | `/api/search` | Unified search across sites, trucks, forklifts, shipments, inventory, and docks. |
| `GET` | `/api/notifications` | Notifications for a site. |
| `POST` | `/api/notifications/read-all` | Mark all notifications read. |
| `PATCH` | `/api/notifications/:id/read` | Mark one notification read. |
| `GET` | `/api/activity` | Recent site activity. |

---

## Scripts

Run from the repository root:

| Script | Description |
| --- | --- |
| `npm run dev` | Runs API and Vite client together. |
| `npm run dev:server` | API only (`node --watch-path=src src/index.js`). |
| `npm run dev:client` | Vite client only. |
| `npm run build` | Type-check and build the client into `client/dist`. |
| `npm run build --workspace server` | Verify server entry syntax (`node --check src/index.js`). |
| `npm start` | Start the API server (`node src/index.js`). |
| `npm run seed` | Run standalone seed verification against the in-memory store. |

---

## Deployment Architecture (Vercel + Render)

- **Backend (Render Web Service — Root Directory: `server`):**
  - **Build Command:** `npm install && npm run build`
  - **Start Command:** `npm start`
  - **Environment Variables:** `NODE_ENV=production`, `CLIENT_URL=https://3d-warehouse-app-topaz.vercel.app`, strong `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`, optional `SIMULATION=true`.
- **Frontend (Vercel — Root Directory: `client`):**
  - **Build Command:** `npm run build`
  - **Output Directory:** `dist`
  - **Environment Variables:** `VITE_API_URL=https://threed-warehouse-app.onrender.com`
- **State Note:** Because data is stored in memory, user registrations, inventory adjustments, and simulation progress reset whenever the Render instance restarts or sleeps.
