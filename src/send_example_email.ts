
import { sendAlertEmail } from './EmailService';
import type { MendixApp } from './types';

// Mock application in Warning state
const mockApp: MendixApp = {
    id: 'da62fa89-c8dc-4fed-bd8e',
    name: 'Inventory Global App',
    status: 'Warning',
    lastDeploy: '2026-02-18 09:12',
    mendixVersion: 'Mendix 10.24',
    runtimeVersion: '10.24.8.152',
    cloudProvider: 'Siemens Private Cloud',
    url: 'https://inventory.mx.lowcode.siemens.cloud',
    owner: 'Supply Chain',
    environments: [
        { name: 'PROD', status: 'Stopped', url: '', version: '10.24.8.152' },
        { name: 'ACC', status: 'Running', url: '', version: '10.24.8.152' }
    ]
};

console.log('--- STARTING EMAIL SIMULATION ---');
sendAlertEmail(mockApp).then(() => {
    console.log('--- EMAIL SIMULATION COMPLETE ---');
});
