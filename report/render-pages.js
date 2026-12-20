const { pdf } = require('pdf-to-img');
const fs = require('fs');
const path = require('path');
(async () => {
  const out = path.join(__dirname, 'pages');
  fs.mkdirSync(out, { recursive: true });
  const doc = await pdf(path.join(__dirname, 'BiteRush-Project-Report.pdf'), { scale: 1.6 });
  let i = 0;
  for await (const page of doc) {
    i++;
    fs.writeFileSync(path.join(out, `p${String(i).padStart(2, '0')}.png`), page);
  }
  console.log('rendered pages:', i);
})();
