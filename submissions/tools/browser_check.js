// usage: node browser_check.js <outdir> <name>
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [outdir, name] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  const log = { name, requests: [], console: [] };
  page.on('console', m => log.console.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', e => log.console.push(`pageerror: ${e.message}`));
  page.on('requestfailed', r => { if (r.url().includes('/api/status')) log.requests.push({ url: r.url(), method: r.method(), failure: r.failure()?.errorText, origin: r.headers()['origin'] || null }); });
  page.on('response', async r => {
    if (!r.url().includes('/api/status')) return;
    const h = r.headers(); let body = null; try { body = await r.text(); } catch (e) { body = `<unavailable: ${e.message}>`; }
    log.requests.push({ url: r.url(), method: r.request().method(), status: r.status(), origin: (await r.request().allHeaders())['origin'] || null, allowOrigin: h['access-control-allow-origin'] || 'not shown', body });
  });
  await page.goto('http://127.0.0.1:5173');
  log.pageFacts = (await page.locator('dl.facts').innerText()).replace(/\n/g, ' | ');
  await page.click('button');
  await page.waitForSelector('.result', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  log.ui = (await page.locator('.result').innerText().catch(() => '<no result card>')).replace(/\n/g, ' | ');
  await page.screenshot({ path: `${outdir}/${name}-ui.png` });
  fs.writeFileSync(`${outdir}/${name}-browser.json`, JSON.stringify(log, null, 2));
  console.log(JSON.stringify(log, null, 2));
  await browser.close();
})();
