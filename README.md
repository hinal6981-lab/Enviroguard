# Fisheries-Coastal-Livelihood-Intelligence-Platform
# 🐟 Fisheries Intelligence Platform
## Challenge 16 – Fisheries & Coastal Livelihood Intelligence Platform
### Economic Development Domain

> **Powered by IBM Granite LLM · IBM Bob · IBM Cloud · React · Node.js · PostgreSQL**

---

## Overview

An Agentic AI platform for Gujarat coastal fishermen answering:

> *"When should I go fishing, where should I fish, how much fuel should I carry, and where should I sell my catch?"*

---

## Architecture

```
User
 ↓
Frontend (React + Vite + Tailwind · Port 5174)
 ↓
Backend API (Express + TypeScript · Port 4001)
 ↓
Master Orchestrator
 ↓
┌──────────────────────────────────────────────┐
│  Marine Weather Agent  │  Fishing Zone Agent  │
│  Market Price Agent    │  Fuel Optimization   │
│  Safety Alert Agent    │                      │
└──────────────────────────────────────────────┘
 ↓
IBM Granite LLM (ibm/granite-13b-instruct-v2)
 ↓
Final Recommendation
 ↓
PostgreSQL (Prisma ORM)
```

---

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### Database Setup
```sql
CREATE USER fisheries WITH PASSWORD 'fisheries_pass';
CREATE DATABASE fisheries OWNER fisheries;
```

### Install & Run
```bash
# Windows
setup.bat

# Or manually:
cd backend && npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts

cd ../frontend && npm install
```

### Start
```bash
# Terminal 1
start-backend.bat    # http://localhost:4001

# Terminal 2
start-frontend.bat   # http://localhost:5174
```

---

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Fisherman (Veraval) | raju@fisheries.demo | fisher123 |
| Fisherman (Diu) | bharat@fisheries.demo | fisher123 |
| Administrator | admin@fisheries.demo | admin123 |

---

## AI Agents

| Agent | Purpose | Data Source |
|-------|---------|-------------|
| **Marine Weather Agent** | Wind, waves, visibility, storm warnings | DEMO (IMD/INCOIS-ready) |
| **Fishing Zone Prediction Agent** | Catch history, sea temp, season patterns | DEMO/HISTORICAL/PREDICTED |
| **Market Price Agent** | Fish prices, demand, best market | DEMO (APMC-ready) |
| **Fuel Optimization Agent** | Distance, speed, duration calculation | CALCULATED |
| **Safety Alert Agent** | Danger monitoring, OVERRIDE capability | DEMO |
| **IBM Granite** | NL reasoning over all agent outputs | IBM watsonx |

### Safety Override Rule
> Safety Agent always overrides economic recommendations.  
> RED / Storm conditions → `TRIP BLOCKED — SAFETY RISK`

---

## Demo Scenarios

### Scenario 1 — Safety Override
Zone D has very high profit potential, but a storm warning is active.  
→ **Result: TRIP BLOCKED — SAFETY RISK**

### Scenario 2 — Profit Optimization
Zone A has higher gross revenue. Zone B has lower fuel cost.  
→ **Result: Zone B selected (better NET income)**

---

## UI Pages

1. **Dashboard** — Real-time AI summary, safety status, key metrics
2. **AI Fishing Assistant** — Chat with IBM Granite (NL queries)
3. **Marine Weather** — Zone-by-zone weather analysis
4. **Fishing Zones Map** — Interactive Leaflet map (Gujarat coast)
5. **Trip Planner** — Full AI-powered trip planning form
6. **Market Intelligence** — Prices, demand, trends by market
7. **Fuel Optimizer** — Fuel calculator with breakdown
8. **Safety & Alerts** — Live safety status + demo scenarios
9. **Trip History** — Past trips, revenue, catch stats
10. **Agent Monitoring** — Orchestrator pipeline view + AI query log

---

## IBM Granite Integration

Set environment variables to enable real IBM Granite:
```bash
IBM_WATSONX_API_KEY=your_api_key
IBM_WATSONX_PROJECT_ID=your_project_id
IBM_WATSONX_URL=https://us-south.ml.cloud.ibm.com
IBM_GRANITE_MODEL_ID=ibm/granite-13b-instruct-v2
```

Without API key → automatic fallback to **RULE_BASED_DEMO** mode.

---

## Data Disclaimer

> ⚠️ **ALL DATA IS DEMO/SIMULATED**  
> Weather data is NOT from IMD or INCOIS.  
> Fish prices are NOT from APMC or mandi systems.  
> Zone predictions are NOT from satellite or ocean sensors.  
> The system is architected to connect real APIs in production.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Leaflet, Recharts, Zustand
- **Backend**: Node.js, Express, TypeScript, Prisma ORM
- **Database**: PostgreSQL
- **AI**: IBM Granite LLM via IBM watsonx.ai
- **Map**: OpenStreetMap + Leaflet
- **Platform**: IBM Bob, IBM Cloud-ready

---

*Built for Challenge 16 – Economic Development | Gujarat Fisheries Intelligence*

# Team members:
1) Hinal Patel
2) Hitaishi Alwani
3) Jiya Pathak
4) Pruthvi Patel
