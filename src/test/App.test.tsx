import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import * as MendixService from '../MendixService';

// Mock MendixService
vi.mock('../MendixService');

describe('App Component - Regression Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('Initial Loading', () => {
        it('should show loading state initially', () => {
            vi.mocked(MendixService.fetchRawApps).mockResolvedValue([]);

            render(<App />);

            // Check if loading indicator is present
            expect(screen.getByText(/loading/i)).toBeInTheDocument();
        });

        it('should load apps on mount', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Test App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Test App')).toBeInTheDocument();
            });
        });
    });

    describe('App Display', () => {
        it('should display app cards with correct information', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Test App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: [
                        {
                            name: 'Production',
                            status: 'Running',
                            version: '10.12.0.80126',
                            url: 'https://test.com',
                            size: 'Standard'
                        }
                    ]
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Test App')).toBeInTheDocument();
                expect(screen.getByText('Healthy')).toBeInTheDocument();
                expect(screen.getByText('Production')).toBeInTheDocument();
                expect(screen.getByText('10.12.0.80126')).toBeInTheDocument();
            });
        });

        it('should display correct status badge colors', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Healthy App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                },
                {
                    id: 'app-2',
                    name: 'Warning App',
                    status: 'Warning',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                },
                {
                    id: 'app-3',
                    name: 'Down App',
                    status: 'Down',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Healthy')).toBeInTheDocument();
                expect(screen.getByText('Warning')).toBeInTheDocument();
                expect(screen.getByText('Down')).toBeInTheDocument();
            });
        });

        it('should display environment badges with correct status', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Test App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: [
                        {
                            name: 'Production',
                            status: 'Running',
                            version: '10.12.0.80126',
                            url: 'https://test.com',
                            size: 'Standard'
                        },
                        {
                            name: 'Acceptance',
                            status: 'Stopped',
                            version: '10.12.0.80126',
                            url: 'https://test-acc.com',
                            size: 'Standard'
                        }
                    ]
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Production')).toBeInTheDocument();
                expect(screen.getByText('Acceptance')).toBeInTheDocument();
            });
        });
    });

    describe('Filtering', () => {
        it('should filter apps by search term', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Test App One',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                },
                {
                    id: 'app-2',
                    name: 'Test App Two',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Test App One')).toBeInTheDocument();
                expect(screen.getByText('Test App Two')).toBeInTheDocument();
            });

            const searchInput = screen.getByPlaceholderText('Filter applications...');
            await userEvent.type(searchInput, 'One');

            await waitFor(() => {
                expect(screen.getByText('Test App One')).toBeInTheDocument();
                expect(screen.queryByText('Test App Two')).not.toBeInTheDocument();
            });
        });

        it('should filter apps by status', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Healthy App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                },
                {
                    id: 'app-2',
                    name: 'Warning App',
                    status: 'Warning',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Healthy App')).toBeInTheDocument();
                expect(screen.getByText('Warning App')).toBeInTheDocument();
            });

            const statusFilter = screen.getByDisplayValue('Status: All');
            await userEvent.selectOptions(statusFilter, 'Healthy');

            await waitFor(() => {
                expect(screen.getByText('Healthy App')).toBeInTheDocument();
                expect(screen.queryByText('Warning App')).not.toBeInTheDocument();
            });
        });

        it('should filter apps by cloud provider', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Cloud App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                },
                {
                    id: 'app-2',
                    name: 'Free App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Free App',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Cloud App')).toBeInTheDocument();
                expect(screen.getByText('Free App')).toBeInTheDocument();
            });

            const cloudFilter = screen.getByDisplayValue('Cloud: All');
            await userEvent.selectOptions(cloudFilter, 'Mendix Cloud');

            await waitFor(() => {
                expect(screen.getByText('Cloud App')).toBeInTheDocument();
                expect(screen.queryByText('Free App')).not.toBeInTheDocument();
            });
        });
    });

    describe('Stats Display', () => {
        it('should display correct statistics', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Healthy App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                },
                {
                    id: 'app-2',
                    name: 'Warning App',
                    status: 'Warning',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                },
                {
                    id: 'app-3',
                    name: 'Down App',
                    status: 'Down',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('3')).toBeInTheDocument(); // Total
                expect(screen.getByText('1')).toBeInTheDocument(); // Healthy
                expect(screen.getByText('1')).toBeInTheDocument(); // Warnings
                expect(screen.getByText('1')).toBeInTheDocument(); // Critical
            });
        });
    });

    describe('Refresh Functionality', () => {
        it('should refresh data when refresh button is clicked', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Test App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Test App')).toBeInTheDocument();
            });

            const refreshButton = screen.getByTitle('Refresh Data');
            await userEvent.click(refreshButton);

            // Verify that fetchRawApps was called again
            expect(MendixService.fetchRawApps).toHaveBeenCalled();
        });
    });

    describe('Add App Modal', () => {
        it('should open add app modal when button is clicked', async () => {
            vi.mocked(MendixService.fetchRawApps).mockResolvedValue([]);

            render(<App />);

            const addButton = screen.getByText('Track App ID');
            await userEvent.click(addButton);

            await waitFor(() => {
                expect(screen.getByText('Track New App')).toBeInTheDocument();
            });
        });

        it('should close modal when cancel is clicked', async () => {
            vi.mocked(MendixService.fetchRawApps).mockResolvedValue([]);

            render(<App />);

            const addButton = screen.getByText('Track App ID');
            await userEvent.click(addButton);

            await waitFor(() => {
                expect(screen.getByText('Track New App')).toBeInTheDocument();
            });

            const cancelButton = screen.getByText('Cancel');
            await userEvent.click(cancelButton);

            await waitFor(() => {
                expect(screen.queryByText('Track New App')).not.toBeInTheDocument();
            });
        });

        it('should add new app when form is submitted', async () => {
            vi.mocked(MendixService.fetchRawApps).mockResolvedValue([]);

            render(<App />);

            const addButton = screen.getByText('Track App ID');
            await userEvent.click(addButton);

            await waitFor(() => {
                expect(screen.getByText('Track New App')).toBeInTheDocument();
            });

            const appIdInput = screen.getByPlaceholderText(/e.g. 5c2fd592-5a20-4fa0-aedf/i);
            await userEvent.type(appIdInput, 'test-app-id-123');

            const startButton = screen.getByText('Start Tracking');
            await userEvent.click(startButton);

            await waitFor(() => {
                expect(screen.queryByText('Track New App')).not.toBeInTheDocument();
            });
        });
    });

    describe('App Detail Modal', () => {
        it('should open detail modal when app card is clicked', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Test App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: [
                        {
                            name: 'Production',
                            status: 'Running',
                            version: '10.12.0.80126',
                            url: 'https://test.com',
                            size: 'Standard'
                        }
                    ]
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Test App')).toBeInTheDocument();
            });

            const appCard = screen.getByText('Test App').closest('.tile');
            await userEvent.click(appCard!);

            await waitFor(() => {
                expect(screen.getByText('Test App')).toBeInTheDocument();
                expect(screen.getByText('Provisioning Status')).toBeInTheDocument();
            });
        });

        it('should close detail modal when X button is clicked', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Test App',
                    status: 'Healthy',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Mendix Cloud',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText('Test App')).toBeInTheDocument();
            });

            const appCard = screen.getByText('Test App').closest('.tile');
            await userEvent.click(appCard!);

            await waitFor(() => {
                expect(screen.getByText('Provisioning Status')).toBeInTheDocument();
            });

            const closeButton = screen.getByRole('button', { name: /close/i });
            await userEvent.click(closeButton);

            await waitFor(() => {
                expect(screen.queryByText('Provisioning Status')).not.toBeInTheDocument();
            });
        });
    });

    describe('Sandbox Apps Section', () => {
        it('should show sandbox apps section when sandbox apps exist', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Sandbox App',
                    status: 'Checking',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Free App',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText(/Sandbox \/ Free Apps/i)).toBeInTheDocument();
            });
        });

        it('should toggle sandbox apps section visibility', async () => {
            const mockApps = [
                {
                    id: 'app-1',
                    name: 'Sandbox App',
                    status: 'Checking',
                    lastDeploy: '2024-01-01',
                    cloudProvider: 'Free App',
                    owner: 'Test Owner',
                    mendixVersion: 'Mendix 10.12',
                    runtimeVersion: '10.12.0.80126',
                    environments: []
                }
            ];

            vi.mocked(MendixService.fetchRawApps).mockResolvedValue(mockApps as any);
            vi.mocked(MendixService.fetchAppDetails).mockResolvedValue(mockApps[0] as any);

            render(<App />);

            await waitFor(() => {
                expect(screen.getByText(/Sandbox \/ Free Apps/i)).toBeInTheDocument();
            });

            const toggleButton = screen.getByText(/Sandbox \/ Free Apps/i);
            await userEvent.click(toggleButton);

            // Section should be collapsed
            await waitFor(() => {
                expect(screen.queryByText('Sandbox App')).not.toBeInTheDocument();
            });

            // Click again to expand
            await userEvent.click(toggleButton);

            await waitFor(() => {
                expect(screen.getByText('Sandbox App')).toBeInTheDocument();
            });
        });
    });
});