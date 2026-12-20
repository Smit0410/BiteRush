const fs = require('fs');
const path = require('path');
const { pdf } = require('pdf-to-img');

(async () => {
  const out = 'C:/tmp/recpages';
  fs.mkdirSync(out, { recursive: true });
  const doc = await pdf(path.join(__dirname, 'BiteRush-Database-Records.pdf'), { scale: 2 });
  let i = 0;
  for await (const page of doc) {
    i++;
    fs.writeFileSync(`${out}/p${String(i).padStart(2, '0')}.png`, page);
  }
  console.log('pages rendered:', i);
})();
