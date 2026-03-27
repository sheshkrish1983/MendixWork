
require('dotenv').config();
const axios = require('axios');

const PAT = process.env.VITE_MENDIX_PAT;
const appId = 'ba42e8bc-188a-437c-94b4-50624e417476';

async function fetchCerts() {
    try {
        console.log(`[CERT] Fetching environments for app: ${appId}...`);
        const envResp = await axios.get(`https://deploy.mendix.com/api/v4/apps/${appId}/environments`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        
        const envs = envResp.data.Environments || envResp.data.environments || envResp.data || [];
        if (!Array.isArray(envs)) {
            console.log('[CERT] No environments found or unexpected format:', envResp.data);
            return;
        }

        for (const env of envs) {
            const envId = env.id || env.Id || env.uuid || env.EnvironmentId || env.UUID;
            const envName = env.name || env.Name || 'Unknown';
            
            console.log(`[CERT] Fetching certificates for environment ${envName} (${envId})...`);
            try {
                const certResp = await axios.get(`https://deploy.mendix.com/api/v4/apps/${appId}/environments/${envId}/certificates`, {
                    headers: { 'Authorization': `MxToken ${PAT}` }
                });
                console.log(`[CERT] Response for ${envName}:`, JSON.stringify(certResp.data, null, 2));
            } catch (certErr) {
                console.warn(`[CERT] Failed to fetch certs for ${envName}:`, certErr.response?.data || certErr.message);
            }
        }
    } catch (err) {
        console.error('[CERT] General error:', err.response?.data || err.message);
    }
}

fetchCerts();
