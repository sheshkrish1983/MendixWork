import 'dotenv/config';
import axios from 'axios';
import nodemailer from 'nodemailer';

const PAT = process.env.MENDIX_PAT;
const DEPLOY_BASE = 'https://deploy.mendix.com';
const CLOUD_BASE = 'https://cloud.home.mendix.com';
const AUTH = { Authorization: `MxToken ${PAT}` };

// ── Data fetching ──────────────────────────────────────────────────

async function fetchAllApps() {
    const apps = [];
    let offset = 0;
    while (true) {
        const resp = await axios.get(`${DEPLOY_BASE}/api/v4/apps`, {
            params: { offset, limit: 100 },
            headers: AUTH
        });
        const items = resp.data.apps || [];
        if (items.length === 0) break;
        for (const i of items) {
            apps.push({
                id: i.id,
                name: i.name || 'Unknown App',
                owner: i.technicalContact?.name || 'Enterprise',
                region: i.region || '',
                licenseType: i.licenseType || ''
            });
        }
        offset += items.length;
        if (offset >= (resp.data.pagination?.size ?? items.length)) break;
    }
    return apps;
}

async function fetchEnvironments(appId) {
    try {
        const resp = await axios.get(`${CLOUD_BASE}/api/v3/apps/${appId}/environments`, {
            headers: AUTH
        });
        return (resp.data.environments || []).map(env => ({
            name: env.name || 'Unknown',
            status: (env.hasState === 'running' || env.state === 'running') ? 'Running' : 'Stopped',
            url: env.url || '',
            version: env.package?.runtimeVersion || 'N/A',
            packageName: env.package?.fileName || '',
            size: env.plan?.name || ''
        }));
    } catch {
        return [];
    }
}

async function enrichApp(app) {
    const environments = await fetchEnvironments(app.id);
    const isRunning = environments.some(e => e.status === 'Running');
    const isFree = app.region.includes('Free') || app.region.includes('Sandbox');
    const firstVer = environments.find(e => e.version && e.version !== 'N/A');
    const ver = firstVer ? firstVer.version : 'N/A';
    const vMatch = ver.match(/^(\d+\.\d+)/);

    return {
        ...app,
        status: isRunning ? 'Healthy' : (isFree ? 'Checking' : 'Warning'),
        cloud: app.region.includes('siemens') ? 'Siemens Private Cloud' : (isFree ? 'Free App' : 'Mendix Cloud'),
        mendixVersion: vMatch ? `Mendix ${vMatch[1]}` : (ver === 'N/A' ? 'Unknown' : ver),
        environments
    };
}

async function fetchPortfolio() {
    console.log('[Monitor] Fetching app list...');
    const rawApps = await fetchAllApps();
    console.log(`[Monitor] Found ${rawApps.length} apps. Enriching with environment data...`);

    const BATCH = 4;
    const enriched = [];
    for (let i = 0; i < rawApps.length; i += BATCH) {
        const batch = rawApps.slice(i, i + BATCH);
        const results = await Promise.all(batch.map(a => enrichApp(a)));
        enriched.push(...results);
        if (i + BATCH < rawApps.length) await new Promise(r => setTimeout(r, 200));
    }
    return enriched;
}

// ── Email building ─────────────────────────────────────────────────

function weekOfLabel() {
    const d = new Date();
    const day = d.getDay();
    const monday = new Date(d);
    monday.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
    return monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function buildHtml(apps) {
    const healthy = apps.filter(a => a.status === 'Healthy').length;
    const warning = apps.filter(a => a.status === 'Warning').length;
    const down = apps.filter(a => a.status === 'Down').length;
    const checking = apps.filter(a => a.status === 'Checking').length;
    const total = apps.length;

    const grouped = {};
    for (const app of apps) {
        const owner = app.owner || 'Unknown';
        if (!grouped[owner]) grouped[owner] = [];
        grouped[owner].push(app);
    }
    const sortedOwners = Object.keys(grouped).sort();

    const statusDot = (s) => {
        const c = s === 'Healthy' ? '#059669' : s === 'Warning' ? '#d97706' : s === 'Down' ? '#dc2626' : '#94a3b8';
        return `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${c};margin-right:6px"></span>`;
    };

    const envStatusColor = (s) => s === 'Running' ? '#059669' : '#94a3b8';

    const kpiBox = (label, value, color) => `
        <td style="padding:0 8px">
            <div style="background:${color}10;border:1px solid ${color}30;border-radius:8px;padding:14px 20px;text-align:center;min-width:100px">
                <div style="font-size:28px;font-weight:700;color:${color}">${value}</div>
                <div style="font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;margin-top:4px;font-weight:600">${label}</div>
            </div>
        </td>`;

    const thStyle = 'padding:8px 12px;text-align:left;font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;font-weight:700;border-bottom:2px solid #e2e8f0';

    let ownerSections = '';
    for (const owner of sortedOwners) {
        const ownerApps = grouped[owner];
        let appRows = '';
        for (const app of ownerApps) {
            const envs = app.environments;
            const statusBg = app.status === 'Healthy' ? '#ecfdf5' : app.status === 'Warning' ? '#fffbeb' : '#fef2f2';
            const statusFg = app.status === 'Healthy' ? '#059669' : app.status === 'Warning' ? '#d97706' : '#dc2626';
            const rs = envs.length || 1;

            for (let i = 0; i < rs; i++) {
                const env = envs[i];
                const isFirst = i === 0;
                const rowBg = isFirst ? '' : ' style="background:#fafbfc"';
                const borderBot = isFirst ? '#e2e8f0' : '#f1f5f9';
                const cellBorder = `border-bottom:1px solid ${borderBot}`;

                appRows += `<tr${rowBg}>`;

                if (isFirst) {
                    appRows += `<td style="padding:8px 12px;${cellBorder};font-weight:600;font-size:13px;vertical-align:top" rowspan="${rs}">${statusDot(app.status)}${app.name}</td>`;
                    appRows += `<td style="padding:8px 12px;${cellBorder};vertical-align:top" rowspan="${rs}"><span style="background:${statusBg};color:${statusFg};padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700">${app.status}</span></td>`;
                }

                if (env) {
                    appRows += `<td style="padding:5px 12px;${cellBorder};font-size:12px;color:#475569;font-weight:600">${env.name}<span style="color:${envStatusColor(env.status)};font-weight:600;margin-left:6px;font-size:11px">${env.status === 'Running' ? '' : ' (Stopped)'}</span></td>`;
                    appRows += `<td style="padding:5px 12px;${cellBorder};font-size:12px;font-family:monospace">${env.version}</td>`;
                    appRows += `<td style="padding:5px 12px;${cellBorder};font-size:11px;font-family:monospace;color:#64748b;max-width:200px;word-break:break-all">${env.packageName || '—'}</td>`;
                    appRows += `<td style="padding:5px 12px;${cellBorder};font-size:11px;color:#64748b">${env.size ? env.size.replace(/-STANDARD/i, '') : '—'}</td>`;
                } else {
                    appRows += `<td colspan="3" style="padding:5px 12px;${cellBorder};font-size:11px;color:#94a3b8">No environments</td>`;
                }

                appRows += `</tr>`;
            }
        }

        ownerSections += `
            <div style="margin-bottom:28px">
                <div style="margin-bottom:10px">
                    <span style="font-size:14px;font-weight:700;color:#334155">${owner}</span>
                    <span style="font-size:11px;font-weight:600;color:#64748b;background:#f1f5f9;padding:2px 8px;border-radius:12px;margin-left:10px">${ownerApps.length} app${ownerApps.length > 1 ? 's' : ''}</span>
                </div>
                <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
                    <thead>
                        <tr style="background:#f8fafc">
                            <th style="${thStyle}">Application</th>
                            <th style="${thStyle}">Status</th>
                            <th style="${thStyle}">Environment</th>
                            <th style="${thStyle}">Runtime</th>
                            <th style="${thStyle}">Package</th>
                            <th style="${thStyle}">Plan</th>
                        </tr>
                    </thead>
                    <tbody>${appRows}</tbody>
                </table>
            </div>`;
    }

    return `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:900px;margin:0 auto;background:#ffffff">
        <div style="background:linear-gradient(135deg,#1e293b,#334155);padding:28px 36px;border-radius:8px 8px 0 0">
            <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700">Mendix Portfolio Status Report</h1>
            <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px">Week of ${weekOfLabel()} &bull; ${total} applications monitored</p>
        </div>

        <div style="padding:28px 36px;border:1px solid #e2e8f0;border-top:none">
            <table style="width:100%;border-collapse:collapse;margin-bottom:28px"><tr>
                ${kpiBox('Total Apps', total, '#3b82f6')}
                ${kpiBox('Healthy', healthy, '#059669')}
                ${kpiBox('Warning', warning + checking, '#d97706')}
                ${kpiBox('Down', down, '#dc2626')}
            </tr></table>

            ${ownerSections}

            <div style="margin-top:32px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;text-align:center">
                Generated ${new Date().toLocaleString()} &bull; Mendix App Monitor &bull; Automated report — do not reply
            </div>
        </div>
    </div>`;
}

function buildPlainText(apps) {
    const lines = [`MENDIX PORTFOLIO STATUS REPORT`, `Week of ${weekOfLabel()}`, ''];
    const healthy = apps.filter(a => a.status === 'Healthy').length;
    const warning = apps.filter(a => a.status !== 'Healthy' && a.status !== 'Down').length;
    const down = apps.filter(a => a.status === 'Down').length;
    lines.push(`Total: ${apps.length} | Healthy: ${healthy} | Warning: ${warning} | Down: ${down}`, '');

    const grouped = {};
    for (const app of apps) {
        const owner = app.owner || 'Unknown';
        if (!grouped[owner]) grouped[owner] = [];
        grouped[owner].push(app);
    }
    for (const owner of Object.keys(grouped).sort()) {
        lines.push(`--- ${owner} (${grouped[owner].length}) ---`);
        for (const app of grouped[owner]) {
            lines.push(`  ${app.name} [${app.status}] ${app.mendixVersion}`);
            for (const env of app.environments) {
                lines.push(`    ${env.name}: ${env.status} | ${env.version} | ${env.packageName || '-'} | ${env.size || '-'}`);
            }
        }
        lines.push('');
    }
    lines.push(`Generated ${new Date().toLocaleString()}`);
    return lines.join('\n');
}

// ── Email sending ──────────────────────────────────────────────────

async function sendEmail(html, plainText, appCount) {
    const recipients = process.env.EMAIL_RECIPIENTS;
    if (!recipients) {
        console.log('[Monitor] No EMAIL_RECIPIENTS configured. Printing report to console.\n');
        console.log(plainText);
        return;
    }

    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.siemens.com',
        port: parseInt(process.env.SMTP_PORT || '25'),
        secure: false,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        tls: { rejectUnauthorized: false }
    });

    const subject = `Mendix Portfolio Status — Week of ${weekOfLabel()} (${appCount} apps)`;

    try {
        const info = await transporter.sendMail({
            from: process.env.SMTP_FROM || 'sopitmendix-support.us@siemens.com',
            to: recipients,
            subject,
            text: plainText,
            html
        });
        console.log(`[Monitor] Email sent: ${info.messageId}`);
    } catch (err) {
        console.error('[Monitor] Email send failed:', err.message);
        console.log('[Monitor] Falling back to console output.\n');
        console.log(plainText);
    }
}

// ── Public API ─────────────────────────────────────────────────────

export { fetchPortfolio, buildHtml, buildPlainText, sendEmail, weekOfLabel };

// ── Self-execute when run directly ─────────────────────────────────

const isCLI = process.argv[1]?.replace(/\\/g, '/').endsWith('monitor.mjs');
if (isCLI) {
    (async () => {
        console.log('[Monitor] Mendix Headless Monitor starting...');
        if (!PAT) {
            console.error('[Monitor] MENDIX_PAT is not set in .env. Exiting.');
            process.exit(1);
        }

        const apps = await fetchPortfolio();
        console.log(`[Monitor] Enriched ${apps.length} apps. Building report...`);

        const html = buildHtml(apps);
        const plain = buildPlainText(apps);

        await sendEmail(html, plain, apps.length);
        console.log('[Monitor] Done.');
    })().catch(err => {
        console.error('[Monitor] Fatal error:', err);
        process.exit(1);
    });
}
