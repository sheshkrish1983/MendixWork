import axios from 'axios';
import type { MendixApp } from './types';

// Load PAT from environment variables
const PAT = import.meta.env.VITE_MENDIX_PAT;

// Fetch packages for an app to resolve technical versions
const fetchPackages = async (appId: string) => {
    try {
        const resp = await axios.get(`/mendix-deploy/api/v4/apps/${appId}/packages`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        return resp.data.Packages || resp.data || [];
    } catch {
        return [];
    }
};

// Fetch environment details for a single app
const fetchEnvironments = async (appId: string) => {
    try {
        const resp = await axios.get(`/mendix-deploy/api/v4/apps/${appId}/environments`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        const envs = resp.data.Environments || resp.data || [];
        return envs.map((env: any) => {
            // Exhaustive version search in the base object
            const version = env.mendixVersion ||
                env.MendixVersion ||
                env.runtimeVersion ||
                env.RuntimeVersion ||
                env.version ||
                env.ActivePackage?.MendixVersion ||
                env.ActivePackage?.mendixVersion ||
                env.ActivePackage?.runtimeVersion ||
                env.Package?.MendixVersion ||
                env.Package?.mendixVersion ||
                'N/A';

            return {
                id: env.uuid || env.id || env.Id,
                packageId: env.packageId || env.PackageId || env.ActivePackage?.PackageId || env.ActivePackage?.id,
                name: env.name || env.Name || 'Unknown',
                status: (env.state === 'running' || env.Status === 'running' || env.status === 'Running') ? 'Running' : 'Stopped',
                url: env.url || env.Url || '',
                version: version,
                size: env.cloudResourcePack || env.resourcePack || env.size || env.Size || env.planName || 'Standard'
            };
        });
    } catch {
        return [];
    }
};

// Fetch Mendix runtime version from the Repository API (as a fallback/general indicator)
const fetchRuntimeVersion = async (appId: string): Promise<string> => {
    try {
        const resp = await axios.get(`/mendix-repo/v1/repositories/${appId}/branches/main`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        if (resp.data?.latestCommit?.mendixVersion) return resp.data.latestCommit.mendixVersion;
    } catch { /* continue */ }

    try {
        const resp = await axios.get(`/mendix-repo/v1/repositories/${appId}/branches/trunk`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        if (resp.data?.latestCommit?.mendixVersion) return resp.data.latestCommit.mendixVersion;
    } catch { /* continue */ }

    return 'N/A';
};

export const fetchRawApps = async (): Promise<Partial<MendixApp>[]> => {
    try {
        const response = await axios.get('/mendix-deploy/api/v4/apps', {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        let data = response.data.apps || response.data.Apps || response.data.items || response.data.Items;
        if (!data && Array.isArray(response.data)) data = response.data;
        if (data && Array.isArray(data) && data.length > 0) {
            return data.map((app: any) => ({
                id: app.id || app.appId || app.AppId || app.Uuid,
                name: app.name || app.appName || app.AppName || 'Unknown App',
                status: 'Checking',
                lastDeploy: app.lastPublishedDate || app.LastPublishedDate || 'N/A',
                cloudProvider: app.region || app.Region || 'Detecting...',
                owner: app.technicalContact?.name || app.TechnicalContact?.Name || 'Enterprise'
            }));
        }
        return [];
    } catch {
        return [];
    }
};

// Core details only (Status, Version, Envs) - FAST
export const fetchAppDetails = async (appId: string, baseInfo: Partial<MendixApp>): Promise<MendixApp> => {
    try {
        const [environments, repoVersion, packages] = await Promise.all([
            fetchEnvironments(appId),
            fetchRuntimeVersion(appId),
            fetchPackages(appId)
        ]);

        // Map package IDs to their respective Mendix versions
        const packageMap = new Map();
        packages.forEach((pkg: any) => {
            const id = pkg.PackageId || pkg.packageId || pkg.id;
            const ver = pkg.MendixVersion || pkg.mendixVersion || pkg.version;
            if (id && ver) packageMap.set(id, ver);
        });

        // Resolve the best available technical version for each environment
        environments.forEach((env: any) => {
            if (!env.version || env.version === 'N/A' || env.version === 'Detecting...') {
                // Try package lookup, then fallback to repo version
                const pkgVersion = packageMap.get(env.packageId);
                env.version = pkgVersion || repoVersion;
            }
        });

        // General indicator for the main card (e.g. "Mendix 10.12")
        const displayVersion = environments.find((e: any) => e.version && e.version !== 'N/A')?.version || repoVersion;
        const versionParts = displayVersion.split('.');
        const majorMinor = (versionParts.length >= 2 && versionParts[0] !== 'N/A')
            ? `Mendix ${versionParts[0]}.${versionParts[1]}`
            : (displayVersion === 'N/A' ? 'Unknown' : displayVersion);

        const isRunning = environments.some((e: any) => e.status === 'Running');
        const region = baseInfo.cloudProvider || '';
        const isFree = region.includes('Free') || region.includes('Sandbox');

        return {
            ...baseInfo,
            id: appId,
            name: baseInfo.name || 'Unknown',
            status: isRunning ? 'Healthy' : (isFree ? 'Checking' : 'Warning'),
            mendixVersion: majorMinor,
            runtimeVersion: displayVersion, // This holds the full technical version (e.g. 10.24.8...)
            environments: environments,
            cloudProvider: region.includes('siemens') ? 'Siemens Private Cloud' : (isFree ? 'Free App' : 'Mendix Cloud'),
            owner: baseInfo.owner || 'Enterprise Team'
        } as MendixApp;
    } catch (e) {
        console.warn(`Details failed for ${appId}`, e);
        return { ...baseInfo, status: 'Down' } as MendixApp;
    }
};

export const fetchApps = async (): Promise<MendixApp[]> => {
    const raw = await fetchRawApps();
    return Promise.all(raw.slice(0, 10).map(r => fetchAppDetails(r.id!, r)));
};
