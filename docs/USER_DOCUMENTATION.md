# Mendix App Monitor - User Documentation

**Version:** 1.0.0  
**Last Updated:** March 2026  
**Document Type:** User Guide

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [System Requirements](#system-requirements)
4. [Installation](#installation)
5. [Configuration](#configuration)
6. [Getting Started](#getting-started)
7. [User Interface Guide](#user-interface-guide)
8. [Monitoring Applications](#monitoring-applications)
9. [Email Alerts](#email-alerts)
10. [Troubleshooting](#troubleshooting)
11. [Technical Architecture](#technical-architecture)
12. [API Reference](#api-reference)
13. [Security Considerations](#security-considerations)
14. [Support](#support)

---

## Overview

The **Mendix App Monitor** is a comprehensive dashboard application designed to monitor and manage Mendix applications across different environments. Built with React, TypeScript, and Vite, it provides real-time visibility into application health, deployment status, and environment configurations.

### Purpose

The application enables administrators and developers to:
- Monitor multiple Mendix applications from a single interface
- Track application health status (Healthy, Warning, Down, Checking)
- View environment details and runtime versions
- Filter and search applications by various criteria
- Receive email alerts for critical status changes
- Manage application portfolios efficiently

### Target Audience

- **Mendix Platform Administrators** - Monitor application health across the organization
- **DevOps Engineers** - Track deployment status and environment configurations
- **Application Owners** - Monitor their specific applications
- **Technical Support Teams** - Identify and troubleshoot application issues

---

## Features

### Core Features

#### 1. **Real-Time Application Monitoring**
- Automatic data refresh at configurable intervals (default: 5 minutes)
- Live status updates for all monitored applications
- Batch processing for efficient data loading

#### 2. **Dashboard Statistics**
- Total applications count
- Healthy applications count
- Warning status count
- Critical/Down applications count
- Visual indicators with color-coded badges

#### 3. **Advanced Filtering**
- **Status Filter**: Filter by Healthy, Warning, or Checking status
- **Cloud Provider Filter**: Filter by cloud provider (Mendix Cloud, Siemens Private Cloud, Free App)
- **Version Filter**: Filter by Mendix version
- **Search**: Search by application name or ID

#### 4. **Application Details**
- Application name and unique ID
- Current health status
- Owner information
- Mendix version and runtime version
- Cloud provider information
- Environment details (Production, Acceptance, Test)
- Environment status and versions

#### 5. **Environment Tracking**
- Production, Acceptance, and Test environments
- Runtime status (Running/Stopped)
- Version information per environment
- Resource pack/size information

#### 6. **Manual App Tracking**
- Add applications by Project ID
- Automatic authentication and status detection
- Integration with existing monitoring

#### 7. **Sandbox/Free Apps Section**
- Separate section for sandbox and free applications
- Collapsible view to reduce clutter
- Quick status overview

#### 8. **Email Alert System**
- Automatic email notifications for warning/down states
- Configurable recipient addresses
- Detailed alert information including:
  - Application name and ID
  - Current status
  - Cloud provider
  - Timestamp

### Technical Features

- **TypeScript**: Full type safety and IntelliSense support
- **React 19**: Latest React features and performance optimizations
- **Vite**: Fast development server and optimized builds
- **Framer Motion**: Smooth animations and transitions
- **Lucide React**: Modern icon library
- **Axios**: HTTP client for API requests
- **Express Backend**: Email service backend
- **Nodemailer**: Email sending functionality

---

## System Requirements

### Development Environment

- **Node.js**: Version 18.x or higher
- **npm**: Version 9.x or higher (comes with Node.js)
- **Git**: For version control
- **Modern Web Browser**: Chrome, Firefox, Edge, or Safari (latest version)

### Production Environment

- **Web Server**: Any modern web server (Nginx, Apache, etc.)
- **Node.js**: Version 18.x or higher (for backend email service)
- **SMTP Server**: For email alert functionality
- **Mendix Platform Access**: Valid Mendix Platform Access Token (PAT)

### Network Requirements

- **Internet Connection**: Required for accessing Mendix APIs
- **API Endpoints**: Access to Mendix Deploy API and Repository API
- **SMTP Access**: For email alert functionality (port 25 or configured port)

---

## Installation

### Prerequisites

1. Ensure Node.js 18.x or higher is installed:
   ```bash
   node --version
   ```

2. Ensure npm is installed:
   ```bash
   npm --version
   ```

### Step-by-Step Installation

#### 1. Clone the Repository

```bash
git clone <repository-url>
cd MonitorApp
```

#### 2. Install Dependencies

```bash
npm install
```

This will install all required dependencies including:
- React and React DOM
- TypeScript and type definitions
- Vite and plugins
- Axios for HTTP requests
- Framer Motion for animations
- Lucide React for icons
- Mendix Platform SDK

#### 3. Configure Environment Variables

Create a `.env` file in the root directory (see [Configuration](#configuration) section for details):

```bash
# Mendix Platform Configuration
VITE_MENDIX_PAT=your_mendix_pat_here

# Email Backend Configuration
VITE_EMAIL_BACKEND_URL=http://localhost:3001/api/send-email
VITE_ALERT_RECIPIENT=your.email@siemens.com

# Data Refresh Interval (milliseconds)
VITE_DATA_REFRESH_INTERVAL=300000
```

#### 4. Start the Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

#### 5. Start the Email Backend (Optional)

For email alert functionality, start the backend server:

```bash
node server.cjs
```

The email backend will run on `http://localhost:3001`

---

## Configuration

### Environment Variables

The application uses environment variables for configuration. Create a `.env` file in the project root:

#### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_MENDIX_PAT` | Mendix Platform Access Token | `a1b2c3d4-e5f6-7890-abcd-ef1234567890` |

#### Optional Variables

| Variable | Description | Default | Example |
|----------|-------------|---------|---------|
| `VITE_EMAIL_BACKEND_URL` | Email backend API endpoint | `http://localhost:3001/api/send-email` | `http://localhost:3001/api/send-email` |
| `VITE_ALERT_RECIPIENT` | Email address for alerts | - | `user@siemens.com` |
| `VITE_DATA_REFRESH_INTERVAL` | Data refresh interval in milliseconds | `300000` (5 minutes) | `60000` (1 minute) |

### Backend Configuration (server.cjs)

The email backend server uses the following environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `SMTP_HOST` | SMTP server hostname | `smtp.siemens.com` |
| `SMTP_PORT` | SMTP server port | `25` |
| `SMTP_USER` | SMTP username | - |
| `SMTP_PASS` | SMTP password | - |
| `SMTP_FROM` | From email address | `sopitmendix-support.us@siemens.com` |

### Obtaining Mendix PAT

To obtain a Mendix Platform Access Token:

1. Log in to the Mendix Developer Portal
2. Navigate to your profile settings
3. Generate a new Personal Access Token
4. Copy the token and add it to your `.env` file

**Security Note:** Never commit your `.env` file to version control. Add it to `.gitignore`.

---

## Getting Started

### First Launch

1. **Start the Application**
   ```bash
   npm run dev
   ```

2. **Open in Browser**
   Navigate to `http://localhost:5173`

3. **Initial Data Load**
   The application will automatically:
   - Fetch all accessible Mendix applications
   - Load application details in batches
   - Display statistics and application cards

4. **Verify Configuration**
   - Check that applications are loading correctly
   - Verify status indicators are accurate
   - Test email alerts if configured

### Basic Workflow

1. **Monitor Dashboard**
   - View overall statistics at the top
   - Review application cards for status
   - Check environment details

2. **Filter Applications**
   - Use status filter to focus on issues
   - Use cloud provider filter for specific environments
   - Use search to find specific applications

3. **View Details**
   - Click on any application card to view detailed information
   - Review environment status and versions
   - Check resource information

4. **Track Additional Apps**
   - Click "Track App ID" button
   - Enter the Mendix Project ID
   - Application will be added to monitoring

---

## User Interface Guide

### Dashboard Layout

```
┌─────────────────────────────────────────────────────────────┐
│  Header: Logo, Title, Filters, Search, Refresh              │
├─────────────────────────────────────────────────────────────┤
│  Statistics Grid: Total, Healthy, Warnings, Critical        │
├─────────────────────────────────────────────────────────────┤
│  Application Portfolio                                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │ App Card │ │ App Card │ │ App Card │ │ App Card │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │ App Card │ │ App Card │ │ App Card │ │ App Card │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
├─────────────────────────────────────────────────────────────┤
│  Sandbox / Free Apps (Collapsible)                          │
└─────────────────────────────────────────────────────────────┘
```

### Header Section

**Components:**
- **Logo and Title**: Application branding
- **Status Filter**: Dropdown to filter by application status
- **Cloud Filter**: Dropdown to filter by cloud provider
- **Version Filter**: Dropdown to filter by Mendix version
- **Track App ID Button**: Opens modal to add new applications
- **Search Bar**: Search by application name or ID
- **Refresh Button**: Manually refresh data

### Statistics Grid

Four cards displaying:
- **Total Apps**: Total number of monitored applications
- **Healthy**: Number of applications in Healthy status
- **Warnings**: Number of applications in Warning status
- **Critical**: Number of applications in Down status

Each card includes:
- Icon representing the metric
- Count value
- Label
- Color-coded background

### Application Cards

Each application card displays:

**Header:**
- Application icon (color-coded by status)
- Application name
- Application ID
- Status badge

**Body:**
- Owner information
- Environment badges (up to 3)
- Environment status and version

**Interactions:**
- Click to view detailed information
- Hover effects on environment badges

### Application Detail Modal

When clicking an application card, a modal displays:

**Header:**
- Application name
- Application ID
- Close button

**Resource Information:**
- Resource Node (e.g., Production [M])
- Database Engine (e.g., PostgreSQL Cloud)

**Provisioning Status:**
- List of all environments
- Environment name and size
- Runtime version
- Status (Running/Stopped)
- Health indicator

### Sandbox/Free Apps Section

Collapsible section displaying:
- Toggle button with count
- Simplified application cards
- Reduced opacity to distinguish from main apps

---

## Monitoring Applications

### Understanding Application Status

#### Status Types

| Status | Description | Color | Action Required |
|--------|-------------|-------|-----------------|
| **Healthy** | All environments running normally | Green | None |
| **Warning** | Some environments stopped or issues detected | Yellow | Investigate |
| **Down** | Application is not accessible | Red | Immediate action |
| **Checking** | Status is being determined | Gray | Wait for update |

#### Status Determination

The application determines status based on:
- Environment running states
- Cloud provider type
- API response success

**Logic:**
- If any environment is Running → Healthy
- If no environments running and not Free/Sandbox → Warning
- If API call fails → Down
- If Free/Sandbox app → Checking

### Environment Status

Each environment can be:
- **Running**: Environment is active and accessible
- **Stopped**: Environment is stopped or not accessible

### Version Information

The application displays two types of version information:

1. **Mendix Version**: Major.Minor format (e.g., "Mendix 10.24")
2. **Runtime Version**: Full technical version (e.g., "10.24.8.152")

Version detection follows this priority:
1. Package ID lookup in deployment packages
2. Version string lookup in deployment packages
3. Repository branch version (main/trunk/master)

### Cloud Providers

The application categorizes applications by cloud provider:

| Provider | Description |
|----------|-------------|
| **Mendix Cloud** | Standard Mendix cloud deployment |
| **Siemens Private Cloud** | Private cloud deployment |
| **Free App** | Free tier or sandbox applications |

### Adding Applications Manually

To track an application not automatically discovered:

1. Click the **"Track App ID"** button in the header
2. Enter the Mendix Project ID (UUID format)
3. Click **"Start Tracking"**
4. The application will be added with "Checking" status
5. Details will be populated automatically

**Note:** You must have access to the application via your Mendix PAT.

### Removing Applications

Currently, applications cannot be removed from the dashboard. To stop monitoring:
- Remove the application from your Mendix account access
- The application will no longer appear in future loads

---

## Email Alerts

### Overview

The email alert system automatically sends notifications when applications enter warning or down states. This helps administrators respond quickly to critical issues.

### Configuration

#### Frontend Configuration

Set these environment variables in `.env`:

```bash
VITE_EMAIL_BACKEND_URL=http://localhost:3001/api/send-email
VITE_ALERT_RECIPIENT=your.email@siemens.com
```

#### Backend Configuration

Set these environment variables for the email server:

```bash
SMTP_HOST=smtp.siemens.com
SMTP_PORT=25
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
SMTP_FROM=sopitmendix-support.us@siemens.com
```

### Starting the Email Backend

```bash
node server.cjs
```

The server will start on port 3001 and log:
```
Server running on http://localhost:3001
```

### Email Content

Alert emails include:

**Subject:**
```
⚠️ Alert: [Application Name] is [Status]
```

**Body:**
```
The application "[Application Name]" (ID: [Application ID]) is currently in [Status] state.
Region: [Cloud Provider]
Time: [Timestamp]

Please investigate immediately.
```

### Testing Email Alerts

A test script is provided to simulate email alerts:

```bash
npm run test-email
```

Or run directly:
```bash
npx tsx src/send_example_email.ts
```

This will send a test email using a mock application in Warning state.

### Troubleshooting Email Alerts

**Email not sending:**
1. Verify backend server is running
2. Check SMTP credentials are correct
3. Verify network connectivity to SMTP server
4. Check browser console for errors

**Email not received:**
1. Check spam/junk folder
2. Verify recipient email address
3. Check SMTP server logs
4. Verify email server allows relays

---

## Troubleshooting

### Common Issues

#### 1. Applications Not Loading

**Symptoms:**
- Dashboard shows no applications
- Loading spinner continues indefinitely

**Solutions:**
- Verify `VITE_MENDIX_PAT` is set correctly
- Check PAT has not expired
- Verify network connectivity to Mendix APIs
- Check browser console for API errors

**Debug Steps:**
```bash
# Check PAT is set
echo $VITE_MENDIX_PAT

# Test API access
curl -H "Authorization: MxToken YOUR_PAT" https://deploy.mendix.com/api/v4/apps
```

#### 2. Status Shows "Checking" Indefinitely

**Symptoms:**
- Applications stuck in "Checking" status
- No environment details displayed

**Solutions:**
- Wait for batch processing to complete
- Check API rate limits
- Verify application access permissions
- Refresh data manually

#### 3. Email Alerts Not Working

**Symptoms:**
- No emails received for warning/down states
- Email backend errors

**Solutions:**
- Verify backend server is running on port 3001
- Check SMTP credentials and configuration
- Verify `VITE_EMAIL_BACKEND_URL` is correct
- Test email sending with test script

**Debug Steps:**
```bash
# Check backend is running
curl http://localhost:3001/api/send-email

# Check backend logs
# Look for "[EMAIL]" log entries
```

#### 4. Version Information Missing

**Symptoms:**
- Environment versions show "N/A" or "Detecting..."
- Runtime version not displayed

**Solutions:**
- Wait for package data to load
- Verify application has deployment packages
- Check repository branch access
- Refresh data manually

#### 5. Filter Not Working

**Symptoms:**
- Filters don't update application list
- Search returns no results

**Solutions:**
- Clear browser cache
- Refresh the page
- Check search term spelling
- Verify filter options are available

#### 6. CORS Errors

**Symptoms:**
- Browser console shows CORS errors
- API calls fail

**Solutions:**
- Verify backend CORS configuration
- Check API proxy settings in vite.config.ts
- Ensure backend is running

### Browser Console Errors

#### Common Error Messages

**"Failed to fetch"**
- Network connectivity issue
- API endpoint incorrect
- CORS configuration issue

**"Unauthorized"**
- Invalid or expired PAT
- Insufficient permissions

**"Rate limit exceeded"**
- Too many API requests
- Reduce refresh interval

### Performance Issues

#### Slow Loading

**Solutions:**
- Reduce number of applications monitored
- Increase batch processing delay
- Reduce refresh interval
- Check network speed

#### High Memory Usage

**Solutions:**
- Close unused browser tabs
- Reduce data refresh frequency
- Clear browser cache

### Getting Help

If issues persist:
1. Check browser console for detailed error messages
2. Review backend server logs
3. Verify all environment variables are set
4. Consult the [Technical Architecture](#technical-architecture) section
5. Contact support (see [Support](#support) section)

---

## Technical Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │           React Application (Vite)                    │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │  │
│  │  │   App.tsx    │  │MendixService │  │EmailService│ │  │
│  │  └──────────────┘  └──────────────┘  └────────────┘ │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP/HTTPS
                              │
┌─────────────────────────────────────────────────────────────┐
│                    Mendix Platform APIs                      │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │  Deploy API v4   │  │  Repository API  │                │
│  │  /api/v4/apps    │  │  /v1/repositories│                │
│  └──────────────────┘  └──────────────────┘                │
└─────────────────────────────────────────────────────────────┘
                              │
                              │
┌─────────────────────────────────────────────────────────────┐
│                    Email Backend (Express)                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              server.cjs (Port 3001)                   │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │           Nodemailer (SMTP)                     │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Frontend Architecture

#### Component Structure

```
App.tsx (Main Component)
├── Header
│   ├── Logo & Title
│   ├── Filters (Status, Cloud, Version)
│   ├── Track App ID Button
│   ├── Search Bar
│   └── Refresh Button
├── Statistics Grid
│   ├── Total Apps Card
│   ├── Healthy Card
│   ├── Warnings Card
│   └── Critical Card
├── Application Portfolio
│   └── Application Cards
├── Sandbox/Free Apps Section
│   └── Sandbox App Cards
├── Add App Modal
└── App Detail Modal
```

#### State Management

The application uses React hooks for state management:

```typescript
// Application State
const [apps, setApps] = useState<MendixApp[]>([]);
const [loading, setLoading] = useState(true);
const [searchTerm, setSearchTerm] = useState('');
const [selectedApp, setSelectedApp] = useState<MendixApp | null>(null);
const [statusFilter, setStatusFilter] = useState('');
const [cloudFilter, setCloudFilter] = useState('');
const [versionFilter, setVersionFilter] = useState('');
```

#### Data Flow

1. **Initial Load**
   - `useEffect` triggers `loadData()`
   - `fetchRawApps()` retrieves basic app list
   - Batch processing fetches details for each app
   - State updates trigger re-renders

2. **Periodic Refresh**
   - `setInterval` calls `loadData()` at configured interval
   - Data is merged with existing state
   - UI updates automatically

3. **User Interactions**
   - Filters update `filteredApps` computed value
   - Search updates `searchTerm` state
   - Click events update `selectedApp` state

### Backend Architecture

#### Email Server (server.cjs)

**Components:**
- Express.js web server
- Nodemailer SMTP transport
- CORS middleware
- JSON body parser

**Endpoints:**
- `POST /api/send-email` - Send alert email

**Request Format:**
```json
{
  "to": "recipient@example.com",
  "subject": "Alert Subject",
  "body": "Alert body text"
}
```

**Response Format:**
```json
{
  "success": true,
  "messageId": "message-id-here"
}
```

### API Integration

#### Mendix Deploy API

**Base URL:** `/mendix-deploy/api/v4`

**Endpoints Used:**

1. **Get All Applications**
   ```
   GET /apps
   Headers: Authorization: MxToken {PAT}
   ```

2. **Get Application Packages**
   ```
   GET /apps/{appId}/packages
   Headers: Authorization: MxToken {PAT}
   ```

3. **Get Application Environments**
   ```
   GET /apps/{appId}/environments
   Headers: Authorization: MxToken {PAT}
   ```

#### Mendix Repository API

**Base URL:** `/mendix-repo/v1`

**Endpoints Used:**

1. **Get Branch Version**
   ```
   GET /repositories/{appId}/branches/{branch}
   Headers: Authorization: MxToken {PAT}
   ```

**Branches Checked:** main, trunk, master

### Data Models

#### MendixApp Interface

```typescript
interface MendixApp {
    id: string;                    // Application UUID
    name: string;                  // Application name
    status: 'Healthy' | 'Warning' | 'Down' | 'Checking';
    lastDeploy?: string;           // Last deployment date
    mendixVersion?: string;        // Major.Minor version
    runtimeVersion?: string;       // Full technical version
    cloudProvider?: string;        // Cloud provider name
    url?: string;                  // Application URL
    owner?: string;                // Application owner
    environments?: {               // Environment list
        name: string;
        url: string;
        status: string;
        version: string;
        size?: string;
    }[];
}
```

### Performance Optimizations

1. **Batch Processing**
   - Applications loaded in batches of 4
   - 200ms delay between batches
   - Prevents API rate limiting

2. **Memoization**
   - Computed values for filtered apps
   - Unique value extraction for filters

3. **Lazy Loading**
   - Sandbox apps collapsed by default
   - Details loaded on demand

4. **Animation Optimization**
   - Framer Motion for smooth transitions
   - Staggered animations for cards

---

## API Reference

### MendixService API

#### `fetchRawApps()`

Fetches all accessible Mendix applications.

**Returns:** `Promise<Partial<MendixApp>[]>`

**Example:**
```typescript
const apps = await fetchRawApps();
console.log(apps.length); // Number of applications
```

#### `fetchAppDetails(appId, baseInfo)`

Fetches detailed information for a specific application.

**Parameters:**
- `appId` (string): Application UUID
- `baseInfo` (Partial<MendixApp>): Basic application information

**Returns:** `Promise<MendixApp>`

**Example:**
```typescript
const details = await fetchAppDetails('app-uuid', {
    id: 'app-uuid',
    name: 'My App',
    status: 'Checking'
});
```

#### `fetchApps()`

Fetches all applications with details (limited to 10).

**Returns:** `Promise<MendixApp[]>`

**Example:**
```typescript
const apps = await fetchApps();
```

### EmailService API

#### `sendAlertEmail(app)`

Sends an email alert for an application.

**Parameters:**
- `app` (MendixApp): Application to send alert for

**Returns:** `Promise<boolean>` - Success status

**Example:**
```typescript
const success = await sendAlertEmail({
    id: 'app-uuid',
    name: 'My App',
    status: 'Warning',
    // ... other fields
});
```

### Backend API

#### POST `/api/send-email`

Sends an email via SMTP.

**Request Body:**
```json
{
  "to": "recipient@example.com",
  "subject": "Email Subject",
  "body": "Email body text"
}
```

**Response:**
```json
{
  "success": true,
  "messageId": "message-id"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Error message"
}
```

---

## Security Considerations

### Authentication

#### Mendix Platform Access Token (PAT)

**Best Practices:**
- Store PAT in environment variables, not in code
- Use minimum required permissions
- Rotate tokens regularly
- Revoke unused tokens
- Never commit PAT to version control

**Permissions Required:**
- Read access to Mendix Deploy API
- Read access to Mendix Repository API

### Data Protection

#### Sensitive Data

The application handles:
- Application IDs and names
- Owner information
- Environment URLs
- Email addresses

**Protection Measures:**
- No sensitive data stored in browser
- All API calls use HTTPS
- PAT never exposed in client-side code
- Email credentials stored server-side only

#### Environment Variables

**Security Guidelines:**
- Add `.env` to `.gitignore`
- Use different PATs for dev/prod
- Rotate credentials regularly
- Limit access to environment files

### Network Security

#### API Communication

- All API calls use HTTPS
- PAT sent in Authorization header
- No data stored in localStorage
- CORS configured for backend

#### Email Security

- SMTP credentials stored server-side
- TLS encryption for email transport
- Recipient validation
- No email content stored

### Access Control

#### Application Access

The application only shows:
- Applications accessible via your PAT
- No cross-tenant access
- No privilege escalation

#### Email Recipients

- Hardcoded recipient in backend
- No user-specified recipients
- Prevents email spam

### Compliance

#### Data Handling

- No personal data collected
- No analytics or tracking
- No data retention
- No third-party data sharing

#### Audit Trail

- Backend logs email sends
- Console logs for debugging
- No user activity tracking

---

## Support

### Getting Help

#### Documentation Resources

- This user guide
- Code comments in source files
- README.md in project root
- Mendix Platform documentation

#### Troubleshooting Steps

1. Check browser console for errors
2. Review this documentation
3. Check environment variables
4. Verify API access
5. Test with sample data

### Contact Information

For technical support or questions:

**Email:** sopitmendix-support.us@siemens.com

**When contacting support, please include:**
- Application version
- Browser and version
- Error messages (screenshots if possible)
- Steps to reproduce the issue
- Environment configuration (without sensitive data)

### Known Issues

#### Current Limitations

1. **Application Removal**
   - Cannot remove applications from dashboard
   - Workaround: Remove access via Mendix account

2. **Email Recipient**
   - Single hardcoded recipient
   - Workaround: Modify backend code

3. **Refresh Interval**
   - Global interval for all apps
   - Workaround: Modify environment variable

4. **Batch Size**
   - Fixed batch size of 4
   - Workaround: Modify code in App.tsx

### Future Enhancements

Planned features for future releases:

- [ ] Multi-recipient email alerts
- [ ] Custom refresh intervals per app
- [ ] Application removal functionality
- [ ] Historical status tracking
- [ ] Export data to CSV
- [ ] Dark mode theme
- [ ] Mobile-responsive design
- [ ] Push notifications
- [ ] Integration with monitoring tools
- [ ] Custom alert thresholds

### Contributing

To contribute to the project:

1. Follow coding standards
2. Add tests for new features
3. Update documentation
4. Submit pull requests
5. Follow code review process

### License

This project is proprietary software. All rights reserved.

---

## Appendix

### A. Environment Variables Template

```bash
# Mendix Platform Configuration
VITE_MENDIX_PAT=your_mendix_pat_here

# Email Backend Configuration
VITE_EMAIL_BACKEND_URL=http://localhost:3001/api/send-email
VITE_ALERT_RECIPIENT=your.email@siemens.com

# Data Refresh Interval (milliseconds)
VITE_DATA_REFRESH_INTERVAL=300000

# SMTP Configuration (for backend)
SMTP_HOST=smtp.siemens.com
SMTP_PORT=25
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
SMTP_FROM=sopitmendix-support.us@siemens.com
```

### B. Quick Reference

#### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl/Cmd + F | Focus search bar |
| Ctrl/Cmd + R | Refresh data |
| Esc | Close modal |

#### Status Colors

| Status | Color | Hex Code |
|--------|-------|----------|
| Healthy | Green | #10b981 |
| Warning | Yellow | #f59e0b |
| Down | Red | #ef4444 |
| Checking | Gray | #94a3b8 |

#### Common Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint

# Start email backend
node server.cjs

# Test email alerts
npm run test-email
```

### C. Glossary

| Term | Definition |
|------|------------|
| **PAT** | Personal Access Token - Authentication token for Mendix Platform |
| **Mendix Cloud** | Official Mendix cloud hosting platform |
| **Private Cloud** | Custom cloud deployment (e.g., Siemens Private Cloud) |
| **Environment** | Deployment stage (Production, Acceptance, Test) |
| **Runtime Version** | Full technical version of Mendix runtime |
| **Mendix Version** | Major.Minor version of Mendix platform |
| **Resource Pack** | Cloud resource allocation/size |
| **Batch Processing** | Loading data in groups to optimize performance |

### D. Change Log

#### Version 1.0.0 (March 2026)
- Initial release
- Core monitoring functionality
- Email alert system
- Filtering and search
- Application details view
- Sandbox apps section

---

**End of Document**

© 2026 Siemens. All rights reserved.
