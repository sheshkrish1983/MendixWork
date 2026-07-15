export interface MendixApp {
    id: string;
    name: string;
    status: 'Healthy' | 'Warning' | 'Down' | 'Checking';
    lastDeploy?: string;
    mendixVersion?: string;
    runtimeVersion?: string;
    cloudProvider?: string;
    url?: string;
    owner?: string;
    environments?: {
        name: string;
        url: string;
        status: string;
        version: string;
        size?: string;
        packageName?: string;
    }[];
}
