
import 'dotenv/config';
import { createMendixPlatformClient } from "mendixplatformsdk";

async function checkApp() {
    const client = createMendixPlatformClient({
        pat: process.env.VITE_MENDIX_PAT
    });
    const appId = "ba42e8bc-188a-437c-94b4-50624e417476";
    
    try {
        const app = await client.getApp(appId);
        console.log("App Name:", app.name);
        
        // Let's see what environments it has
        const envs = await app.getEnvironments();
        console.log("Found", envs.length, "environments");
        
        for (const env of envs) {
            console.log("--- Env:", env.name, "(", env.id, ") ---");
            // Check for network attribute or similar
            // Since I don't know the exact SDK version/API, I'll log the env object's keys
            console.log("Env keys:", Object.keys(env));
        }
    } catch (e) {
        console.error("SDK Error:", e);
    }
}

checkApp();
