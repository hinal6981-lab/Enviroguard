# EnviroGuard

**EnviroGuard** is an India-wide environmental monitoring and air-quality intelligence platform developed for **IBM Bob Challenge 9**. It helps users explore air-quality conditions, inspect regional pollution trends, compare locations, and manage threshold-based alerts across India through a single web interface.

Air-quality data across India is often spread across separate portals that mix modeled estimates with physical sensor readings or hide missing measurements. EnviroGuard addresses this by keeping modeled atmospheric data clearly separated from official monitoring-station observations, preserving original units and timestamps, and surfacing unavailable data honestly instead of fabricating values.

While the platform supports city-level searches and state-level filtering across all Indian States and Union Territories, actual monitoring-station availability depends on upstream public data providers.

## Key Features

- **Environmental Dashboard:** Displays modeled regional air-quality summaries (US AQI, PM2.5, and humidity), verified official station counts when synced, historical pollutant trends, and active model-based alerts.
- **Interactive Pollution Map:** Provides an India-wide map with city search, State/Union Territory filtering, AQI category filtering, and distinct markers separating regional model reference points from verified official monitoring stations.
- **Analytics & CSV Export:** Compares pollutant levels and historical trends (`24h`, `7d`, `30d`) across locations, summarizes hourly min/mean/max variations, generates factual data summaries, and exports reports to CSV.
- **Threshold Alerts:** Generates deduplicated, model-based alerts across four severity levels (`Critical`, `High`, `Moderate`, `Low`) with search, filtering, sorting, and customizable alert thresholds.
- **Monitoring Stations View:** Lists verified official monitoring stations persisted in Supabase alongside regional model reference points, with State/UT filtering and manual sync triggers for configured Edge Functions.
- **Authentication & Preferences:** Supports email/password sign-in, registration, and password reset via Supabase Auth, enabling signed-in users to sync profile details, workspace preferences, alert read/dismissed states, and custom thresholds across devices (with a local browser fallback when signed out).

## Data Sources

EnviroGuard separates modeled estimates from physical monitoring-station observations across its UI and data layer:

- **Open-Meteo Air Quality (CAMS) & Weather:** Provides modeled atmospheric estimates (`US AQI`, `PM2.5`, `PM10`, `NO2`, `SO2`, `CO`, `O3`, and relative humidity) as well as India-wide city geocoding. These are **modeled estimates**, not direct physical sensor measurements.
- **CPCB / data.gov.in:** Official Indian government monitoring-station dataset accessed server-side through a Supabase Edge Function. Provides station-observed pollutant measurements and `CPCB AQI` where reported.
- **OpenAQ API v3:** Independent open air-quality platform accessed server-side through a Supabase Edge Function. OpenAQ aggregates multiple monitoring sources and is tracked separately from CPCB stations.
- **OpenStreetMap:** Provides the base map tiles rendered in the interactive Leaflet map.
- **Supabase:** Provides PostgreSQL storage, Row Level Security (RLS), user authentication, and server-side Edge Functions for official station ingestion.

## Technology Stack

- **Frontend:** React, TypeScript, Vite, React Router
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Maps & Charts:** Leaflet, React-Leaflet, OpenStreetMap, Recharts
- **Backend, Database & Auth:** Supabase (PostgreSQL, Row Level Security, Supabase Auth, Deno Edge Functions)
- **Data Integrations:** Open-Meteo APIs (Air Quality, Weather, Geocoding), CPCB / data.gov.in API, OpenAQ API v3

## Regional Model Reference Points

EnviroGuard includes four preconfigured regional model reference points for baseline multi-region comparison and testing:

- **Vapi**
- **Ankleshwar**
- **Vatva**
- **Vadodara**

These coordinates are **regional model reference points** used to query Open-Meteo / CAMS estimates—they are **not** physical CPCB/GPCB monitoring stations, and they do not restrict EnviroGuard's India-wide search or station filtering capabilities.

## Getting Started

### Prerequisites

- **Node.js** and **npm**
- A **Supabase** project (optional for viewing public modeled data; required for authentication, cross-device sync, and official station ingestion)

### Installation & Local Commands

Clone the repository and install dependencies:

```powershell
git clone <your-repository-url>
cd Enviroguard
npm.cmd install
```

Run the application and verification scripts (use `npm` instead of `npm.cmd` on macOS/Linux):

```powershell
# Start the local development server
npm.cmd run dev

# Run ESLint
npm.cmd run lint

# Run TypeScript checks and build for production
npm.cmd run build

# Preview the production build locally
npm.cmd run preview
```

## Environment Configuration

Copy `.env.example` to `.env.local` for local frontend configuration. Never commit `.env` or `.env.local` files to version control.

### Client-Side Variables (`.env.local`)

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase public anon/publishable key (protected by RLS) |

If these variables are omitted, the public modeled views still run, while authentication and account syncing remain disabled.

### Server-Side Edge Function Secrets

Configure the following secrets inside **Supabase Dashboard → Edge Functions → Secrets** (never prefix them with `VITE_` or place them in frontend code):

| Secret | Purpose |
| --- | --- |
| `DATA_GOV_IN_API_KEY` | API key for fetching official CPCB / data.gov.in station records |
| `OPENAQ_API_KEY` | API key for fetching OpenAQ API v3 station records |
| `ALLOWED_ORIGIN` | Allowed frontend origin for Edge Function CORS (for example, `http://localhost:5173`) |

To enable database persistence and authentication, apply the SQL files in `supabase/migrations/` in order via the Supabase SQL Editor (see `supabase/README.md` for step-by-step instructions).

## Project Status and Limitations

- **Modeled vs. Station Data:** Modeled estimates from Open-Meteo (`US AQI`) and station observations from CPCB (`CPCB AQI`) or OpenAQ follow different methodologies and are not interchangeable. EnviroGuard does not manually calculate AQI from raw pollutant concentrations.
- **Alert Generation Scope:** Active alerts are currently generated from Open-Meteo / CAMS modeled readings (`Model-based alert`). Alert generation from synced official station observations is not yet implemented.
- **Data Coverage & Missing Values:** Nationwide physical station coverage depends on upstream CPCB and OpenAQ availability and deployed Edge Function secrets. Missing upstream values or unspecified units are preserved honestly rather than zero-filled or guessed.
- **No Physical IoT Hardware:** EnviroGuard does not connect directly to EnviroGuard-owned physical IoT sensors, hardware telemetry, or device maintenance workflows.
- **Notifications:** The notification toggle in Settings is persisted as a user preference in Supabase, but does not yet trigger Email/SMS delivery or filter in-app alerts.
- **Testing & Deployment:** Automated unit/integration tests and public hosting deployment are not yet configured in this repository; the application is currently verified locally.
