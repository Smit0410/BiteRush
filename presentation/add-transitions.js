const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');

(async () => {
  const file = path.join(__dirname, 'BiteRush-Project-Presentation.pptx');
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
  let changed = 0;
  for (const name of slides) {
    let xml = await zip.file(name).async('string');
    if (!xml.includes('<p:transition')) {
      xml = xml.replace('</p:clrMapOvr>', '</p:clrMapOvr><p:transition spd="med"><p:fade/></p:transition>');
      zip.file(name, xml);
      changed++;
    }
  }
  const out = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  fs.writeFileSync(file, out);
  console.log('transitions added to', changed, 'slides');
})();
