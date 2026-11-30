// Turns the social media originals in raw/social into web-ready files in public/assets/social.
// Run with: npm run social
//
// For each reel:  <slug>-poster.webp (cover), <slug>-preview.mp4 (6 s silent loop), <slug>.mp4 (full, with sound)
// For each graphic: <slug>.webp (1280 w) and <slug>-thumb.webp (640 w)
//
// To add work later (e.g. product brands), drop the files in raw/social/… and add entries below.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';

const OUT = 'public/assets/social';
mkdirSync(OUT, { recursive: true });

// at = second used for the cover frame and the start of the preview loop
const reels = [
  { src: '1usAR2Od1PCVTUVbt7zCUveWhOAzietux', slug: 'versailles-eloise', at: 1.0 },
  { src: '1wwzWqrPYUuJvB0UV-tcQPik9qOJWvE5Y', slug: 'newtowne-1br', at: 8.0 },
  { src: '1C-1P5mG-HBRplTnPjZi1bayiC1OdbI7F', slug: 'lancaster-lifestyle', at: 8.5 },
  { src: '1_X9phrUM8HEjRwwPJniO18Fi4mRWWTq4', slug: 'versailles-violeta', at: 8.0 },
  { src: '1z1tTojkBUZUPB8p7RMtw3dOabwkfJ3lS', slug: 'lancaster-upsize', at: 24.5 },
  { src: '1yWvaQvkN13Q7s0ECS-251I26bj7BkEPr', slug: 'newtowne-studio', at: 1.0 },
  { src: '1RQ80UX3zx9oTjxP8UV74N9uq3Lk84NXc', slug: 'preselling-promo', at: 24.5 },
];

const graphics = [
  // Product marketing: Punk Archives (thrift brand). Mixed shapes: feed posts, squares, 9:16 stories.
  { dir: 'punk', src: 'pa-1', slug: 'punk-jackets-sale' },
  { dir: 'punk', src: 'pa-9', slug: 'punk-nirvana-tee' },
  { dir: 'punk', src: 'pa-17', slug: 'punk-denim-pants' },
  { dir: 'punk', src: 'pa-43', slug: 'punk-ukay-discount' },
  { dir: 'punk', src: 'pa-13', slug: 'punk-new-arrivals' },
  { dir: 'punk', src: 'pa-27', slug: 'punk-promo-freebie' },
  { dir: 'punk', src: 'pa-45', slug: 'punk-returning-discount' },
  { dir: 'punk', src: 'pa-36', slug: 'punk-graphic-tees' },
  { dir: 'punk', src: 'pa-18', slug: 'punk-hats' },
  { dir: 'punk', src: 'pa-2', slug: 'punk-coming-soon' },
  { dir: 'punk', src: 'pa-20', slug: 'punk-graphic-tee' },
  // Added by request (sent directly, not from the Drive folder)
  { dir: 'punk', src: 'pa-jack-tee', slug: 'punk-jack-tee' },
  { dir: 'punk', src: 'pa-monster-hoodie', slug: 'punk-monster-hoodie' },
  { dir: 'punk', src: 'pa-tees-coming-soon', slug: 'punk-tees-coming-soon' },
  { dir: 'punk', src: 'pa-logo-coming-soon', slug: 'punk-logo-coming-soon', bg: '#000' }, // transparent PNG, designed on black
];

const run = (args) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
const kb = (f) => `${Math.round(statSync(f).size / 1024)} KB`;
const force = process.argv.includes('--force');

for (const r of reels) {
  const input = `raw/social/reels/${r.src}.mp4`;
  if (!existsSync(input)) { console.warn('missing', input); continue; }
  const poster = `${OUT}/${r.slug}-poster.webp`;
  const preview = `${OUT}/${r.slug}-preview.mp4`;
  const full = `${OUT}/${r.slug}.mp4`;

  if (force || !existsSync(poster)) {
    const png = `${OUT}/${r.slug}-poster.tmp.png`;
    run(['-ss', String(r.at), '-i', input, '-frames:v', '1', '-vf', 'scale=540:960:force_original_aspect_ratio=increase,crop=540:960', png]);
    await sharp(png).webp({ quality: 74 }).toFile(poster);
    execFileSync(process.platform === 'win32' ? 'cmd' : 'rm', process.platform === 'win32' ? ['/c', 'del', png.replaceAll('/', '\\')] : [png]);
  }
  if (force || !existsSync(preview)) {
    run(['-ss', String(r.at), '-t', '6', '-i', input, '-an',
      '-vf', 'fps=30,scale=360:640:force_original_aspect_ratio=increase,crop=360:640',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '31', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', preview]);
  }
  if (force || !existsSync(full)) {
    run(['-i', input,
      '-vf', 'fps=30,scale=540:960:force_original_aspect_ratio=increase,crop=540:960',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '30', '-maxrate', '900k', '-bufsize', '1800k', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', full]);
  }
  console.log(`${r.slug.padEnd(22)} poster ${kb(poster).padStart(7)}  preview ${kb(preview).padStart(7)}  full ${kb(full).padStart(8)}`);
}

for (const g of graphics) {
  const input = `raw/social/${g.dir || 'posters'}/${g.src}.png`;
  if (!existsSync(input)) { console.warn('missing', input); continue; }
  const big = `${OUT}/${g.slug}.webp`;
  const thumb = `${OUT}/${g.slug}-thumb.webp`;
  if (!force && existsSync(big) && existsSync(thumb)) { console.log(`${g.slug.padEnd(22)} (exists)`); continue; }
  // Fit inside 1280x1600 so tall stories stay reasonable; never upscale small originals.
  // bg: flatten transparent artwork onto its intended background colour
  const src = () => (g.bg ? sharp(input).flatten({ background: g.bg }) : sharp(input));
  await src().resize({ width: 1280, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(big);
  await src().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 74 }).toFile(thumb);
  const m = await sharp(input).metadata();
  console.log(`${g.slug.padEnd(22)} ${m.width}x${m.height}  full ${kb(big).padStart(7)}  thumb ${kb(thumb).padStart(7)}`);
}
