
require('dotenv').config();
const axios = require('axios');
const https = require('https');

const PAT = process.env.VITE_MENDIX_PAT;
const appId = 'ba42e8bc-188a-437c-94b4-50624e417476';

async function getEnvs() {
    const url = `https://deploy.mendix.com/api/v4/apps/${appId}/environments`;
    const resp = await axios.get(url, { headers: { 'Authorization': `MxToken ${PAT}` } });
    return resp.data.Environments || resp.data.environments || [];
}

async function getApiCerts(envId) {
    const endpoints = ['custom-domains', 'customdomains'];
    for (const e of endpoints) {
        const url = `https://deploy.mendix.com/api/v4/apps/${appId}/environments/${envId}/${e}`;
        try {
            const resp = await axios.get(url, { headers: { 'Authorization': `MxToken ${PAT}` } });
            console.log(`[API] SUCCESS with ${e} for ${envId}`);
            return resp.data;
        } catch (err) {
            // console.log(`[API] FAILED with ${e} for ${envId}`);
        }
    }
    return null;
}

function getSslCert(hostname) {
    return new Promise((resolve, reject) => {
        const domain = hostname.replace(/^https?:\/\//, '');
        const req = https.request({
            host: domain,
            port: 443,
            method: 'GET',
            agent: false,
            timeout: 5000
        }, (res) => {
            const cert = res.socket.getPeerCertificate();
            if (cert && Object.keys(cert).length > 0) {
                resolve({
                    source: 'Direct SSL Handshake',
                    subject: cert.subject.CN,
                    validFrom: cert.valid_from,
                    validTo: cert.valid_to
                });
            } else {
                resolve(null);
            }
            res.on('data', () => {});
        });
        req.on('error', (err) => resolve(null));
        req.on('timeout', () => { req.destroy(); resolve(null); });
        req.end();
    });
}

async function verify() {
    console.log(`Verifying certificates for App: ${appId}`);
    try {
        const envs = await getEnvs();
        for (const env of envs) {
            console.log(`\n--- Environment: ${env.name} (${env.id}) ---`);
            
            // Try API first
            const apiCerts = await getApiCerts(env.id);
            if (apiCerts) {
                console.log("API Data:", JSON.stringify(apiCerts, null, 2));
            } else {
                console.log("API check failed or returned no data.");
            }

            // Always try SSL Handshake as fallback/verified data
            if (env.url) {
                const sslCert = await getSslCert(env.url);
                if (sslCert) {
                    console.log("SSL Handshake Data:", sslCert);
                } else {
                    console.log("SSL Handshake failed.");
                }
            }
        }
    } catch (err) {
        console.error("General error:", err.message);
    }
}

verify();
