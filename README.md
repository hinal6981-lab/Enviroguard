# EnviroGuard

EnviroGuard is an environmental monitoring platform built to track air quality, trends, factual insights, reports, and threshold alerts across **all Indian States and Union Territories**.

## Data Source Transparency

All mock and simulated demo datasets have been removed from the application UI.

| Route | Data Source | Notes |
| --- | --- | --- |
| `/` Dashboard | **Open-Meteo / CAMS Model** & **Open-Meteo Weather** + **Supabase** | Live modeled estimates across 4 default regional reference points, plus verified official station count once synced. |
| `/map` Pollution Map | **Open-Meteo Geocoding & CAMS Model** + **OpenStreetMap** + **Supabase** | Search any city/town across India (`countryCode=IN`), filter by all 28 States & 8 UTs, and view official station pins separately from circular model points. |
| `/analytics` Analytics | **Open-Meteo / CAMS Model** | Multi-region pollutant overview (`US AQI`, `PM2.5`, `PM10`, `NO2`, `SO2`, `CO`, `O3`, `Humidity`), Recharts trend comparison (`24h` / `7d` / `30d`), bar comparison, min/mean/max variation table, factual insights, and CSV report export. |
| `/alerts` Alerts | Derived from **Open-Meteo / CAMS Model** readings + **Supabase** | 4-severity (`Critical`/`High`/`Moderate`/`Low`) threshold alerts labeled **`Model-based alert`**, filters, search, sort, details modal, and cross-device synced read/unread/dismiss & custom thresholds when signed in (local browser fallback when signed out). |
| `/sensors` Sensor Management | Regional reference points + Supabase official stations | Lists the 4 **model reference points** separately from verified official CPCB/OpenAQ monitoring stations; physical IoT hardware/connectivity features remain out of scope. |
| `/settings` Settings | Protected by Supabase Auth (`ProtectedRoute`) | Authenticated profile (`public.profiles`), default analytics regions/timeframe & notification preferences (`public.user_preferences`), all protected by RLS. |
| `/login`, `/register`, `/reset-password` | Supabase Auth | Email/password sign-in, registration, password reset, and persistent session handling. |

> **Official government stations (Phase 6):** Both **data.gov.in / CPCB** (`3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`) and **OpenAQ API v3** require private API keys and must be proxied server-side (e.g., Supabase Edge Functions). Private keys are never placed in `VITE_` variables or browser code.

## Tech Stack

**Currently installed:**
- **Frontend:** React 19, TypeScript, Vite 8
- **Routing:** React Router DOM
- **Maps:** Leaflet + React-Leaflet + OpenStreetMap tiles
- **Charts:** Recharts
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) with `@theme` design tokens
- **Icons:** Lucide React
- **Linting:** ESLint 10 with TypeScript & React Hooks plugins

## Project Structure

```text
Enviroguard/
├── public/                    # Static public assets (favicon.svg)
├── src/
│   ├── app/
│   │   ├── layouts/           # AppShell, Sidebar, Topbar, navigation config
│   │   └── router.tsx         # React Router configuration
│   ├── components/
│   │   └── ui/                # Reusable UI primitives
│   ├── features/
│   │   ├── alerts/            # Threshold alerts derived from retrieved data
│   │   ├── analytics/         # Filters, overview, Recharts comparison, insights, CSV export
│   │   │   ├── components/
│   │   │   └── utils/
│   │   ├── dashboard/         # Overview metrics, chart, regions & alerts
│   │   ├── errors/            # 404 Not Found page
│   │   ├── map/               # Interactive Leaflet + OpenStreetMap map
│   │   ├── sensors/           # Honest empty state awaiting Phase 6 stations
│   │   └── settings/          # Read-only active config & thresholds
│   ├── hooks/                 # useAirQualitySnapshot, useAirQualityHistory, useMultiRegionHistory
│   ├── services/
│   │   └── airQuality/        # Provider layer, alertRules, cache, US EPA scale
│   │       └── providers/     # openMeteoProvider (active), cpcbProvider & openAqProvider (Phase 6 stubs)
│   ├── lib/                   # Shared utilities (cn, statusStyles)
│   ├── types/                 # Shared TypeScript interfaces
│   ├── App.tsx                # Renders RouterProvider
│   ├── index.css              # Tailwind v4 + Leaflet CSS + @theme tokens
│   └── main.tsx               # App entry point
├── .env.example               # Placeholder env vars (server-only notes for API keys)
├── index.html                 # HTML entry with EnviroGuard branding
├── tsconfig.app.json          # Strict TypeScript config with @/* alias
└── vite.config.ts             # Vite config with React, Tailwind v4, and @/* alias
```

## Getting Started (Windows PowerShell)

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
```

## Development Status

- [x] **Phase 1:** Foundation, folder structure, Tailwind CSS v4 design tokens, responsive mobile drawer
- [x] **Phase 2:** Multi-page navigation & routing (`react-router-dom`)
- [x] **Phase 3:** Live Open-Meteo / CAMS integration, interactive Leaflet map, Recharts trends, all mock/demo data removed, threshold-based `Model-based alert` engine
- [x] **Phase 4:** Advanced Analytics (multi-region trend comparison, location bar comparison, hourly variation summary, factual insights & CSV report export)
- [x] **Phase 5:** Alerts Management (4 severities, dedup, filters, search, sort, details modal, local read/dismiss, validated custom thresholds) & Sensor Management (regional reference points + Phase 6 integration status)
- [x] **Phase 6:** Supabase Backend & Official Station Integration
  - [x] **6A:** Supabase client, migrations `0001`–`0004`, RLS & least-privilege grants
  - [x] **6B:** Authentication (`/login`, `/register`, `/reset-password`, `AuthProvider`, `ProtectedRoute`, RLS profile updates)
  - [x] **6C:** Edge Function proxies for CPCB / OpenAQ v3 & official station markers/layer (ready to deploy with server secrets)
  - [x] **6D:** Cross-device persistence for alerts, thresholds & user preferences
- [ ] **Phase 7:** Authentication, testing (Vitest) & deployment
