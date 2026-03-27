
require('dotenv').config();
const axios = require('axios');

const PAT = process.env.VITE_MENDIX_PAT;
const appId = 'ba42e8bc-188a-437c-94b4-50624e417476';
const envId = '2d851e02-d008-479c-bbd5-edfd86471419'; // Production

async function getKeys() {
    const url = `https://deploy.mendix.com/api/v4/apps/${appId}/environments/${envId}`;
    try {
        const resp = await axios.get(url, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        console.log("Environment Keys:", Object.keys(resp.data));
        console.log("Full Object:", JSON.stringify(resp.data, null, 2));
    } catch (err) {
        console.error("Error:", err.response?.data || err.message);
    }
}

getKeys();
