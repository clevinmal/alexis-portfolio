// Turns the source images in /raw into web-ready WebP files in /public/assets.
// Run with: npm run images
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const out = 'public/assets';
await mkdir(out, { recursive: true });

const jobs = [
  // Portrait: trim the empty space above the head, crop to 4:5.
  ['raw/alexis-portrait.jpg', 'alexis-portrait.webp', (img) =>
    img.extract({ left: 396, top: 350, width: 1768, height: 2210 }).resize(800, 1000)],
  // Small square avatar of the face for the hero.
  ['raw/alexis-portrait.jpg', 'alexis-avatar.webp', (img) =>
    img.extract({ left: 625, top: 400, width: 1350, height: 1350 }).resize(192, 192)],
  // Project screenshots.
  ['raw/smartproperty.png', 'smartpropertyph.webp', (img) => img.resize(1200)],
  ['raw/lingap.png', 'lingap.webp', (img) => img.resize(1200)],
  ['raw/plumbers.png', 'plumbers-denver.webp', (img) => img.resize(1200)],
  // Long captures (npm run shots) for the panning browser frames.
  ['raw/smartproperty-full.png', 'smartpropertyph-full.webp', (img) => img.resize(1000)],
  ['raw/lingap-full.png', 'lingap-full.webp', (img) => img.resize(1000)],
  ['raw/plumbers-full.png', 'plumbers-denver-full.webp', (img) => img.resize(1000)],
  ['raw/kulas-full.png', 'kulas-full.webp', (img) => img.resize(1000)],
  ['raw/kulas-full.png', 'kulas.webp', (img) => img.extract({ left: 0, top: 0, width: 1440, height: 900 }).resize(1200)],
  // SmartPropertyPH case-study tabs + phone mockup (npm run shots:sp)
  ['raw/sp-listings.png', 'sp-listings.webp', (img) => img.resize(1200)],
  ['raw/sp-property.png', 'sp-property.webp', (img) => img.resize(1200)],
  ['raw/sp-mobile.png', 'sp-mobile.webp', (img) => img.resize(360)],
];

for (const [src, dest, fn] of jobs.filter(([src]) => src.includes(process.argv[2] ?? ''))) {
  const info = await fn(sharp(src)).webp({ quality: dest.includes('-full') ? 70 : 80 }).toFile(`${out}/${dest}`);
  console.log(`${dest.padEnd(24)} ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
}
