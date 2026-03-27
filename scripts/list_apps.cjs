
require('dotenv').config();
const axios = require('axios');

const PAT = process.env.VITE_MENDIX_PAT;

async function listApps() {
    try {
        console.log('[APPS] Fetching all applications...');
        const resp = await axios.get('https://deploy.mendix.com/api/v4/apps', {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        const apps = resp.data.apps || resp.data.Apps || resp.data.items || resp.data || [];
        console.log('[APPS] Found', apps.length, 'apps.');
        
        apps.forEach(app => {
            console.log(`- ${app.name} (${app.id || app.appId})`);
        });
    } catch (err) {
        console.error('[APPS] Error:', err.response?.data || err.message);
    }
}

listApps();
