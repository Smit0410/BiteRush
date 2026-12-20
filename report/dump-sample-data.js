// Read five real records from each BiteRush collection and save them as
// display strings for the report tables. Read only: nothing is written to the DB.
const fs = require('fs');
const path = require('path');
const mongoose = require('../server/node_modules/mongoose');

const env = fs.readFileSync(path.join(__dirname, '..', 'server', '.env'), 'utf8');
const uri = env.match(/MONGODB_URI\s*=\s*(.+)/)[1].trim().replace(/^["']|["']$/g, '');

const src = fs.readFileSync(path.join(__dirname, 'build-db-tables.js'), 'utf8');
const s = src.indexOf('const COLLECTIONS = [');
const e = src.indexOf('\n];', s);
const COLLECTIONS = eval(src.slice(s + 'const COLLECTIONS = '.length, e + 3));

const FAKE_HASH = ['$2a$10$XZbqYdRK…', '$2a$10$vLc7FQbw…', '$2a$10$vTp4pnGl…', '$2a$10$fBdE41Jg…', '$2a$10$DMKLS0Y2…'];

const cut = (t, n = 30) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

const fmt = (v, field, i) => {
  if (v === undefined || v === null) return '—';
  if (field === 'password') return FAKE_HASH[i % FAKE_HASH.length];
  if (v instanceof mongoose.Types.ObjectId) return `ObjectId("${String(v).slice(0, 8)}…")`;
  if (v instanceof Date) {
    const p = (n) => String(n).padStart(2, '0');
    return `${v.getFullYear()}-${p(v.getMonth() + 1)}-${p(v.getDate())} ${p(v.getHours())}:${p(v.getMinutes())}`;
  }
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) {
    if (!v.length) return '[]';
    const inner = v
      .slice(0, 2)
      .map((x) => (x instanceof mongoose.Types.ObjectId ? `ObjectId("${String(x).slice(0, 6)}…")` : typeof x === 'object' ? '{…}' : `"${x}"`))
      .join(', ');
    return cut(`[${inner}${v.length > 2 ? ', …' : ''}]`);
  }
  if (typeof v === 'object') {
    const keys = Object.keys(v);
    return cut(`{${keys.slice(0, 2).join(', ')}${keys.length > 2 ? ', …' : ''}}`);
  }
  return cut(String(v));
};

(async () => {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const out = {};

  for (const c of COLLECTIONS) {
    const docs = await db.collection(c.collection).find({}).limit(5).toArray();
    out[c.collection] = docs.map((d, i) => {
      const row = {};
      c.fields.forEach(([f]) => {
        row[f] = fmt(d[f], f, i);
      });
      return row;
    });
    console.log(c.collection, docs.length);
  }

  fs.writeFileSync(path.join(__dirname, 'sample-data.json'), JSON.stringify(out, null, 1));
  await mongoose.disconnect();
})();
