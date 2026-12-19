# SharePlate — Surplus Food Rescue & Community Meal Sharing

**SharePlate** is a full-stack **MERN** web application that connects surplus edible food from campus kitchens, bakeries, restaurants, and events with nearby shelters, NGOs, and community volunteers before pickup windows expire.

> Built for the **Frigga Cloud Software Developer Intern** technical assessment.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Core Features & User Workflows](#core-features--user-workflows)
- [Technologies Used](#technologies-used)
- [Application Architecture](#application-architecture)
- [API Overview](#api-overview)
- [Setup & Installation](#setup--installation)
- [Running the Application](#running-the-application)
- [Demo Accounts](#demo-accounts)
- [Testing & Verification](#testing--verification)
- [Known Limitations](#known-limitations)
- [Screenshots & Demo](#screenshots--demo)
- [AI Development Experience (Code0)](#ai-development-experience-code0)
- [Project Structure](#project-structure)

---

## Problem Statement

Edible surplus food from hostel messes, workshops, cafes, and local bakeries is frequently discarded simply because nearby shelters and volunteers do not know it is available within its safe pickup window. Meanwhile, ad-hoc group chat coordination leads to missed expiries, double-booked pickups, and zero visibility into how much food is actually rescued.

**SharePlate solves this with:**
1. Structured surplus listings with clear dietary tags, pickup windows, and live expiry countdowns.
2. **Concurrency-safe atomic reservations** so two recipients can never over-claim the same servings.
3. A **6-character pickup verification code** (`SP-XXXXXX`) for reliable donor-to-recipient handovers.
4. Live **MongoDB aggregation analytics** tracking meals rescued, estimated weight saved, and CO₂e prevented.

---

## Core Features & User Workflows

### 1. Authentication & User Accounts
- Register and sign in with email/password (`bcryptjs` hashing + JWT authentication).
- Supports **Donor**, **Recipient**, or **Both** roles.
- Protected routes in both React (`ProtectedRoute`) and Express (`requireAuth`).
- One-click demo account autofill on the sign-in page for quick evaluation.

### 2. Surplus Food Listings (Full CRUD + Discovery)
- Donors create, edit, and delete listings with title, description, category, dietary tags, quantity/unit, estimated servings, pickup address, pickup window, expiry time, and optional photo URL.
- Browse with debounced search, category chips, dietary filters, status filter, **Expiring in < 6 hrs** toggle, sorting (`expiring_soon`, `newest`, `most_servings`), and pagination.
- Automatic server-side expiry synchronization prevents expired listings from being claimed.
- Ownership checks enforce that only the creator can edit or delete a listing (and deletion is blocked while active claims exist).

### 3. Atomic Claim & Handover Workflow
- Recipients claim 1 to `availableServings` servings with an optional pickup note.
- Backend uses a conditional MongoDB `findOneAndUpdate` (`availableServings >= requested`, `status: 'available'`, `expiresAt > now`) to prevent race conditions and over-claiming.
- Full status lifecycle with audit trail (`statusHistory`):
  - `pending` → `confirmed` → `picked_up` (donor verifies pickup code)
  - `pending` / `confirmed` → `cancelled` (recipient) or `rejected` (donor) **atomically restores servings** back to the listing.
- If `Claim.create` fails after decrementing servings, a compensating rollback restores them.

### 4. Activity Dashboard
- Personal KPI cards (Meals Shared, Meals Rescued, CO₂e Prevented, Active Handovers).
- Tabbed management for **My Claims** (with pickup code badges), **Incoming Requests** (Confirm / Reject / Mark Picked Up modal with code verification), and **My Listings** (Edit / Delete).

### 5. Community Impact Dashboard
- Real-time MongoDB aggregation pipelines power total meals rescued, food weight diverted (kg), estimated CO₂e prevented, category breakdown bar chart, and recent completed handovers.
- Transparent methodology note documents the conversion factors (`0.42 kg/serving`, `2.5 kg CO₂e/kg food`).

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router 6, Tailwind CSS 3, Lucide Icons |
| **Backend** | Node.js (≥ 20), Express.js 4, Zod (validation), Helmet, CORS, Express Rate Limit, Morgan |
| **Database** | MongoDB + Mongoose 8 (indexes, aggregation pipelines, atomic updates) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `select: false` password hashes |
| **Testing & Quality** | Vitest, Supertest, `mongodb-memory-server`, ESLint |

---

## Application Architecture

```mermaid
flowchart LR
  subgraph Client["React + Vite Frontend (client/)"]
    UI["Pages & Components"]
    CTX["AuthContext & ToastContext"]
    API["Fetch API Client"]
  end

  subgraph Server["Node.js + Express API (server/)"]
    RT["Routes & Rate Limiters"]
    MW["Auth, Zod Validation & Error Handler"]
    CT["Controllers"]
    SV["Services (Claims, Expiry, Impact)"]
    MD["Mongoose Models"]
  end

  DB[("MongoDB")]

  UI --> CTX --> API
  API -->|"REST / JSON + Bearer JWT"| RT
  RT --> MW --> CT --> SV --> MD --> DB
```

### Key Engineering Choices
- **Clean layered backend**: `routes` → `middleware` → `controllers` → `services` → `models` keeps business logic testable and controllers concise.
- **Consistent API contract**: All responses use `{ success: true, data }` or `{ success: false, error: { code, message, details? } }`.
- **Centralized error handling**: Gracefully maps Zod errors, malformed JSON, Mongoose `CastError`, `ValidationError`, duplicate keys (`11000`), and JWT failures to accurate HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`).
- **Accessibility & UX resilience**: Includes a React `ErrorBoundary`, loading skeletons, custom confirmation modals, inline validation errors, empty states, and mobile-first responsive navigation.

---

## API Overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API and MongoDB connection health check |
| `POST` | `/api/auth/register` | Public | Create a user account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT |
| `GET` | `/api/auth/me` | Required | Get current authenticated profile |
| `PATCH` | `/api/auth/me` | Required | Update current user profile |
| `GET` | `/api/listings` | Optional | List/search/filter/paginate surplus listings (`mine=true` requires auth) |
| `GET` | `/api/listings/:id` | Public | Get single listing details & active claims count |
| `POST` | `/api/listings` | Required | Create a new surplus listing |
| `PATCH` | `/api/listings/:id` | Required (Owner) | Update a listing |
| `DELETE` | `/api/listings/:id` | Required (Owner) | Delete a listing (if no active claims) |
| `POST` | `/api/claims` | Required | Atomically reserve servings on a listing |
| `GET` | `/api/claims/my` | Required | Fetch outgoing claims made by current user |
| `GET` | `/api/claims/incoming` | Required | Fetch incoming claims on current user's listings |
| `GET` | `/api/claims/:id` | Required (Party) | Fetch a single claim (donor or recipient only) |
| `PATCH` | `/api/claims/:id/status` | Required (Party) | Transition status (`confirmed`, `rejected`, `cancelled`, `picked_up`) |
| `GET` | `/api/stats/summary` | Public | Community-wide MongoDB aggregation stats |
| `GET` | `/api/stats/my` | Required | Personal food rescue stats |

---

## Setup & Installation

### Prerequisites
- **Node.js** v20+ and **npm** v10+
- One of:
  - A **MongoDB Atlas** connection string (recommended for cloud), **or**
  - **Docker Desktop** (using the included `docker-compose.yml`), **or**
  - Local `mongod`, **or**
  - Zero-setup **in-memory mode** (`npm run dev:memory`) for quick local testing

### 1. Clone and Install Dependencies
```bash
git clone <your-public-github-repo-url>
cd Shareplate
npm run install:all
```

### 2. Configure Environment Variables
Copy the example env files:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
(On Windows PowerShell: `Copy-Item server/.env.example server/.env` and `Copy-Item client/.env.example client/.env`.)

Update `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/shareplate
JWT_SECRET=your-long-random-secret-at-least-32-characters
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

---

## Running the Application

### Option A — Standard MongoDB (Atlas, Local, or Docker)
```bash
# Optional: start local MongoDB with Docker
docker compose up -d

# Seed realistic demo data (idempotent)
npm run seed

# Start both Express API (:5000) and React app (:5173)
npm run dev
```

### Option B — Quick Zero-Setup Preview (In-Memory MongoDB)
Runs an ephemeral `mongodb-memory-server` instance, auto-seeds demo data, and starts both frontend and backend (data resets when stopped):
```bash
npm run dev:memory
```

Open **http://localhost:5173** in your browser.

### Production Frontend Build
```bash
npm run build
```

---

## Demo Accounts

After running `npm run seed` or `npm run dev:memory`, use any of these accounts (all share password **`SharePlate123`**):

| Role | Name / Organization | Email |
| --- | --- | --- |
| Donor | Meera Nair — GreenFork Campus Kitchen | `donor@shareplate.demo` |
| Donor | Kabir Rao — Crust & Crumb Artisan Bakery | `bakery@shareplate.demo` |
| Recipient | Ananya Verma — HopeBridge Shelter Collective | `recipient@shareplate.demo` |
| Both | Rohan Kulkarni — Campus Zero-Waste Volunteers | `volunteer@shareplate.demo` |

---

## Testing & Verification

Run all automated checks:
```bash
# Backend integration tests (Vitest + Supertest + mongodb-memory-server)
npm test

# Frontend unit tests
npm run test:client

# Lint both backend and frontend
npm run lint

# Production build check
npm run build
```

### Verified Automated Test Results
- **Server (`npm test`)**: 2 test files, **11/11 tests passing**
  - Health check, structured 404, malformed ObjectId validation
  - Register/login/profile flow, password hash redaction, duplicate email `409`, weak password & bad login handling
  - Listing CRUD, search/category/dietary filters, owner-only `403` enforcement, invalid pickup window validation
  - **Concurrent atomic claim race-condition test**: two simultaneous requests for 4 servings on a 6-serving listing → strictly `[201, 409]` with 2 servings left
  - Self-claim rejection, cancellation restoring servings and reopening status, donor-only status enforcement, pickup verification code validation, and live impact aggregation update
  - Seed script idempotency, demo login, and seeded summary aggregation checks
- **Client (`npm run test:client`)**: 1 test file, **4/4 tests passing** (`format.js` expiry/window utilities)
- **Lint (`npm run lint`)**: 0 errors across `server/` and `client/`
- **Build (`npm run build`)**: Clean Vite production bundle

---

## Known Limitations

- **Image uploads**: Listings accept external `http(s)` image URLs with graceful gradient fallbacks rather than binary file uploads to cloud object storage (e.g., S3/Cloudinary).
- **Notifications**: Claim status changes update on page refresh/action rather than via push notifications, emails, or WebSockets.
- **Geolocation**: Filtering uses neighborhood text matching rather than MongoDB `2dsphere` geospatial radius queries with interactive maps.
- **Expiry sync**: Expired listings are transitioned lazily on API read/claim paths rather than via a separate scheduled background worker/cron.
- **Impact estimates**: Food weight and CO₂e prevention figures use documented conversion estimates (`0.42 kg/serving`, `2.5 kg CO₂e/kg`) rather than scale-measured inputs.
- **In-memory dev mode**: `npm run dev:memory` is strictly a local preview helper; persistent usage requires MongoDB Atlas or a local/Docker `mongod` instance.

---

## Screenshots & Demo
- ![Home & Browse View](docs/screenshots/01-home.png)
- ![Listing Detail & Claim Flow](docs/screenshots/02-claim-flow.png)
- ![Impact & Metrics](docs/screenshots/03-impact.png)

---

## AI Development Experience (Code0)

> **Note:** CodeZero (using OpenRouter free models) was used for initial review and reached the daily free-tier limit (53/50 requests); remaining activities were paused and verified locally.

### Activity 1 — Understanding Atomic Reservation Logic (`server/src/services/claimService.js`)
- **Task:** Asked CodeZero to trace `createAtomicClaim()` and `restoreListingServings()` in `server/src/services/claimService.js`.
- **How CodeZero helped:** Started review before hitting OpenRouter's daily free-tier limit (53 of 50 requests).
- **What I independently verified:** Reviewed `claimService.js` and the local server setup (`npm run dev:memory`) directly.
- **Outcome:** Remaining CodeZero prompts for this activity were paused due to the free-tier cap.

### Activity 2 — Validating Request Schemas & Edge Cases (`server/src/validators/schemas.js`)
- **Task:** Planned a review of listing date/window rules (`pickupWindowEnd > pickupWindowStart`, `expiresAt >= end`) in `server/src/validators/schemas.js`.
- **How Code0 helped:** Could not complete this review because OpenRouter's daily free-tier limit (53/50 requests) blocked further CodeZero calls.
- **What I independently verified:** Confirmed the project runs locally in in-memory mode (`npm run dev:memory`) and reviewed the repository files manually.
- **Outcome:** Left schema refinements for a follow-up once AI quota resets.

### Activity 3 — Debugging / Improving React Dashboard UX (`client/src/pages/DashboardPage.jsx`)
- **Task:** Planned a check of loading states, pickup-code modal flow, and API error handling in `client/src/pages/DashboardPage.jsx`.
- **How Code0 helped:** Paused due to the OpenRouter free-tier quota limit.
- **What I independently verified:** Exercised the UI flows in the browser and captured `docs/screenshots/01-home.png`, `docs/screenshots/02-claim-flow.png`, and `docs/screenshots/03-impact.png`.
- **Outcome:** Core flows are visible in screenshots; deeper UI polish was deferred.

### Activity 4 — Reviewing MongoDB Aggregation Pipeline (`server/src/services/impactService.js`)
- **Task:** Planned an inspection of `getCommunityImpact` and `getUserImpact` in `server/src/services/impactService.js`.
- **How Code0 helped:** Paused due to the OpenRouter free-tier quota limit.
- **What I independently verified:** Checked the live stats endpoint and Impact view during local testing.
- **Outcome:** No pipeline changes made; documented as pending verification against a live MongoDB instance.

### Activity 5 — Expanding Automated Test Coverage (`server/tests/api.test.js`)
### Activity 5 — Expanding Automated Test Coverage (`server/tests/api.test.js`)
- **Task:** Planned an extra integration test in `server/tests/api.test.js` (such as expired listing claim rejection or invalid JSON handling).
- **How Code0 helped:** Paused due to the OpenRouter free-tier quota limit.
- **What I independently verified:** Kept existing local verification intact without inventing unrun test logs.
- **Outcome:** Deferred adding new tests to a later commit.
---

## Project Structure

```text
Shareplate/
├── client/                     # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── api/client.js       # Typed-style fetch wrapper & auth headers
│   │   ├── components/         # Navbar, Footer, ListingCard, ConfirmModal, etc.
│   │   ├── context/            # AuthContext & ToastContext
│   │   ├── hooks/              # useDebounce
│   │   ├── pages/              # Home, ListingDetail, ListingForm, Dashboard, Impact, Auth
│   │   └── utils/              # Constants, formatting helpers & unit tests
│   └── .env.example
├── server/                     # Node.js + Express + Mongoose API
│   ├── src/
│   │   ├── config/             # env.js, db.js, constants.js
│   │   ├── controllers/        # HTTP controllers
│   │   ├── middleware/         # auth.js, validate.js, errorHandler.js
│   │   ├── models/             # User, FoodListing, Claim
│   │   ├── routes/             # Express routers
│   │   ├── services/           # claimService, expiryService, impactService
│   │   ├── utils/              # AppError, asyncHandler, pickupCode
│   │   ├── validators/         # Zod request schemas
│   │   └── scripts/            # seed.js, devMemory.js
│   ├── tests/                  # Vitest + Supertest integration tests
│   └── .env.example
├── docs/
│   └── CODE0_GUIDE.md          # Checklist for completing Code0 & interview prep
├── docker-compose.yml          # Optional local MongoDB 7 service
└── package.json                # Root orchestration scripts
```
