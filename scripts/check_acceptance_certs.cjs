
require('dotenv').config();
const axios = require('axios');

const PAT = process.env.VITE_MENDIX_PAT;
const appId = 'ba42e8bc-188a-437c-94b4-50624e417476';
const envId = 'af804764-cc81-4135-86ca-62007eb75a6b'; // Acceptance

const endpoints = [
    'certificates',
    'outgoing-certificates',
    'outgoingcertificates',
    'network/certificates',
    'network/outgoing-certificates',
    'bindedcertificates'
];

async function check() {
    console.log(`Checking Acceptance Environment: ${envId}`);
    for (const e of endpoints) {
        const url = `https://deploy.mendix.com/api/v4/apps/${appId}/environments/${envId}/${e}`;
        console.log(`Trying ${e}...`);
        try {
            const resp = await axios.get(url, {
                headers: { 'Authorization': `MxToken ${PAT}` }
            });
            console.log(`SUCCESS [${e}]:`, JSON.stringify(resp.data, null, 2));
        } catch (err) {
            // console.log(`FAILED [${e}]: ${err.response?.status || err.message}`);
        }
    }
}

check();
