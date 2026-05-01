import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(__dirname, '..', 'assets');
// Минимальный валидный PNG 1×1 (серый), достаточно для expo start
const png1x1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

fs.mkdirSync(assetsDir, { recursive: true });
for (const name of ['icon.png', 'splash-icon.png', 'adaptive-icon.png', 'favicon.png']) {
  const p = path.join(assetsDir, name);
  if (!fs.existsSync(p)) fs.writeFileSync(p, png1x1);
}
console.log('Placeholder PNG written to assets/ (replace for store release).');
