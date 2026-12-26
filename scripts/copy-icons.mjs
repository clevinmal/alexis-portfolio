// Copies the brand icons the site uses from simple-icons (CC0) into public/assets/icons.
// Run with: npm run icons
import { copyFile, mkdir, writeFile } from 'node:fs/promises';

const out = 'public/assets/icons';
await mkdir(out, { recursive: true });

const brands = ['react', 'javascript', 'tailwindcss', 'html5', 'php', 'nodedotjs', 'python', 'socketdotio', 'mysql',
  'postgresql', 'redis', 'flutter', 'expo', 'docker', 'github', 'netlify', 'claude',
  'facebook', 'instagram', 'tiktok', 'youtube', 'buffer', 'meta'];
for (const slug of brands) await copyFile(`node_modules/simple-icons/icons/${slug}.svg`, `${out}/${slug}.svg`);

// Generic icons for things that aren't a single brand.
const generic = {
  sparkle: '<path d="M12 1.5 14.3 9.7 22.5 12l-8.2 2.3L12 22.5l-2.3-8.2L1.5 12l8.2-2.3z"/>',
  database: '<path d="M12 2C7 2 3 3.6 3 5.5v13C3 20.4 7 22 12 22s9-1.6 9-3.5v-13C21 3.6 17 2 12 2Zm0 2c4.4 0 7 1.3 7 1.5S16.4 7 12 7 5 5.7 5 5.5 7.6 4 12 4ZM5 8.3C6.7 9 9.2 9.5 12 9.5s5.3-.5 7-1.2V12c0 .2-2.6 1.5-7 1.5S5 12.2 5 12Zm0 6.5c1.7.7 4.2 1.2 7 1.2s5.3-.5 7-1.2v3.7c0 .2-2.6 1.5-7 1.5s-7-1.3-7-1.5Z"/>',
  lock: '<path d="M12 1a5 5 0 0 0-5 5v3H5.5A1.5 1.5 0 0 0 4 10.5v11A1.5 1.5 0 0 0 5.5 23h13a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 18.5 9H17V6a5 5 0 0 0-5-5Zm-3 5a3 3 0 0 1 6 0v3H9Zm3 7a2 2 0 0 1 1 3.7V19h-2v-2.3A2 2 0 0 1 12 13Z"/>',
};
for (const [name, path] of Object.entries(generic))
  await writeFile(`${out}/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${path}</svg>`);

console.log(`Copied ${brands.length} brand + ${Object.keys(generic).length} generic icons to ${out}`);
