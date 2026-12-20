const fs = require('fs');
const path = require('path');
const sharp = require('../report/node_modules/sharp');

const SRC = path.join(__dirname, 'assets', 'screenshots');
const OUT = path.join(__dirname, 'assets', 'screens');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(SRC)) {
    if (!f.endsWith('.png') || f.includes('full')) continue;
    const name = f.replace(/\.png$/, '');
    await sharp(path.join(SRC, f)).resize({ width: 1600 }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(OUT, name + '.jpg'));
  }
  await sharp(path.join(__dirname, '..', 'server', 'uploads', 'demo', 'gujarati-g1.jpg'))
    .resize(900, 1500, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 88 })
    .toFile(path.join(OUT, 'cover-food.jpg'));
  await sharp(path.join(__dirname, 'assets', 'logo', 'biterush-logo.png'))
    .resize({ width: 700 })
    .png()
    .toFile(path.join(__dirname, 'assets', 'logo', 'biterush-logo-700.png'));
  const THUMBS = path.join(__dirname, 'assets', 'thumbs');
  fs.mkdirSync(THUMBS, { recursive: true });
  for (const f of fs.readdirSync(OUT)) {
    if (!f.endsWith('.jpg') || f.startsWith('cover')) continue;
    await sharp(path.join(OUT, f)).resize(720, 405, { fit: 'cover', position: 'top' }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(THUMBS, f));
  }
  console.log('screens:', fs.readdirSync(OUT).length);
})();
