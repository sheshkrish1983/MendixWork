import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { fetchRawApps, fetchAppDetails } from '../MendixService';
import type { MendixApp } from '../types';

// Mock axios
vi.mock('axios');

describe('MendixService - Version Detection Regression Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('fetchRawApps', () => {
        it('should fetch and parse apps list correctly', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Test App 1',
                    lastPublishedDate: '2024-01-01',
                    region: 'us-east-1',
                    technicalContact: { name: 'John Doe' }
                },
                {
                    id: 'app-2',
                    name: 'Test App 2',
                    LastPublishedDate: '2024-01-02',
                    Region: 'eu-west-1',
                    TechnicalContact: { Name: 'Jane Doe' }
                }
            ];

            vi.mocked(axios.get).mockResolvedValue({ data: { apps: mockApps } });

            const result = await fetchRawApps();

            expect(result).toHaveLength(2);
            expect(result[0]).toEqual({
                id: 'app-1',
                name: 'Test App 1',
                status: 'Checking',
                lastDeploy: '2024-01-01',
                cloudProvider: 'us-east-1',
                owner: 'John Doe'
            });
            expect(result[1]).toEqual({
                id: 'app-2',
                name: 'Test App 2',
                status: 'Checking',
                lastDeploy: '2024-01-02',
                cloudProvider: 'eu-west-1',
                owner: 'Jane Doe'
            });
        });

        it('should handle empty apps list', async () => {
            vi.mocked(axios.get).mockResolvedValue({ data: { apps: [] } });

            const result = await fetchRawApps();

            expect(result).toEqual([]);
        });

        it('should handle API errors gracefully', async () => {
            vi.mocked(axios.get).mockRejectedValue(new Error('API Error'));

            const result = await fetchRawApps();

            expect(result).toEqual([]);
        });
    });

    describe('fetchAppDetails - Version Resolution', () => {
        const baseApp: Partial<MendixApp> = {
            id: 'test-app-id',
            name: 'Test App',
            status: 'Checking',
            lastDeploy: '2024-01-01',
            cloudProvider: 'us-east-1',
            owner: 'Test Owner'
        };

        it('should resolve version from package ID mapping (Priority 1)', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'running',
                    url: 'https://test.com',
                    version: 'N/A',
                    packageId: 'pkg-1',
                    status: 'Running',
                    size: 'Standard'
                }
            ];

            const mockPackages = [
                {
                    PackageId: 'pkg-1',
                    MendixVersion: '10.12.0.80126'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: [
                    {
                        id: 'env-1',
                        PackageId: 'pkg-1'
                    }
                ]
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } }) // fetchEnvironments
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } }) // fetchRuntimeVersionFromRepo
                .mockResolvedValueOnce({ data: { Packages: mockPackages } }) // fetchPackages
                .mockResolvedValueOnce({ data: mockAppDetails }); // fetchAppWithEnvironments

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.environments[0].version).toBe('10.12.0.80126');
        });

        it('should resolve version from direct package ID lookup (Priority 2)', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'running',
                    url: 'https://test.com',
                    version: 'N/A',
                    packageId: 'pkg-1',
                    status: 'Running',
                    size: 'Standard'
                }
            ];

            const mockPackages = [
                {
                    PackageId: 'pkg-1',
                    MendixVersion: '10.12.0.80126'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } })
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } })
                .mockResolvedValueOnce({ data: { Packages: mockPackages } })
                .mockResolvedValueOnce({ data: mockAppDetails });

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.environments[0].version).toBe('10.12.0.80126');
        });

        it('should resolve version from partial version matching (Priority 3.5)', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'running',
                    url: 'https://test.com',
                    version: '10.12.0',
                    packageId: null,
                    status: 'Running',
                    size: 'Standard'
                }
            ];

            const mockPackages = [
                {
                    PackageId: 'pkg-1',
                    Version: '10.12.0',
                    MendixVersion: '10.12.0.80126'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } })
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } })
                .mockResolvedValueOnce({ data: { Packages: mockPackages } })
                .mockResolvedValueOnce({ data: mockAppDetails });

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.environments[0].version).toBe('10.12.0.80126');
        });

        it('should fall back to repo version when packages API returns 404 (Regression Test)', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'running',
                    url: 'https://test.com',
                    dbVersion: '15.13',
                    planName: 'S20',
                    version: 'N/A',
                    packageId: null,
                    status: 'Running',
                    size: 'S20'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            // Mock the detailed environment fetch (returns 404 for runtime metadata)
            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } }) // fetchEnvironments
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } }) // fetchRuntimeVersionFromRepo
                .mockRejectedValueOnce({ response: { status: 404 } }) // fetchPackages - 404
                .mockResolvedValueOnce({ data: mockAppDetails }); // fetchAppWithEnvironments

            // Mock detailed environment fetch (returns 404 for runtime metadata)
            vi.mocked(axios.get)
                .mockRejectedValueOnce({ response: { status: 404 } }); // runtime metadata - 404

            const result = await fetchAppDetails('test-app-id', baseApp);

            // Should fall back to repo version
            expect(result.environments[0].version).toBe('11.6.3');
        });

        it('should handle multiple environments with different version sources', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'running',
                    url: 'https://test.com',
                    version: 'N/A',
                    packageId: 'pkg-1',
                    status: 'Running',
                    size: 'Standard'
                },
                {
                    id: 'env-2',
                    name: 'Acceptance',
                    state: 'running',
                    url: 'https://test-acc.com',
                    version: '10.12.0',
                    packageId: null,
                    status: 'Running',
                    size: 'Standard'
                }
            ];

            const mockPackages = [
                {
                    PackageId: 'pkg-1',
                    MendixVersion: '10.12.0.80126'
                },
                {
                    PackageId: 'pkg-2',
                    Version: '10.12.0',
                    MendixVersion: '10.12.0.80126'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } })
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } })
                .mockResolvedValueOnce({ data: { Packages: mockPackages } })
                .mockResolvedValueOnce({ data: mockAppDetails });

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.environments[0].version).toBe('10.12.0.80126');
            expect(result.environments[1].version).toBe('10.12.0.80126');
        });

        it('should determine correct app status based on environment states', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'running',
                    url: 'https://test.com',
                    version: '10.12.0',
                    packageId: null,
                    status: 'Running',
                    size: 'Standard'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } })
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } })
                .mockResolvedValueOnce({ data: { Packages: [] } })
                .mockResolvedValueOnce({ data: mockAppDetails });

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.status).toBe('Healthy');
        });

        it('should set status to Warning for non-free apps with no running environments', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'stopped',
                    url: 'https://test.com',
                    version: '10.12.0',
                    packageId: null,
                    status: 'Stopped',
                    size: 'Standard'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } })
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } })
                .mockResolvedValueOnce({ data: { Packages: [] } })
                .mockResolvedValueOnce({ data: mockAppDetails });

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.status).toBe('Warning');
        });

        it('should set status to Checking for free/sandbox apps', async () => {
            const freeBaseApp: Partial<MendixApp> = {
                ...baseApp,
                cloudProvider: 'Free App'
            };

            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Sandbox',
                    state: 'stopped',
                    url: 'https://test.com',
                    version: '10.12.0',
                    packageId: null,
                    status: 'Stopped',
                    size: 'Standard'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } })
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } })
                .mockResolvedValueOnce({ data: { Packages: [] } })
                .mockResolvedValueOnce({ data: mockAppDetails });

            const result = await fetchAppDetails('test-app-id', freeBaseApp);

            expect(result.status).toBe('Checking');
        });

        it('should handle API errors and set status to Down', async () => {
            vi.mocked(axios.get).mockRejectedValue(new Error('API Error'));

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.status).toBe('Down');
        });

        it('should extract major.minor version for display', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'running',
                    url: 'https://test.com',
                    version: '10.12.0.80126',
                    packageId: null,
                    status: 'Running',
                    size: 'Standard'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } })
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } })
                .mockResolvedValueOnce({ data: { Packages: [] } })
                .mockResolvedValueOnce({ data: mockAppDetails });

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.mendixVersion).toBe('Mendix 10.12');
            expect(result.runtimeVersion).toBe('10.12.0.80126');
        });
    });

    describe('Edge Cases', () => {
        it('should handle environment with no version information at all', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'running',
                    url: 'https://test.com',
                    version: 'N/A',
                    packageId: null,
                    status: 'Running',
                    size: 'Standard'
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } })
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } })
                .mockResolvedValueOnce({ data: { Packages: [] } })
                .mockResolvedValueOnce({ data: mockAppDetails });

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.environments[0].version).toBe('11.6.3');
        });

        it('should handle malformed package data', async () => {
            const mockEnvironments = [
                {
                    id: 'env-1',
                    name: 'Production',
                    state: 'running',
                    url: 'https://test.com',
                    version: 'N/A',
                    packageId: 'pkg-1',
                    status: 'Running',
                    size: 'Standard'
                }
            ];

            const mockPackages = [
                {
                    PackageId: 'pkg-1',
                    // Missing MendixVersion
                }
            ];

            const mockAppDetails = {
                id: 'test-app-id',
                name: 'Test App',
                Environments: []
            };

            vi.mocked(axios.get)
                .mockResolvedValueOnce({ data: { Environments: mockEnvironments } })
                .mockResolvedValueOnce({ data: { latestCommit: { mendixVersion: '11.6.3' } } })
                .mockResolvedValueOnce({ data: { Packages: mockPackages } })
                .mockResolvedValueOnce({ data: mockAppDetails });

            const result = await fetchAppDetails('test-app-id', baseApp);

            expect(result.environments[0].version).toBe('11.6.3');
        });
    });
});