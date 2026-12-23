# EnviroGuard

EnviroGuard is an environmental monitoring and air-quality intelligence platform built to track air quality, pollution trends, interactive maps, environmental analytics, reports, and threshold-based alerts across **all Indian States and Union Territories**. 

## Key Features
- **Environmental Dashboard:** Displays modeled regional air-quality summaries (US AQI, PM2.5, and humidity), verified official station counts when synced, historical pollutant trends, and active model-based alerts.
- **Interactive Pollution Map:** Provides an India-wide map with city search, State/Union Territory filtering, AQI category filtering, and distinct markers separating regional model reference points from verified official monitoring stations.
- **Analytics & CSV Export:** Compares pollutant levels and historical trends (`24h`, `7d`, `30d`) across locations, summarizes hourly min/mean/max variations, generates factual data summaries, and exports reports to CSV.
- **Threshold Alerts:** Generates deduplicated, model-based alerts across four severity levels (`Critical`, `High`, `Moderate`, `Low`) with search, filtering, sorting, and customizable alert thresholds.
- **Monitoring Stations View:** Lists verified official monitoring stations persisted in Supabase alongside regional model reference points, with State/UT filtering and manual sync triggers for configured Edge Functions.
- **Authentication & Preferences:** Supports email/password sign-in, registration, and password reset via Supabase Auth, enabling signed-in users to sync profile details, workspace preferences, alert read/dismissed states, and custom thresholds across devices (with a local browser fallback when signed out).

## Data Source Transparency

| Route | Data Source | Notes |
| --- | --- | --- |
| `/` Dashboard | **Open-Meteo / CAMS Model** & **Open-Meteo Weather** + **Supabase** | Live modeled estimates across 4 default regional reference points, plus verified official station count once synced. |
| `/map` Pollution Map | **Open-Meteo Geocoding & CAMS Model** + **OpenStreetMap** + **Supabase** | Search any city/town across India (`countryCode=IN`), filter by all 28 States & 8 UTs, and view official station pins separately from circular model points. |
| `/analytics` Analytics | **Open-Meteo / CAMS Model** | Multi-region pollutant overview (`US AQI`, `PM2.5`, `PM10`, `NO2`, `SO2`, `CO`, `O3`, `Humidity`), Recharts trend comparison (`24h` / `7d` / `30d`), bar comparison, min/mean/max variation table, factual insights, and CSV report export. |
| `/alerts` Alerts | Derived from **Open-Meteo / CAMS Model** readings + **Supabase** | 4-severity (`Critical`/`High`/`Moderate`/`Low`) threshold alerts labeled **`Model-based alert`**, filters, search, sort, details modal, and cross-device synced read/unread/dismiss & custom thresholds when signed in (local browser fallback when signed out). |
| `/sensors` Sensor Management | Regional reference points + Supabase official stations | Lists the 4 **model reference points** separately from verified official CPCB/OpenAQ monitoring stations; physical IoT hardware/connectivity features remain out of scope. |
| `/settings` Settings | Protected by Supabase Auth (`ProtectedRoute`) | Authenticated profile (`public.profiles`), default analytics regions/timeframe & notification preferences (`public.user_preferences`), all protected by RLS. |
| `/login`, `/register`, `/reset-password` | Supabase Auth | Email/password sign-in, registration, password reset, and persistent session handling. |

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Routing:** React Router DOM
- **Maps:** Leaflet + React-Leaflet + OpenStreetMap tiles
- **Charts:** Recharts
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) with `@theme` design tokens
- **Icons:** Lucide React
- **Linting:** ESLint 10 with TypeScript & React Hooks plugins
- **Backend, Database & Auth:** Supabase (PostgreSQL, Row Level Security, Supabase Auth, Deno Edge Functions)
- **Data Integrations:** Open-Meteo APIs (Air Quality, Weather, Geocoding), CPCB / data.gov.in API, OpenAQ API v3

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
