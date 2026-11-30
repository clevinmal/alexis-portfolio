// Captures the SmartPropertyPH screens used by the case-study tabs and the phone mockup.
// Run with: npm run shots:sp   (then: npm run images)
// It only OPENS the chatbot and the reservation form; it never sends or submits anything.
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

const SITE = 'https://smartpropertyph.com';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });

async function open(path, viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.goto(SITE + path, { waitUntil: 'networkidle2', timeout: 60000 });
  // Let lazy images and reveal animations settle.
  await page.evaluate(async () => {
    for (let y = 0; y < Math.min(document.body.scrollHeight, 3000); y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    scrollTo(0, 0);
  });
  await wait(1200);
  return page;
}
const hideChatBubble = (page) => page.evaluate(() => {
  const b = document.querySelector('[aria-label="Chat with us"]')?.closest('.fixed');
  if (b) b.style.display = 'none';
});

// 1. Home (desktop, first screen)
{
  const page = await open('/');
  await page.waitForFunction(() => (document.querySelector('input[type=search], input[placeholder]')?.getAttribute('placeholder') || '').length > 14, { timeout: 8000 }).catch(() => {});
  await page.screenshot({ path: 'raw/sp-home.png' });
  console.log('raw/sp-home.png');
  await page.close();
}

// 2. Listings page
{
  const page = await open('/properties');
  await page.evaluate(() => scrollTo(0, 120));
  await wait(600);
  await page.screenshot({ path: 'raw/sp-listings.png' });
  console.log('raw/sp-listings.png');
  await page.close();
}

// 3. A real listing page (gallery, details, Book Tripping / Reserve).
// Note: the chatbot and reservation form require login, so they are not captured here;
// add a logged-in chatbot screenshot as raw/sp-chatbot.png by hand for the AI chatbot tab.
{
  const page = await open('/properties/diana-house-from-versailles-alabang-smartpropertyph');
  await hideChatBubble(page);
  await page.screenshot({ path: 'raw/sp-property.png' });
  console.log('raw/sp-property.png');
  await page.close();
}

// 5. Mobile home (for the phone mockup)
{
  const page = await open('/', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.screenshot({ path: 'raw/sp-mobile.png' });
  console.log('raw/sp-mobile.png');
  await page.close();
}

await browser.close();
