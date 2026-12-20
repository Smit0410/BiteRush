// Sets the printed width (in points) of each diagram in build-docx.js.
const fs = require('fs');
const path = require('path');
const widths = {
  '11-architecture.png': 315,
  '12-dfd.png': 305,
  '12b-dfd1.png': 315,
  '12c-dfd2.png': 315,
  '13-usecase.png': 310,
  '14-er.png': 325,
};
const file = path.join(__dirname, 'build-docx.js');
let s = fs.readFileSync(file, 'utf8');
for (const [name, w] of Object.entries(widths)) {
  const re = new RegExp("('" + name + "'[^\\n]*?), \\d+\\)", 'g');
  if (!re.test(s)) { console.log('MISS', name); continue; }
  s = s.replace(re, `$1, ${w})`);
}
fs.writeFileSync(file, s);
console.log('widths set', JSON.stringify(widths));
