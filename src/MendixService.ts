import axios from 'axios';
import type { MendixApp } from './types';

const PAT = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env.VITE_MENDIX_PAT : process.env.VITE_MENDIX_PAT;
const MENDIX_DEPLOY_BASE = (typeof import.meta !== 'undefined' && import.meta.env) ? '/mendix-deploy' : 'https://deploy.mendix.com';
const MENDIX_REPO_BASE = (typeof import.meta !== 'undefined' && import.meta.env) ? '/mendix-repo' : 'https://repository.api.mendix.com';

/**
 * Fetches all deployment packages for an application.
 * Packages usually contain the full technical version (e.g. 10.24.8.80126).
 */
const fetchPackages = async (appId: string): Promise<any[]> => {
    try {
        const resp = await axios.get(`${MENDIX_DEPLOY_BASE}/api/v4/apps/${appId}/packages`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        const data = resp.data.Packages || resp.data.packages || resp.data.items || resp.data || [];

        // Debug logging for specific app - log full response structure
        if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
            console.log(`[DEBUG] Full packages response for ${appId}:`, JSON.stringify(resp.data, null, 2));
        }

        return Array.isArray(data) ? data : [];
    } catch (err) {
        console.warn(`[MendixService] fetchPackages failed for ${appId}:`, err);
        return [];
    }
};

/**
 * Fetches app details including environments with package information.
 */
const fetchAppWithEnvironments = async (appId: string): Promise<any> => {
    try {
        const resp = await axios.get(`${MENDIX_DEPLOY_BASE}/api/v4/apps/${appId}`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });

        // Debug logging for specific app - log full response structure
        if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
            console.log(`[DEBUG] Full app details response for ${appId}:`, JSON.stringify(resp.data, null, 2));
        }

        return resp.data;
    } catch (err) {
        console.warn(`[MendixService] fetchAppWithEnvironments failed for ${appId}:`, err);
        return null;
    }
};

/**
 * Fetches environment list for an application.
 * Environment objects reference specific packages that are deployed.
 */
const fetchEnvironments = async (appId: string): Promise<any[]> => {
    try {
        const resp = await axios.get(`${MENDIX_DEPLOY_BASE}/api/v4/apps/${appId}/environments`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        const envsData = resp.data.Environments || resp.data.environments || resp.data || [];
        if (!Array.isArray(envsData)) return [];

        // Debug logging for specific app - log full response structure
        if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
            console.log(`[DEBUG] Full environments response for ${appId}:`, JSON.stringify(resp.data, null, 2));
        }

        const result = [];
        for (const env of envsData) {
            const e = env as any;
            const envId = e.id || e.Id || e.uuid || e.EnvironmentId;

            // Fetch detailed environment info to get the deployed package
            let detailedEnv = e;
            let packageId = null;
            let version = 'N/A';

            if (envId) {
                try {
                    const detailResp = await axios.get(`${MENDIX_DEPLOY_BASE}/api/v4/apps/${appId}/environments/${envId}`, {
                        headers: { 'Authorization': `MxToken ${PAT}` }
                    });

                    if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
                        console.log(`[DEBUG] Detailed environment ${e.name}:`, JSON.stringify(detailResp.data, null, 2));
                    }

                    detailedEnv = detailResp.data;

                    // Extract package ID and version from detailed environment response
                    // Check various possible field names for package information
                    packageId = detailedEnv.PackageId || detailedEnv.packageId ||
                        detailedEnv.ActivePackage?.PackageId || detailedEnv.ActivePackage?.Id ||
                        detailedEnv.activePackage?.PackageId || detailedEnv.activePackage?.Id;

                    // Try to get version from various sources
                    version = detailedEnv.ActivePackage?.MendixVersion ||
                        detailedEnv.ActivePackage?.Version ||
                        detailedEnv.ActivePackage?.mendixVersion ||
                        detailedEnv.mendixVersion || detailedEnv.MendixVersion ||
                        detailedEnv.runtimeVersion || detailedEnv.RuntimeVersion ||
                        detailedEnv.version || detailedEnv.Version ||
                        detailedEnv.runtime?.version || detailedEnv.runtime?.Version ||
                        'N/A';

                    // If still N/A, try to get from runtime metadata
                    if (version === 'N/A' && detailedEnv.runtime) {
                        version = detailedEnv.runtime.version || detailedEnv.runtime.Version ||
                            detailedEnv.runtime.mendixVersion || detailedEnv.runtime.MendixVersion ||
                            detailedEnv.runtime.runtimeVersion || detailedEnv.runtime.RuntimeVersion ||
                            'N/A';
                    }

                    // Try fetching runtime metadata separately
                    if (version === 'N/A') {
                        try {
                            const runtimeResp = await axios.get(`${MENDIX_DEPLOY_BASE}/api/v4/apps/${appId}/environments/${envId}/runtime`, {
                                headers: { 'Authorization': `MxToken ${PAT}` }
                            });

                            if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
                                console.log(`[DEBUG] Runtime metadata for ${e.name}:`, JSON.stringify(runtimeResp.data, null, 2));
                            }

                            const runtimeData = runtimeResp.data;
                            version = runtimeData.version || runtimeData.Version ||
                                runtimeData.mendixVersion || runtimeData.MendixVersion ||
                                runtimeData.runtimeVersion || runtimeData.RuntimeVersion ||
                                'N/A';

                            if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
                                console.log(`[DEBUG] Extracted version from runtime metadata for ${e.name}:`, version);
                            }
                        } catch (runtimeErr) {
                            console.warn(`[MendixService] Failed to fetch runtime metadata for environment ${e.name}:`, runtimeErr);
                        }
                    } else {
                        if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
                            console.log(`[DEBUG] Skipping runtime metadata fetch for ${e.name}, version already set:`, version);
                        }
                    }
                } catch (detailErr) {
                    console.warn(`[MendixService] Failed to fetch details for environment ${e.name}:`, detailErr);
                }
            }

            // Debug logging for specific app
            if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
                console.log(`[DEBUG] Environment ${e.name}:`, {
                    name: e.name,
                    fullEnv: e,
                    detailedEnv,
                    extractedVersion: version,
                    packageId
                });
            }

            result.push({
                id: envId,
                packageId: packageId,
                name: e.name || e.Name || 'Unknown',
                status: (e.state === 'running' || e.Status === 'running' || e.Status === 'STARTED' || e.status === 'Running') ? 'Running' : 'Stopped',
                url: e.url || e.Url || '',
                version: version,
                size: e.cloudResourcePack || e.resourcePack || e.size || e.Size || e.planName || 'Standard'
            });
        }
        return result;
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

/**
 * Fallback to look up version in repository if environments aren't providing it.
 */
const fetchRuntimeVersionFromRepo = async (appId: string): Promise<string> => {
    const branches = ['main', 'trunk', 'master'];
    for (const b of branches) {
        try {
            const resp = await axios.get(`${MENDIX_REPO_BASE}/v1/repositories/${appId}/branches/${b}`, {
                headers: { 'Authorization': `MxToken ${PAT}` }
            });
            if (resp.data?.latestCommit?.mendixVersion) return resp.data.latestCommit.mendixVersion;
        } catch { continue; }
    }
    return 'N/A';
};

export const fetchRawApps = async (): Promise<Partial<MendixApp>[]> => {
    try {
        const resp = await axios.get(`${MENDIX_DEPLOY_BASE}/api/v4/apps`, {
            headers: { 'Authorization': `MxToken ${PAT}` }
        });
        const items = resp.data.apps || resp.data.Apps || resp.data.items || resp.data.Items || (Array.isArray(resp.data) ? resp.data : []);
        if (!Array.isArray(items)) return [];

        const result: Partial<MendixApp>[] = [];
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
        return result;
    } catch {
        return [];
    }
};

export const fetchAppDetails = async (appId: string, baseInfo: Partial<MendixApp>): Promise<MendixApp> => {
    try {
        const [environments, repoVersion, packages, appDetails] = await Promise.all([
            fetchEnvironments(appId),
            fetchRuntimeVersionFromRepo(appId),
            fetchPackages(appId),
            fetchAppWithEnvironments(appId)
        ]);

        // Debug logging for specific app
        if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
            console.log(`[DEBUG] Packages for ${appId}:`, packages);
            console.log(`[DEBUG] Repo version for ${appId}:`, repoVersion);
            console.log(`[DEBUG] App details for ${appId}:`, appDetails);
        }

        // 1. Build a map of Package ID to exact Technical Version
        const packageIdMap = new Map<string, string>();
        const packageVersionMap = new Map<string, string>(); // Fallback map using generic version as key if needed

        for (const pkg of packages) {
            const p = pkg as any;
            const id = p.PackageId || p.packageId || p.id || p.Id || p.uuid;
            // Priority: MendixVersion (full technical version) -> TechnicalVersion -> BuildVersion -> Version
            const techVer = p.MendixVersion || p.mendixVersion || p.TechnicalVersion || p.BuildVersion || p.Version || p.version;
            const ver = p.Version || p.version || techVer; // Use as fallback key

            if (id && techVer) packageIdMap.set(String(id), String(techVer));
            if (ver && techVer) packageVersionMap.set(String(ver), String(techVer));
        }

        // Debug logging for specific app
        if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
            console.log(`[DEBUG] Package ID Map:`, Object.fromEntries(packageIdMap));
            console.log(`[DEBUG] Package Version Map:`, Object.fromEntries(packageVersionMap));
        }

        // 2. Build a map of Environment ID to Package ID from app details
        const envToPackageMap = new Map<string, string>();
        if (appDetails && appDetails.Environments) {
            for (const env of appDetails.Environments) {
                const e = env as any;
                const envId = e.id || e.Id || e.EnvironmentId || e.environmentId;
                const pkgId = e.PackageId || e.packageId || e.package?.PackageId || e.package?.id;

                if (envId && pkgId) {
                    envToPackageMap.set(String(envId), String(pkgId));
                }
            }
        }

        // Debug logging for specific app
        if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
            console.log(`[DEBUG] Environment to Package Map:`, Object.fromEntries(envToPackageMap));
        }

        // 3. Resolve the specific version for EACH environment
        for (const env of environments) {
            const e = env as any;

            // Debug logging for specific app - before resolution
            if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
                console.log(`[DEBUG] BEFORE resolution for ${e.name}:`, {
                    envId: e.id,
                    packageId: e.packageId,
                    initialVersion: e.version,
                    repoVersion,
                    mappedPackageId: envToPackageMap.get(String(e.id))
                });
            }

            // Priority 1: Use deployment mapping to get package ID, then lookup version
            let resolvedTechVer = null;
            const mappedPkgId = envToPackageMap.get(String(e.id));
            if (mappedPkgId) {
                resolvedTechVer = packageIdMap.get(mappedPkgId);
            }

            // Priority 2: Direct Technical Lookup by Package ID (from environment)
            if (!resolvedTechVer && e.packageId) {
                resolvedTechVer = packageIdMap.get(String(e.packageId));
            }

            // Priority 3: Technical Lookup by existing Version string (sometimes they match a label)
            if (!resolvedTechVer && e.version && e.version !== 'N/A') {
                resolvedTechVer = packageVersionMap.get(String(e.version));

                // Priority 3.5: Try partial version matching (e.g., "10.12.0" matches "10.12.0.80126")
                if (!resolvedTechVer) {
                    const versionPrefix = String(e.version);
                    for (const [pkgVer, techVer] of packageVersionMap.entries()) {
                        if (pkgVer.startsWith(versionPrefix) || versionPrefix.startsWith(pkgVer)) {
                            resolvedTechVer = techVer;
                            break;
                        }
                    }
                }
            }

            // Debug logging for specific app - after resolution
            if (appId === '8f0167d6-8a36-49a2-8cb0-9f27800bc13d') {
                console.log(`[DEBUG] AFTER resolution for ${e.name}:`, {
                    envId: e.id,
                    packageId: e.packageId,
                    initialVersion: e.version,
                    mappedPackageId: envToPackageMap.get(String(e.id)),
                    resolvedTechVer,
                    finalVersion: resolvedTechVer || e.version
                });
            }

            // Final assignment for the environment
            if (resolvedTechVer && resolvedTechVer !== 'N/A') {
                e.version = resolvedTechVer;
            } else {
                // If no version was resolved, use repo version as fallback
                e.version = repoVersion || 'N/A';
            }
        }

        // Determine general Mendix label (Major.Minor) for the primary card header
        const firstEnvWithVer = environments.find((e: any) => e.version && e.version !== 'N/A');
        const displayVer = firstEnvWithVer ? firstEnvWithVer.version : repoVersion;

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
