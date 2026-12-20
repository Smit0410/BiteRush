/**
 * Downloads a local pool of food photos used by the demo seeder.
 *
 * Why local files: the demo must work on a college laptop without internet and
 * every dish needs a distinct picture. Images are grouped by food tag, so a
 * pizza dish can be given a pizza photo. Failures are skipped silently and the
 * resulting manifest only contains files that really exist.
 *
 * Usage: node seeders/fetch-demo-images.js
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const OUTPUT_DIR = path.join(__dirname, '..', 'uploads', 'demo');
const MANIFEST_PATH = path.join(__dirname, 'demo-images.json');

const IMAGE_SOURCES = {
  pizza: [
    '1513104890138-7c749659a591',
    '1565299624946-b28f40a0ae38',
    '1574071318508-1cdbab80d002',
    '1604382354936-07c5d9983bd3',
    '1593560708920-61dd98c46a4e',
    '1571407970349-bc81e7e96d47',
  ],
  burger: [
    '1568901346375-23c9450c58cd',
    '1571091718767-18b5b1457add',
    '1550547660-d9450f859349',
    '1586190848861-99aa4a171e90',
    '1553979459-d2229ba7433a',
  ],
  sandwich: [
    '1528735602780-2552fd46c7af',
    '1553909489-cd47e0907980',
    '1539252554453-80ab65ce3586',
  ],
  biryani: [
    '1563379091339-03b21ab4a4f8',
    '1633945274405-b6c8069047b0',
    '1589302168068-964664d93dc0',
    '1596797038530-2c107229654b',
  ],
  southindian: [
    '1630383249896-424e482df921',
    '1668236543090-82eba5ee5976',
    '1589301760014-d929f3979dbc',
  ],
  chinese: [
    '1585032226651-759b368d7246',
    '1512058564366-18510be2db19',
    '1612929633738-8fe44f7ec841',
    '1525755662778-989d0524087e',
  ],
  gujarati: [
    '1585937421612-70a008356fbe',
    '1631452180519-c014fe946bc7',
    '1565557623262-b51c2513a641',
    '1546833999-b9f581a1996d',
  ],
  punjabi: [
    '1588166524941-3bf61a9c41db',
    '1601050690597-df0568f70950',
    '1567188040759-fb8a883dc6d8',
    '1599487488170-d11ec9c172f0',
  ],
  dessert: [
    '1551024506-0bccd828d307',
    '1571877227200-a0d98ea607e9',
    '1563805042-7684c019e1cb',
    '1488477181946-6428a0291777',
    '1567206563064-6f60f40a2b57',
  ],
  beverage: [
    '1544145945-f90425340c7e',
    '1622483767028-3f66f32aef97',
    '1513558161293-cdaf765ed2fd',
    '1556679343-c7306c1976bc',
    '1509042239860-f550ce710b93',
  ],
  salad: [
    '1512621776951-a57141f2eefd',
    '1546069901-ba9599a7e63c',
    '1540189549336-e6e99c3679fe',
  ],
  momo: ['1534422298391-e4f8c172dddb', '1626074353765-517a681e40be'],
  roll: ['1626700051175-6818013e1d4f', '1606491956689-2ea866880c84'],
  pasta: ['1621996346565-e3dbc646d9a9', '1551183053-bf91a1d81141'],
  breakfast: ['1525351484163-7529414344d8', '1533089860892-a7c6f0a88666'],
  streetfood: ['1606491956689-2ea866880c84', '1565299585323-38d6b0865b47'],
};

const urlFor = (id) =>
  `https://images.unsplash.com/photo-${id}?w=900&q=75&auto=format&fit=crop`;

async function download(url) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) return null;
  const type = res.headers.get('content-type') || '';
  if (!type.startsWith('image/')) return null;
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 15000) return null;
  return buffer;
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const manifest = {};
  let saved = 0;
  let failed = 0;

  for (const [tag, ids] of Object.entries(IMAGE_SOURCES)) {
    const files = [];
    for (let i = 0; i < ids.length; i += 1) {
      const fileName = `${tag}-${i + 1}.jpg`;
      const destination = path.join(OUTPUT_DIR, fileName);
      try {
        if (fs.existsSync(destination) && fs.statSync(destination).size > 15000) {
          files.push(`/uploads/demo/${fileName}`);
          saved += 1;
          continue;
        }
        const buffer = await download(urlFor(ids[i]));
        if (!buffer) {
          failed += 1;
          continue;
        }
        fs.writeFileSync(destination, buffer);
        files.push(`/uploads/demo/${fileName}`);
        saved += 1;
      } catch (error) {
        failed += 1;
      }
    }
    manifest[tag] = files;
  }

  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

  console.log(`✅ Saved ${saved} demo food images into server/uploads/demo`);
  if (failed) console.log(`⚠️  Skipped ${failed} unavailable image(s)`);
  console.log(`📄 Manifest written to ${path.relative(process.cwd(), MANIFEST_PATH)}`);
}

main().catch((error) => {
  console.error('❌ Image download failed:', error);
  process.exit(1);
});
