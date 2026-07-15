import type { MendixApp } from './types';

const EMAIL_BACKEND_URL = import.meta.env.VITE_EMAIL_BACKEND_URL;

export const sendAlertEmail = async (app: MendixApp): Promise<boolean> => {
    try {
        const response = await fetch(EMAIL_BACKEND_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                subject: `Alert: ${app.name} is ${app.status}`,
                appName: app.name,
                appId: app.id,
                status: app.status,
                cloudProvider: app.cloudProvider,
                environments: (app.environments || []).map(env => ({
                    name: env.name,
                    status: env.status,
                    version: env.version,
                    packageName: env.packageName || '',
                    size: env.size || ''
                }))
            })
        });

        if (!response.ok) {
            console.error('[EmailService] Failed to send:', response.statusText);
            return false;
        }

        const data = await response.json();
        if (data.disabled) {
            console.log('[EmailService] Email alerts are disabled on the server.');
            return false;
        }

        console.log(`[EmailService] Sent: ${data.messageId}`);
        return true;
    } catch (error) {
        console.error('[EmailService] Network error:', error);
        return false;
    }
};
