// Captures long screenshots of each project for the panning browser frames.
// Run with: npm run shots   (then: npm run images)
// Just one site: npm run shots -- kulas   (then: npm run images -- kulas)
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean).find((p) => existsSync(p));
if (!chrome) throw new Error('No Chrome/Edge found. Set CHROME_PATH.');

const sites = [
  ['https://smartpropertyph.com/', 'raw/smartproperty-full.png'],
  ['https://lingap-animal-bite-center.netlify.app/', 'raw/lingap-full.png'],
  ['https://professional-plumbers-denver.netlify.app/', 'raw/plumbers-full.png'],
  ['https://kulas-barbershop-demo.netlify.app/', 'raw/kulas-full.png'],
].filter(([, out]) => out.includes(process.argv[2] ?? ''));
const MAX_HEIGHT = 4200; // about 4.5 screens is plenty for a preview

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
for (const [url, out] of sites) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  // Scroll through once so lazy images and on-scroll reveals load, then return to the top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); }
    scrollTo(0, 0);
  });
  await new Promise((r) => setTimeout(r, 1200));
  // Hide floating widgets pinned to the bottom (chat bubbles, badges) so they don't land mid-page.
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('body *')) {
      const s = getComputedStyle(el);
      if (s.position === 'fixed' && el.getBoundingClientRect().top > innerHeight / 2) el.style.display = 'none';
    }
  });
  const height = Math.min(await page.evaluate(() => document.documentElement.scrollHeight), MAX_HEIGHT);
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1440, height }, captureBeyondViewport: true });
  console.log(`${out}  1440x${height}`);
  await page.close();
}
await browser.close();
