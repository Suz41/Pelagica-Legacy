// Exercise the packaged widget at standard Samsung application resolutions.
// Modern Chromium only: emulate legacy flex-gap and missing ResizeObserver;
// this cannot substitute for a physical Samsung TV or Chromium 69.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const widget = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../www'), 'index.html')).href;
const fakeServer = 'http://jellyfin.test:8096';
const library = { Id: 'library1', Name: 'Test Movies', Type: 'CollectionFolder', CollectionType: 'movies' };
const movies = Array.from({ length: 36 }, (_, i) => ({
    Id: 'movie' + i, Name: 'Example Film ' + (i + 1), Type: 'Movie', ProductionYear: 2026,
    ImageTags: { Primary: 'test' }, Overview: 'A synthetic item for layout testing only.', RunTimeTicks: 54000000000,
}));
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j6n4AAAAASUVORK5CYII=', 'base64');
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };

async function setup(browser, viewport, signedIn) {
    const context = await browser.newContext({
        viewport, userAgent: 'Mozilla/5.0 (SMART-TV; Linux; Tizen 5.5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.106 Safari/537.36',
    });
    const limits = [];
    await context.route(/^https?:\/\//, async route => {
        const url = new URL(route.request().url());
        if (url.origin !== fakeServer) return route.abort();
        if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        let json = {};
        const p = url.pathname.toLowerCase();
        if(process.env.DEBUG_LAYOUT) console.log('REQ',p,url.search);
        if (p.includes('/images/')) return route.fulfill({ status: 200, contentType: 'image/png', body: pixel, headers });
        if (p.endsWith('/pelagica/config')) json = { homeScreenSections: [
            { type: 'mediaBar', size: 'medium', items: { limit: 3 } },
            { type: 'libraries', title: 'Test libraries' },
            { type: 'items', title: 'Test posters', items: { limit: 10 } },
        ] };
        else if (p.endsWith('/users/me')) json = { Id:'testUser', Name:'Test User', Policy:{} };
        else if (p.endsWith('/views') || p.endsWith('/userviews')) json = { Items:[library], TotalRecordCount:1 };
        else if (p.endsWith('/items')) {
            const limit = Number(url.searchParams.get('limit') || 10);
            limits.push(limit);
            json = { Items:movies.slice(0,limit), TotalRecordCount:movies.length };
        } else if (p.includes('/system/info')) json = { ServerName:'Mock Fishbowl', Version:'12.4.0', Id:'mock' };
        else if (p.includes('/items/')) json = movies[0];
        else if (p.includes('/plugins')) json = [];
        return route.fulfill({status:200, contentType:'application/json', body:JSON.stringify(json), headers});
    });
    await context.addInitScript(({ signedIn, fakeServer }) => {
        window.webapis = {};
        delete window.ResizeObserver;
        delete window.queueMicrotask;
        delete Array.prototype.flatMap;
        if (signedIn) {
            localStorage.setItem('pelagica_stats_consent','denied');
            localStorage.setItem('pelagica_profiles', JSON.stringify([{
                id:'test', serverUrl:fakeServer, serverName:'Mock Fishbowl',
                userId:'testUser', userName:'Test User', accessToken:'fake-test-only',
            }]));
        }
    }, { signedIn, fakeServer });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.goto(widget);
    // Force the margin fallback and suppress modern flex gap without
    // suppressing native grid gap. The packaged ratio CSS is always used.
    await page.evaluate(() => document.documentElement.classList.add('legacy-no-flex-gap'));
    await page.addStyleTag({content:'.legacy-no-flex-gap .flex,.legacy-no-flex-gap .inline-flex,.legacy-no-flex-gap .md\\:flex {gap:0!important}'});
    return {context,page,errors,limits};
}

async function bounds(page, viewport) {
    const m = await page.evaluate(() => {
        const layer = Array.from(document.querySelectorAll('#root > div')).find(el=>el.style.position==='fixed'&&el.style.display!=='none');
        if(!layer) throw new Error('No visible fixed route layer');
        const r = layer.getBoundingClientRect();
        return {x:r.x,y:r.y,w:r.width,h:r.height,scrollWidth:layer.scrollWidth,
            font:parseFloat(getComputedStyle(document.documentElement).fontSize), viewportW:innerWidth,viewportH:innerHeight};
    });
    assert.equal(m.x,0); assert.equal(m.y,0);
    assert.equal(m.w,viewport.width); assert.equal(m.h,viewport.height);
    assert.ok(m.scrollWidth <= m.w + 1, 'Unexpected horizontal overflow: '+JSON.stringify(m));
    assert.ok(Math.abs(m.font - 28*viewport.width/1920)<0.05, 'Viewport font scale '+JSON.stringify(m));
    return m;
}

(async()=>{
    const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
    try {
        for(const viewport of [{width:1280,height:720},{width:1366,height:768},{width:1920,height:1080}]) {
            const login=await setup(browser,viewport,false);
            await login.page.getByText('No thanks',{exact:true}).click();
            await login.page.getByText('Connect to Server',{exact:true}).waitFor();
            const m=await bounds(login.page,viewport);
            const field=await login.page.locator('#server').boundingBox();
            assert.ok(field.x>0 && field.x+field.width<viewport.width && field.y>0 && field.y+field.height<viewport.height);
            assert.ok(Math.abs(field.x+field.width/2-viewport.width/2)<3, 'Login field not centered');
            assert.deepEqual(login.errors,[]);
            await login.context.close();
            const app=await setup(browser,viewport,true);
            await app.page.getByText('Test posters',{exact:true}).waitFor({timeout:20000});
            await app.page.getByText('Example Film 1',{exact:true}).last().waitFor();
            await bounds(app.page,viewport);
            const nav=app.page.locator('nav:visible');
            assert.ok(await nav.isVisible());
            const card=app.page.locator('div[class~="aspect-2/3"]:visible').first();
            const rect=await card.boundingBox();
            assert.ok(rect && rect.width>100 && Math.abs(rect.height/rect.width-1.5)<0.025, 'Incorrect poster ratio '+JSON.stringify(rect));
            // Verify actual spatial navigation rather than only mouse clicking.
            await app.page.locator('nav a[href="/"].ring-2').waitFor();
            await app.page.keyboard.press('ArrowRight');
            await app.page.locator('nav a[href="/library"].ring-2').waitFor();
            await app.page.keyboard.press('Enter');
            await app.page.getByText('Test Movies',{exact:true}).waitFor();
            await bounds(app.page,viewport);
            await app.page.getByText('Test Movies',{exact:true}).click();
            await app.page.getByText('Example Film 1',{exact:true}).first().waitFor({timeout:15000});
            await app.page.waitForFunction(()=>document.querySelector('div[class*="grid-cols-"][class*="10rem"]')?.children.length >= 15);
            const grid=await app.page.locator('div[class*="grid-cols-"][class*="10rem"]').evaluate(el=>({columns:getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length,children:el.children.length}));
            assert.ok(app.limits.includes(grid.columns*5), 'Pagination must match rendered columns '+JSON.stringify({grid,limits:app.limits}));
            await bounds(app.page,viewport);
            assert.deepEqual(app.errors,[]);
            console.log('PASS',viewport.width+'x'+viewport.height,'login centered; root fills viewport; home/poster ratios; D-pad + Enter; library pagination:',grid.columns,'columns; font',m.font);
            await app.context.close();
        }
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
