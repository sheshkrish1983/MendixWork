import axios from 'axios';
import 'dotenv/config';
import * as https from 'https';
import { fetchAppDetails, fetchCertificates, fetchCustomDomains } from './MendixService';

const TEAMS_ENABLED = (process.env.TEAMS_ENABLED || 'N').toUpperCase() === 'Y';
const TEAMS_WEBHOOK_URL = process.env.TEAMS_WEBHOOK_URL || 'YOUR_TEAMS_WEBHOOK_URL_HERE';

export interface CertificateIssue {
    appName: string;
    envName: string;
    alias: string;
    validUntil: string;
    status: 'EXPIRED' | 'EXPIRING SOON';
    source: string;
}

/**
 * Checks if a date is expired or expiring within X days.
 */
const checkExpirationStatus = (dateStr: string, daysThreshold: number = 30): { expired: boolean; expiringSoon: boolean } => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return {
        expired: diffDays <= 0,
        expiringSoon: diffDays > 0 && diffDays <= daysThreshold
    };
};

/**
 * Performs a direct HTTPS request to fetch the SSL certificate info.
 */
const getSslCertificateInfo = (url: string): Promise<{ validUntil: string; subject: string } | null> => {
    return new Promise((resolve) => {
        const domain = url.replace(/^https?:\/\//, '').split('/')[0];
        const req = https.request({
            host: domain,
            port: 443,
            method: 'GET',
            agent: false,
            timeout: 5000
        }, (res: any) => {
            const cert = res.socket.getPeerCertificate();
            if (cert && cert.valid_to) {
                resolve({
                    validUntil: cert.valid_to,
                    subject: cert.subject.CN || domain
                });
            } else {
                resolve(null);
            }
            res.on('data', () => {});
        });
        req.on('error', () => resolve(null));
        req.on('timeout', () => { req.destroy(); resolve(null); });
        req.end();
    });
};

/**
 * Sends a message to Microsoft Teams.
 */
export const sendToTeams = async (message: any) => {
    if (!TEAMS_ENABLED) {
        console.log('[TeamsWebhook] Teams alerts are disabled (TEAMS_ENABLED=N). Skipping.');
        return;
    }
    if (!TEAMS_WEBHOOK_URL || TEAMS_WEBHOOK_URL === 'YOUR_TEAMS_WEBHOOK_URL_HERE') {
        console.warn('[TeamsWebhook] Webhook URL is not configured. Message skipped.');
        return;
    }

    try {
        await axios.post(TEAMS_WEBHOOK_URL, message);
        console.log('[TeamsWebhook] Sent successfully.');
    } catch (err) {
        console.error('[TeamsWebhook] Failed to send to Teams:', err);
    }
};

/**
 * Publishes the status of expired certificates for a given Mendix App.
 */
export const publishCertificateStatus = async (appId: string) => {
    try {
        console.log(`[TeamsWebhook] Monitoring certificates for app: ${appId}...`);
        
        const app = await fetchAppDetails(appId, { id: appId, name: 'Recertification App' });
        const envs = app.environments || [];
        console.log(`[TeamsWebhook] Checking ${envs.length} environments...`);
        
        const certificateIssues: CertificateIssue[] = [];

        for (const env of envs) {
            const envId = (env as any).id;
            if (!envId) continue;

            console.log(`[TeamsWebhook]   - Checking ${env.name}...`);

            // 1. Check API - Outgoing/General Certificates
            const apiCerts = await fetchCertificates(appId, envId);
            apiCerts.forEach((cert: any) => {
                const alias = cert.alias || cert.name || 'Outgoing Cert';
                const validUntil = cert.validUntil || cert.ValidUntil || cert.expiryDate;
                if (validUntil) {
                    const { expired, expiringSoon } = checkExpirationStatus(validUntil);
                    if (expired || expiringSoon) {
                        certificateIssues.push({ appName: app.name, envName: env.name, alias, validUntil, status: expired ? 'EXPIRED' : 'EXPIRING SOON', source: 'API' });
                    } else {
                        console.log(`[TeamsWebhook]     OK: ${alias} (API) ends on ${new Date(validUntil).toLocaleDateString()}`);
                    }
                }
            });

            // 2. Check API - Custom Domains Certificates
            const domains = await fetchCustomDomains(appId, envId);
            domains.forEach((dom: any) => {
                const cert = dom.Certificate || dom.certificate;
                const validUntil = cert?.ValidTo || cert?.validUntil;
                if (validUntil) {
                    const { expired, expiringSoon } = checkExpirationStatus(validUntil);
                    if (expired || expiringSoon) {
                        certificateIssues.push({ appName: app.name, envName: env.name, alias: dom.DomainName || 'Custom Domain', validUntil, status: expired ? 'EXPIRED' : 'EXPIRING SOON', source: 'Custom Domain API' });
                    }
                }
            });

            // 3. Fallback - Direct SSL Handshaking for visibility
            if (env.url) {
                const sslInfo = await getSslCertificateInfo(env.url);
                if (sslInfo) {
                    const { expired, expiringSoon } = checkExpirationStatus(sslInfo.validUntil);
                    if (expired || expiringSoon) {
                        certificateIssues.push({ appName: app.name, envName: env.name, alias: `SSL: ${sslInfo.subject}`, validUntil: sslInfo.validUntil, status: expired ? 'EXPIRED' : 'EXPIRING SOON', source: 'Direct SSL Check' });
                    } else {
                        console.log(`[TeamsWebhook]     OK: ${sslInfo.subject} (SSL) ends on ${new Date(sslInfo.validUntil).toLocaleDateString()}`);
                    }
                }
            }
        }

        if (certificateIssues.length > 0) {
            console.log(`[TeamsWebhook] Found ${certificateIssues.length} issues. Sending alert...`);
            const adaptiveCard = {
                "type": "message",
                "attachments": [
                    {
                        "contentType": "application/vnd.microsoft.card.adaptive",
                        "content": {
                            "type": "AdaptiveCard",
                            "body": [
                                { "type": "TextBlock", "size": "large", "weight": "bolder", "text": "🚨 Mendix Certificate Alert", "color": "attention" },
                                { "type": "TextBlock", "text": `Security issues detected in **${app.name}**`, "wrap": true },
                                {
                                    "type": "FactSet",
                                    "facts": certificateIssues.map(issue => ({
                                        "title": `${issue.envName} (${issue.source})`,
                                        "value": `**${issue.alias}**: ${issue.status} (Ends: ${new Date(issue.validUntil).toLocaleDateString()})`
                                    }))
                                },
                                {
                                    "type": "ActionSet",
                                    "actions": [{ "type": "Action.OpenUrl", "title": "Open Mendix Portal", "url": `https://home.mendix.com/p/app/${appId}` }]
                                }
                            ],
                            "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
                            "version": "1.2"
                        }
                    }
                ]
            };
            await sendToTeams(adaptiveCard);
        } else {
            console.log(`[TeamsWebhook] No expired or expiring certificates found for ${app.name}.`);
        }
    } catch (err) {
        console.error(`[TeamsWebhook] Error processing app ${appId}:`, err);
    }
};

// Self-execute if run directly
if (typeof process !== 'undefined' && process.argv[1]?.includes('TeamsWebhookStatus')) {
    const appId = 'ba42e8bc-188a-437c-94b4-50624e417476';
    publishCertificateStatus(appId).catch(console.error);
}
