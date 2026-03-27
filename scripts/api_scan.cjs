
require('dotenv').config();
const axios = require('axios');

const PAT = process.env.VITE_MENDIX_PAT;
const appId = 'ba42e8bc-188a-437c-94b4-50624e417476';
const envId = '2d851e02-d008-479c-bbd5-edfd86471419'; // Production

const endpoints = [
    'network',
    'networksettings',
    'network-settings',
    'outgoingcertificates',
    'outgoing-certificates',
    'certificates/outgoing',
    'outgoingconnections',
    'outgoing-connections',
    'settings',
    'configuration',
    'runtime',
    'details',
    'metadata'
];

async function scan() {
    for (const e of endpoints) {
        const url = `https://deploy.mendix.com/api/v4/apps/${appId}/environments/${envId}/${e}`;
        console.log(`Trying ${e}...`);
        try {
            const resp = await axios.get(url, {
                headers: { 'Authorization': `MxToken ${PAT}` }
            });
            console.log(`FOUND ${e}! Output:`, JSON.stringify(resp.data, null, 2).substring(0, 500));
        } catch (err) {
            // console.log(`FAILED ${e}`);
        }
    }
}

scan();
