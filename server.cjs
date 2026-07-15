
require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');

const EMAIL_ENABLED = (process.env.EMAIL_ENABLED || 'N').toUpperCase() === 'Y';
const RECIPIENT = process.env.DEV_TEAM_EMAIL || process.env.VITE_ALERT_RECIPIENT;

const app = express();
app.use(express.json());
app.use(cors());

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.siemens.com',
    port: parseInt(process.env.SMTP_PORT || '25'),
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
    tls: {
        rejectUnauthorized: false
    }
});

function buildEmailHtml(data) {
    const { appName, appId, status, cloudProvider, environments, timestamp } = data;

    const statusColor = status === 'Healthy' ? '#059669' : status === 'Warning' ? '#d97706' : '#dc2626';

    const envRows = (environments || []).map(env => {
        const envStatusColor = env.status === 'Running' ? '#059669' : '#94a3b8';
        return `
            <tr>
                <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-weight:600">${env.name}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9">
                    <span style="color:${envStatusColor};font-weight:600">${env.status || 'Unknown'}</span>
                </td>
                <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-family:monospace;font-size:13px">${env.version || 'N/A'}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-family:monospace;font-size:12px;color:#64748b">${env.packageName || '—'}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#64748b">${env.size || '—'}</td>
            </tr>`;
    }).join('');

    return `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:680px;margin:0 auto;background:#ffffff">
        <div style="background:linear-gradient(135deg,#5c2fd1,#7c3aed);padding:24px 32px;border-radius:8px 8px 0 0">
            <h1 style="color:#ffffff;margin:0;font-size:20px">Mendix App Monitor</h1>
            <p style="color:rgba(255,255,255,0.8);margin:4px 0 0;font-size:13px">Alert Notification</p>
        </div>

        <div style="padding:24px 32px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px">
            <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
                <tr>
                    <td style="padding:6px 0;color:#64748b;font-size:13px;width:120px">Application</td>
                    <td style="padding:6px 0;font-weight:700;font-size:14px">${appName}</td>
                </tr>
                <tr>
                    <td style="padding:6px 0;color:#64748b;font-size:13px">App ID</td>
                    <td style="padding:6px 0;font-family:monospace;font-size:12px;color:#475569">${appId}</td>
                </tr>
                <tr>
                    <td style="padding:6px 0;color:#64748b;font-size:13px">Status</td>
                    <td style="padding:6px 0">
                        <span style="background:${statusColor}15;color:${statusColor};padding:2px 10px;border-radius:4px;font-size:12px;font-weight:700">${status}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding:6px 0;color:#64748b;font-size:13px">Cloud</td>
                    <td style="padding:6px 0;font-size:13px">${cloudProvider || 'N/A'}</td>
                </tr>
                <tr>
                    <td style="padding:6px 0;color:#64748b;font-size:13px">Timestamp</td>
                    <td style="padding:6px 0;font-size:13px">${timestamp}</td>
                </tr>
            </table>

            ${environments && environments.length > 0 ? `
            <h3 style="font-size:14px;color:#1e293b;margin:20px 0 10px;border-bottom:2px solid #f1f5f9;padding-bottom:8px">Environment Details</h3>
            <table style="width:100%;border-collapse:collapse;font-size:13px">
                <thead>
                    <tr style="background:#f8fafc">
                        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em">Environment</th>
                        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em">Status</th>
                        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em">Runtime</th>
                        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em">Package</th>
                        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em">Plan</th>
                    </tr>
                </thead>
                <tbody>
                    ${envRows}
                </tbody>
            </table>
            ` : ''}

            <div style="margin-top:24px;padding-top:16px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8;text-align:center">
                Mendix App Monitor &bull; Automated alert &bull; Do not reply
            </div>
        </div>
    </div>`;
}

app.post('/api/send-email', async (req, res) => {
    if (!EMAIL_ENABLED) {
        console.log('[EMAIL] Email alerts are disabled (EMAIL_ENABLED=N). Skipping.');
        return res.status(200).json({ success: false, disabled: true, message: 'Email alerts are disabled' });
    }

    const { to, subject, body, appName, appId, status, cloudProvider, environments } = req.body;
    const recipient = RECIPIENT || to;

    if (!recipient) {
        return res.status(400).json({ success: false, error: 'No recipient configured' });
    }

    console.log(`[EMAIL] Sending to ${recipient}...`);

    const timestamp = new Date().toLocaleString();
    const htmlBody = buildEmailHtml({
        appName: appName || 'Unknown App',
        appId: appId || 'N/A',
        status: status || 'Unknown',
        cloudProvider: cloudProvider || 'N/A',
        environments: environments || [],
        timestamp
    });

    const plainText = `Mendix App Monitor Alert
Application: ${appName || 'Unknown App'}
App ID: ${appId || 'N/A'}
Status: ${status || 'Unknown'}
Cloud: ${cloudProvider || 'N/A'}
Time: ${timestamp}
${(environments || []).map(e => `  ${e.name}: ${e.status} | Runtime ${e.version || 'N/A'} | ${e.packageName || ''}`).join('\n')}`;

    try {
        const info = await transporter.sendMail({
            from: process.env.SMTP_FROM || 'sopitmendix-support.us@siemens.com',
            to: recipient,
            subject: subject || `Alert: ${appName} is ${status}`,
            text: plainText,
            html: htmlBody
        });

        console.log('[EMAIL] Sent: %s', info.messageId);
        res.status(200).json({ success: true, messageId: info.messageId });
    } catch (error) {
        console.error('[EMAIL] Error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

const PORT = 3001;
app.listen(PORT, (err) => {
    if (err) console.error('Failed to start server:', err);
    console.log(`[EMAIL] Server running on http://localhost:${PORT}`);
    console.log(`[EMAIL] EMAIL_ENABLED=${EMAIL_ENABLED ? 'Y' : 'N'}, Recipient=${RECIPIENT || 'NOT SET'}`);
});
