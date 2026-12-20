const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'pages');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.png')).sort();
(async () => {
  const groups = [[0,6],[6,12],[12,18],[18,25]];
  for (const [a,b] of groups) {
    const slice = files.slice(a,b);
    const W = 620;
    const imgs = [];
    for (const f of slice) {
      const buf = await sharp(path.join(dir,f)).resize({ width: W }).toBuffer();
      const m = await sharp(buf).metadata();
      imgs.push({ buf, h: m.height, name: f });
    }
    const cols = 3, rows = Math.ceil(slice.length/cols);
    const H = Math.max(...imgs.map(i=>i.h));
    const canvas = sharp({ create: { width: W*cols+20*(cols+1), height: (H+20)*rows+20*rows, channels: 3, background: '#777' } });
    const comps = imgs.map((im, idx) => ({
      input: im.buf,
      left: 20 + (idx%cols)*(W+20),
      top: 20 + Math.floor(idx/cols)*(H+20+20),
    }));
    const out = path.join(__dirname, `sheet-${a+1}-${b}.png`);
    await canvas.composite(comps).png().toFile(out);
    console.log('wrote', out, slice.length, 'pages');
  }
})();
