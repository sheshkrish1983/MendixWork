# Mendix Monitor Application

A robust monitoring system designed to proactively track Mendix application environments, specifically focusing on SSL certificate health and system availability. It provides real-time alerts to Microsoft Teams to prevent service interruptions due to certificate expirations.

## 🚀 Key Features

### Functional
- **Automated Certificate Tracking**: Monitors all configured Mendix environments for SSL certificate validity.
- **Proactive Alerting**: Automatically sends detailed Adaptive Card notifications to Microsoft Teams when certificates are within 30 days of expiration.
- **Dual-Verification Mechanism**:
    - **API-based**: Uses Mendix Deploy API v4 to retrieve internal environment metadata.
    - **Handshake Fallback**: Performs direct SSL handshakes against custom domains to ensure accuracy for cloud-hosted and specialized environments.
- **Actionable Alerts**: Teams messages include Application IDs, Environment Names, Hostnames, and exact Expiration Dates.
- **Dashboard Visualization**: (In Development) A centralized view of all monitored applications and their health status.

### Technical
- **Mendix API Integration**: Seamlessly interacts with Mendix Platform APIs using Personal Access Tokens (PAT).
- **Direct SSL Inspection**: Implements low-level Node.js `tls` handshake logic to verify certificates directly via network probes.
- **Microsoft Teams Integration**: Uses standard Incoming Webhooks with modern Adaptive Cards for rich, formatted alerting.
- **Cross-Environment Support**: Core logic works in both browser (Vite/React) and Node.js (automation scripts) environments.
- **Secured Configuration**: Centralized environment variable management via `.env`.

## 🛠️ Tech Stack
- **Framework**: [Vite](https://vitejs.dev/) + [React](https://react.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Runtime**: [Node.js](https://nodejs.org/) (for monitoring automation)
- **Styling**: Vanilla CSS (Premium Micro-interactions)
- **Alerting**: Microsoft Teams Webhooks (Adaptive Cards)

## 📋 Setup Instructions

### 1. Prerequisites
- Node.js (v18+)
- Mendix Personal Access Token (PAT)
- Microsoft Teams Incoming Webhook URL

### 2. Configuration
Create a `.env` file in the root directory (refer to `.env.example` if available):
```env
# Mendix API Credentials
VITE_MENDIX_PAT=your_mendix_pat_here

# Teams Alerting
TEAMS_WEBHOOK_URL=your_teams_webhook_url_here

# Optional: Email Backend
SMTP_HOST=smtp.siemens.com
SMTP_PORT=25
```

### 3. Installation
```bash
npm install
```

## 🏃 Running the Application

### Start the Dashboard (Development)
```bash
npm run dev
```

### Run the Monitoring Service (Automation)
To trigger a manual scan and alert check:
```bash
npx tsx src/TeamsWebhookStatus.ts
```
*Note: This script can be scheduled via Cron or Windows Task Scheduler for continuous monitoring.*

## 📁 Project Structure
- `src/MendixService.ts`: Core communication layer for Mendix APIs and SSL logic.
- `src/TeamsWebhookStatus.ts`: Alerting logic and Teams integration.
- `scripts/`: Utility scripts for environment scanning and API verification.
- `src/test/`: Unit and integration tests.

## 🛡️ Security
- Ensure `.env` is never committed to version control.
- Use a Mendix PAT with the minimum required scopes: `read_apps`, `read_deploy_api`.

---
© 2026 Mendix Productivity Tools - Siemens Digital Industries Software
