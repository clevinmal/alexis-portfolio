// Prints resume/resume.html to public/assets/Alexis-Maleniza-Resume.pdf with headless Chrome or Edge.
// Run with: npm run resume
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browsers = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean);
const browser = browsers.find((p) => existsSync(p));
if (!browser) throw new Error('No Chrome/Edge found. Set CHROME_PATH.');

const src = pathToFileURL(resolve('resume/resume.html')).href;
const out = resolve('public/assets/Alexis-Maleniza-Resume.pdf');
execFileSync(browser, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-pdf-header-footer',
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'resume-'))}`,
  `--print-to-pdf=${out}`, src,
], { stdio: 'ignore' });
console.log('Résumé written to', out);
