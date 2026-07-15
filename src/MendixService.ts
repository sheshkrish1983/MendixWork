import axios from 'axios';
import type { MendixApp } from './types';

const PAT = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env.VITE_MENDIX_PAT : process.env.VITE_MENDIX_PAT;
const MENDIX_DEPLOY_BASE = (typeof import.meta !== 'undefined' && import.meta.env) ? '/mendix-deploy' : 'https://deploy.mendix.com';
const MENDIX_CLOUD_BASE = (typeof import.meta !== 'undefined' && import.meta.env) ? '/mendix-cloud' : 'https://cloud.home.mendix.com';

/**
 * Fetches environment list using the v3 Cloud API which includes
 * per-environment package data (runtimeVersion, fileName).
 */
const fetchEnvironments = async (appId: string): Promise<any[]> => {
    try {
        const resp = await axios.get(`${MENDIX_CLOUD_BASE}/api/v3/apps/${appId}/environments`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        const envsData = resp.data.environments || resp.data.Environments || resp.data || [];
        if (!Array.isArray(envsData)) return [];

        return envsData.map((env: any) => ({
            id: env.id,
            name: env.name || 'Unknown',
            status: (env.hasState === 'running' || env.state === 'running') ? 'Running' : 'Stopped',
            url: env.url || '',
            version: env.package?.runtimeVersion || 'N/A',
            packageName: env.package?.fileName || '',
            size: env.plan?.name || env.planName || 'Standard'
        }));
    } catch (err) {
        console.warn(`[MendixService] fetchEnvironments failed for ${appId}:`, err);
        return [];
    }
};

/**
 * Fetches certificates for an environment.
 */
export const fetchCertificates = async (appId: string, envId: string): Promise<any[]> => {
    try {
        const resp = await axios.get(`${MENDIX_DEPLOY_BASE}/api/v4/apps/${appId}/environments/${envId}/certificates`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        const data = resp.data.certificates || resp.data.Certificates || resp.data || [];
        return Array.isArray(data) ? data : [];
    } catch (err) {
        console.warn(`[MendixService] fetchCertificates failed for ${appId}/${envId}:`, err);
        return [];
    }
};

/**
 * Fetches custom domains for an environment.
 */
export const fetchCustomDomains = async (appId: string, envId: string): Promise<any[]> => {
    const endpoints = ['custom-domains', 'customdomains'];
    for (const e of endpoints) {
        try {
            const resp = await axios.get(`${MENDIX_DEPLOY_BASE}/api/v4/apps/${appId}/environments/${envId}/${e}`, {
                headers: { 'Authorization': `MxToken ${PAT}` }
            });
            const data = resp.data.CustomDomains || resp.data.customDomains || resp.data || [];
            if (Array.isArray(data)) return data;
        } catch (err) {
            continue;
        }
    }
    return [];
};

export const fetchRawApps = async (): Promise<Partial<MendixApp>[]> => {
    const result: Partial<MendixApp>[] = [];
    const PAGE_SIZE = 100;
    let offset = 0;

    try {
        while (true) {
            const resp = await axios.get(`${MENDIX_DEPLOY_BASE}/api/v4/apps`, {
                params: { offset, limit: PAGE_SIZE },
                headers: { 'Authorization': `MxToken ${PAT}` }
            });

            const items = resp.data.apps || resp.data.Apps || resp.data.items || resp.data.Items || (Array.isArray(resp.data) ? resp.data : []);
            if (!Array.isArray(items) || items.length === 0) break;

            for (const item of items) {
                const i = item as any;
                result.push({
                    id: i.id || i.appId || i.AppId || i.Uuid,
                    name: i.name || i.appName || i.AppName || 'Unknown App',
                    status: 'Checking',
                    lastDeploy: i.lastPublishedDate || i.LastPublishedDate || 'N/A',
                    cloudProvider: i.region || i.Region || '...',
                    owner: i.technicalContact?.name || i.TechnicalContact?.Name || 'Enterprise'
                });
            }

            const total = resp.data.total ?? resp.data.Total ?? resp.data.count ?? result.length;
            offset += items.length;
            if (offset >= total) break;
        }

        return result;
    } catch {
        return result.length > 0 ? result : [];
    }
};

export const fetchAppDetails = async (appId: string, baseInfo: Partial<MendixApp>): Promise<MendixApp> => {
    try {
        const environments = await fetchEnvironments(appId);

        const firstEnvWithVer = environments.find((e: any) => e.version && e.version !== 'N/A');
        const displayVer = firstEnvWithVer ? firstEnvWithVer.version : 'N/A';

        const vMatch = displayVer.match(/^(\d+\.\d+)/);
        const majorMinor = vMatch ? `Mendix ${vMatch[1]}` : (displayVer === 'N/A' ? 'Unknown' : displayVer);

        const isRunning = environments.some((e: any) => e.status === 'Running');
        const region = baseInfo.cloudProvider || '';
        const isFree = region.includes('Free') || region.includes('Sandbox');

        return {
            ...baseInfo,
            id: appId,
            name: baseInfo.name || 'Unknown',
            status: isRunning ? 'Healthy' : (isFree ? 'Checking' : 'Warning'),
            mendixVersion: majorMinor,
            runtimeVersion: displayVer,
            environments: environments,
            cloudProvider: region.includes('siemens') ? 'Siemens Private Cloud' : (isFree ? 'Free App' : 'Mendix Cloud'),
            owner: baseInfo.owner || 'Enterprise Team'
        } as MendixApp;
    } catch (e) {
        console.warn(`[MendixService] fetchAppDetails failed for ${appId}:`, e);
        return { ...baseInfo, status: 'Down' } as MendixApp;
    }
};

export const fetchApps = async (): Promise<MendixApp[]> => {
    const raw = await fetchRawApps();
    const promises: Promise<MendixApp>[] = [];
    for (const r of raw) {
        if (r.id) promises.push(fetchAppDetails(r.id, r));
    }
    return Promise.all(promises.slice(0, 10));
};
