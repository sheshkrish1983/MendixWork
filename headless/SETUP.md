# Mendix Headless Monitor — Setup Guide

A minimal Node.js script that fetches all Mendix app data and sends a weekly HTML status report via email. No frontend, no build step — runs directly with `node monitor.mjs`.

---

## Prerequisites

- **Node.js 18+** installed on the Windows server
- Network access to `deploy.mendix.com` and `cloud.home.mendix.com`
- SMTP relay access (e.g., `smtp.siemens.com:25`)

---

## 1. Deploy the files

Copy the entire `headless/` folder to the target server. For example:

```
C:\Services\MendixMonitor\
├── .env
├── package.json
├── monitor.mjs
```

## 2. Install dependencies

Open a Command Prompt in the folder and run:

```cmd
cd C:\Services\MendixMonitor
npm install
```

This installs only 3 packages: `axios`, `nodemailer`, `dotenv`.

## 3. Configure `.env`

Edit `.env` with your values:

```ini
# Mendix Personal Access Token
MENDIX_PAT=your_mendix_pat_here

# SMTP Configuration
SMTP_HOST=smtp.siemens.com
SMTP_PORT=25
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
SMTP_FROM=sopitmendix-support.us@siemens.com

# Comma-separated list of recipients
EMAIL_RECIPIENTS=person1@siemens.com,person2@siemens.com
```

## 4. Test manually

```cmd
node monitor.mjs
```

You should see output like:

```
[Monitor] Mendix Headless Monitor starting...
[Monitor] Fetching app list...
[Monitor] Found 50 apps. Enriching with environment data...
[Monitor] Enriched 50 apps. Building report...
[Monitor] Email sent: <message-id>
[Monitor] Done.
```

If SMTP is not available, the report prints to the console instead.

---

## 5. Schedule with Windows Task Scheduler (Recommended)

### Create the task

1. Open **Task Scheduler** (`taskschd.msc`)
2. Click **Create Task** (not "Create Basic Task")

### General tab
- **Name**: `Mendix Weekly Monitor`
- **Run whether user is logged on or not**: Yes
- **Run with highest privileges**: Yes

### Triggers tab
- **New trigger**:
  - Begin the task: **On a schedule**
  - Weekly, every **1** week
  - Pick a day (e.g., **Monday**)
  - Start time: **08:00:00**

### Actions tab
- **New action**:
  - Action: **Start a program**
  - Program/script: `node`
  - Add arguments: `monitor.mjs`
  - Start in: `C:\Services\MendixMonitor`

### Settings tab
- **Allow task to be run on demand**: Yes
- **Stop the task if it runs longer than**: 30 minutes
- **If the task is already running**: Do not start a new instance

Click **OK** and enter the service account credentials when prompted.

### Test the scheduled task

Right-click the task → **Run**. Check the task history and the recipient inbox.

---

## 6. Alternative: NSSM (if you prefer a service wrapper)

NSSM is useful if you want the script registered as a Windows Service with restart-on-failure, though for a weekly job Task Scheduler is simpler.

### Install NSSM

```cmd
choco install nssm -y
```

Or download from https://nssm.cc and place `nssm.exe` in PATH.

### Create a wrapper script

Create `run.cmd` in the monitor folder:

```cmd
@echo off
cd /d C:\Services\MendixMonitor
node monitor.mjs
```

### Register with NSSM

```cmd
nssm install MendixMonitor "C:\Services\MendixMonitor\run.cmd"
nssm set MendixMonitor AppDirectory "C:\Services\MendixMonitor"
nssm set MendixMonitor DisplayName "Mendix Weekly Monitor"
nssm set MendixMonitor Description "Sends weekly Mendix portfolio status email"
nssm set MendixMonitor Start SERVICE_DEMAND_START
```

With `SERVICE_DEMAND_START`, the service does not auto-start — you trigger it manually or via a scheduled task that calls `nssm start MendixMonitor`.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `MENDIX_PAT is not set` | Check `.env` exists in the same directory as `monitor.mjs` |
| `Email send failed` | Verify SMTP host/port/credentials; check firewall rules |
| `Found 0 apps` | Verify the PAT has Deploy API access; test with `curl -H "Authorization: MxToken <PAT>" https://deploy.mendix.com/api/v4/apps` |
| Report prints to console instead of email | Set `EMAIL_RECIPIENTS` in `.env` |
| Task Scheduler shows 0x1 exit code | Check `Start in` field is set to the correct directory |

---

## File overview

| File | Purpose |
|------|---------|
| `monitor.mjs` | Single-file script: fetches apps, builds HTML report, sends email |
| `.env` | Configuration (PAT, SMTP, recipients) |
| `package.json` | Dependencies (axios, nodemailer, dotenv) |
| `SETUP.md` | This file |
