# Mendix App Monitor

Real-time portfolio monitoring dashboard for Mendix applications deployed on Siemens Private Cloud. Tracks application health, environment status, deployed runtime versions, and package details across your entire Mendix landscape.

Two delivery modes: an **interactive React dashboard** for daily use, and a **headless Node.js script** that sends a weekly HTML status report to stakeholders via email.

## Key Features

### Dashboard (Frontend)
- **Owner-grouped card layout** — apps organized by technical contact with count badges
- **Per-environment details** — runtime version, deployed package (.mda filename), resource plan (M21, L21, etc.)
- **Multi-select filters** — filter by status, cloud provider, Mendix version; text search by name or ID
- **App detail modal** — click any card for full provisioning status and Management Console link
- **Stats tiles** — total apps, healthy, warning, critical counts at a glance
- **Progressive loading** — app list renders immediately, environment details fill in via background enrichment

### Alerting
- **Email alerts** — SMTP-based notifications with detailed HTML body, gated by `EMAIL_ENABLED` flag
- **Teams webhook** — Adaptive Card certificate expiry alerts to Microsoft Teams, gated by `TEAMS_ENABLED` flag
- **Certificate monitoring** — three-layer check: API certificates, custom domain certs, direct SSL handshake

### Headless Monitor
- **Weekly email report** — stakeholder-ready HTML with KPI summary and owner-grouped environment tables
- **Ad-hoc trigger** — `node run.mjs` for on-demand runs with local HTML preview
- **Zero dependencies on frontend** — standalone Node.js ESM, 3 packages, no build step
- **Windows Task Scheduler ready** — deploy to a server and schedule weekly runs

## Tech Stack

| Category | Technology |
|----------|-----------|
| Frontend | React 19 + TypeScript + Vite 7 |
| Animations | Framer Motion |
| Icons | Lucide React |
| HTTP | axios |
| Email Server | Express 5 + nodemailer |
| Testing | Vitest + Testing Library (28 tests) |
| Headless | Node.js ESM (axios, nodemailer, dotenv) |

## Mendix API Integration

| API | Base URL | Used For |
|-----|----------|----------|
| Deploy API v4 | `deploy.mendix.com/api/v4` | App list (paginated), certificates, custom domains |
| Cloud API v3 | `cloud.home.mendix.com/api/v3` | Per-environment package data (runtimeVersion, fileName, plan) |

All calls authenticate with `Authorization: MxToken {PAT}`. The Deploy API returns a maximum of 50 apps per PAT token.

## Setup

### Prerequisites
- Node.js 18+
- Mendix Personal Access Token (PAT) with Deploy API permissions

### Configuration

Create a `.env` file in the root:

```env
# Mendix API
VITE_MENDIX_PAT=your_mendix_pat_here

# SMTP (for email alerts)
SMTP_HOST=smtp.siemens.com
SMTP_PORT=25
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
SMTP_FROM=sender@siemens.com
EMAIL_ENABLED=N
DEV_TEAM_EMAIL=recipient@siemens.com

# Teams Webhook (for certificate alerts)
TEAMS_ENABLED=N
TEAMS_WEBHOOK_URL=your_teams_webhook_url

# Dashboard
VITE_AUTO_REFRESH_ENABLED=false
VITE_DATA_REFRESH_INTERVAL=300000
VITE_EMAIL_BACKEND_URL=http://localhost:3001/api/send-email
VITE_ALERT_RECIPIENT=recipient@siemens.com
```

### Install & Run

```bash
# Install dependencies
npm install

# Start the dashboard (dev server on port 5173)
npm run dev

# Start the email backend (port 3001, required for email alerts)
node server.cjs

# Run Teams certificate monitor
npm run monitor:teams

# Run tests
npm test
```

## Headless Monitor (Weekly Email)

A standalone sub-project in `headless/` for scheduled, unattended email reports. No frontend needed.

```bash
cd headless
npm install

# Edit .env with PAT, SMTP creds, and EMAIL_RECIPIENTS

# Test run (saves report_preview.html + sends email)
node run.mjs

# Scheduled run (for Task Scheduler)
node monitor.mjs
```

**Windows Task Scheduler setup:** Program: `node`, Arguments: `monitor.mjs`, Start in: `C:\Services\MendixMonitor`. Schedule weekly on Monday at 08:00. See `headless/SETUP.md` for full deployment guide.

## Project Structure

```
MonitorApp/
├── src/
│   ├── App.tsx                  # Dashboard UI (805 lines)
│   ├── MendixService.ts         # Mendix API service layer
│   ├── TeamsWebhookStatus.ts    # CLI: certificate monitoring + Teams alerts
│   ├── EmailService.ts          # Frontend email client
│   ├── types.ts                 # MendixApp TypeScript interface
│   ├── main.tsx                 # React entry point
│   ├── index.css                # Global styles
│   └── test/                    # 28 tests (Vitest + Testing Library)
├── headless/
│   ├── monitor.mjs              # Headless: fetch apps, build report, send email
│   ├── run.mjs                  # Ad-hoc trigger with HTML preview
│   ├── .env                     # Headless config
│   ├── package.json             # 3 deps: axios, nodemailer, dotenv
│   └── SETUP.md                 # Windows server deployment guide
├── scripts/                     # CLI utilities for API exploration
├── docs/
│   └── MonitorApp_Documentation.html  # Full techno-functional docs
├── server.cjs                   # Express email server (port 3001)
├── vite.config.ts               # Vite config with 4 API reverse proxies
├── .env                         # Configuration
└── package.json
```

## Documentation

Open `docs/MonitorApp_Documentation.html` in a browser for the full techno-functional documentation with interactive navigation covering architecture, data flow, API reference, environment variables, and deployment guides.

## Security

- `.env` files contain credentials and must never be committed to version control
- Use a Mendix PAT with minimum required scopes
- SMTP credentials are used only server-side (Express backend or headless script)
- Email and Teams alerts are disabled by default (`EMAIL_ENABLED=N`, `TEAMS_ENABLED=N`)

---

Mendix App Monitor - Siemens Digital Industries Software
