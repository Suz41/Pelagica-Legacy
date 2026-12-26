// Optional regression test: run on a Chromium installation with Playwright.
// PLAYWRIGHT_MODULE and CHROMIUM_PATH may point at installed tools.
// Opens the unpacked widget via file:// without disabling browser security.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function smoke() {
    const source = path.resolve(process.argv[2] || path.join(__dirname, '../www'));
    const launch = { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] };
    if (process.env.CHROMIUM_PATH) launch.executablePath = process.env.CHROMIUM_PATH;
    const browser = await chromium.launch(launch);
    const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'pelagica-local-'));
    try {
        const context = await browser.newContext({
            viewport: { width: 1920, height: 1080 },
            userAgent: 'Mozilla/5.0 (SMART-TV; Linux; Tizen 5.5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.106 Safari/537.36',
        });
        // No real server, external traffic, credentials or TV are accessed.
        await context.route(/^https?:\/\//, route => route.abort());
        await context.addInitScript(() => {
            window.webapis = {};
            delete window.queueMicrotask;
            delete window.ResizeObserver;
            delete Array.prototype.flat;
            delete Array.prototype.flatMap;
            delete Array.prototype.at;
            delete Object.fromEntries;
            delete Object.hasOwn;
            delete Promise.allSettled;
            delete window.structuredClone;
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(pathToFileURL(path.join(source, 'index.html')).href);
        await page.getByText('Server Address', { exact: true }).waitFor({ timeout: 30000 });
        await page.getByText('No thanks', { exact: true }).click();
        await page.getByText('Connect to Server', { exact: true }).waitFor({ timeout: 10000 });
        assert.equal(await page.locator('#legacy-boot').count(), 0, 'startup overlay must disappear');
        assert.equal(await page.locator('#root').evaluate(el => el.childElementCount > 0), true);
        assert.deepEqual(errors, []);
        console.log('PASS: file:// startup, login, consent dismissal, legacy API simulation and no uncaught JS errors.');

        // Negative test: a missing application bundle must report a visible error.
        fs.cpSync(source, copy, { recursive: true });
        const html = fs.readFileSync(path.join(copy, 'index.html'), 'utf8');
        const entry = html.match(/<script id="pelagica-bundle" src="([^"]+)"><\/script>/);
        assert.ok(entry);
        fs.unlinkSync(path.resolve(copy, entry[1]));
        const broken = await context.newPage();
        await broken.goto(pathToFileURL(path.join(copy, 'index.html')).href);
        await broken.getByText(/Startup failed: Local application bundle could not be loaded/).waitFor({ timeout: 10000 });
        console.log('PASS: missing bundle produces a visible diagnostic instead of a black screen.');
        await context.close();
    } finally {
        await browser.close();
        fs.rmSync(copy, { recursive: true, force: true });
    }
}
smoke().catch(error => { console.error(error); process.exitCode = 1; });
