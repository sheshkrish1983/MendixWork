import type { MendixApp } from './types';

const EMAIL_BACKEND_URL = import.meta.env.VITE_EMAIL_BACKEND_URL;
const ALERT_RECIPIENT = import.meta.env.VITE_ALERT_RECIPIENT;

export const sendAlertEmail = async (app: MendixApp): Promise<boolean> => {
    // Call the backend endpoint
    try {
        console.group(`🚨 [EMAIL ALERT SYSTEM] - ${new Date().toISOString()}`);
        console.log(`Sending real email request via backend...`);

        const response = await fetch(EMAIL_BACKEND_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                to: ALERT_RECIPIENT,
                subject: `⚠️ Alert: ${app.name} is ${app.status}`,
                body: `The application "${app.name}" (ID: ${app.id}) is currently in ${app.status} state.
Region: ${app.cloudProvider}
Time: ${new Date().toLocaleString()}

Please investigate immediately.`
            })
        });

        if (!response.ok) {
            console.error('Failed to send email:', response.statusText);
            console.groupEnd();
            return false;
        }

        const data = await response.json();
        console.log(`[EMAIL-BACKEND] Success: ${data.messageId}`);
        console.groupEnd();
        return true;
    } catch (error) {
        console.error('Network error sending alert:', error);
        console.groupEnd();
        return false;
    }
};
