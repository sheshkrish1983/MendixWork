/**
 * Ad-hoc trigger — run with: node run.mjs
 *
 * Fetches all app data, builds the report, saves a local HTML preview,
 * and sends the email. Use this for manual/on-demand runs.
 */
import 'dotenv/config';
import { writeFileSync } from 'fs';
import { fetchPortfolio, buildHtml, buildPlainText, sendEmail } from './monitor.mjs';

const PAT = process.env.MENDIX_PAT;

async function run() {
    console.log('[Run] Ad-hoc Mendix Monitor triggered.');
    if (!PAT) {
        console.error('[Run] MENDIX_PAT is not set in .env. Exiting.');
        process.exit(1);
    }

    const apps = await fetchPortfolio();
    console.log(`[Run] ${apps.length} apps enriched. Building report...`);

    const html = buildHtml(apps);
    const plain = buildPlainText(apps);

    const previewPath = 'report_preview.html';
    writeFileSync(previewPath, html, 'utf-8');
    console.log(`[Run] HTML preview saved to ${previewPath} — open in a browser to review.`);

    await sendEmail(html, plain, apps.length);
    console.log('[Run] Done.');
}

run().catch(err => {
    console.error('[Run] Fatal error:', err);
    process.exit(1);
});
