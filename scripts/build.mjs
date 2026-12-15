import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const requiredFiles = [
  'public/index.html',
  'public/styles.css',
  'public/app.js',
  'public/data.js',
  'public/_headers',
  'public/robots.txt',
  'src/worker.js',
  'wrangler.jsonc',
  'public/assets/hero-courtyard.jpg',
  'public/assets/sanctuary-arch.jpg',
  'public/assets/suite-garden.jpg',
  'public/assets/villa-plunge.jpg',
  'public/assets/residence-seabreeze.jpg',
  'public/assets/dining-jardin.jpg',
  'public/assets/lounge-nocturne.jpg',
  'public/assets/spa-ayurveda.jpg',
  'public/assets/cycling-whitetown.jpg',
];

const missing = requiredFiles.filter((rel) => !fs.existsSync(path.join(root, rel)));
if (missing.length > 0) {
  console.error('Build check failed. Missing files:\n' + missing.map((m) => ` - ${m}`).join('\n'));
  process.exit(1);
}

console.log(`Build verified: all ${requiredFiles.length} static & Worker assets present.`);
