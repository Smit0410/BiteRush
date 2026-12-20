const fs = require('fs');
const path = require('path');
const sharp = require('../report/node_modules/sharp');

const SRC = path.join(__dirname, 'node_modules', 'lucide-static', 'icons');
const OUT = path.join(__dirname, 'assets', 'icons');
fs.mkdirSync(OUT, { recursive: true });

const ICONS = [
  'utensils', 'utensils-crossed', 'shopping-bag', 'shopping-cart', 'store', 'bike', 'shield-check',
  'users', 'user', 'package', 'map-pin', 'wallet', 'gift', 'ticket', 'heart-handshake', 'database',
  'server', 'code-2', 'layers', 'key-round', 'lock', 'route', 'clock', 'circle-check', 'credit-card',
  'chart-column', 'sparkles', 'truck', 'smartphone', 'globe', 'bell', 'settings', 'star', 'chef-hat',
  'search', 'list-checks', 'workflow', 'message-square', 'file-text', 'rocket', 'target', 'lightbulb',
  'refresh-cw', 'circle-alert', 'arrow-right', 'badge-check', 'hand-heart', 'timer', 'link',
  'clipboard-list', 'user-check', 'heart',
];

const COLORS = {
  white: '#FFFFFF',
  orange: '#FF8A3D',
  navy: '#0B1F3A',
  ink: '#172033',
  muted: '#94A3B8',
  green: '#22C55E',
  red: '#F87171',
};

(async () => {
  for (const name of ICONS) {
    const file = path.join(SRC, name + '.svg');
    if (!fs.existsSync(file)) { console.warn('missing icon', name); continue; }
    const raw = fs.readFileSync(file, 'utf8');
    for (const [colorName, hex] of Object.entries(COLORS)) {
      const svg = raw.replace(/currentColor/g, hex);
      await sharp(Buffer.from(svg), { density: 384 })
        .resize(128, 128)
        .png()
        .toFile(path.join(OUT, `${name}-${colorName}.png`));
    }
  }
  console.log('icons written:', ICONS.length * Object.keys(COLORS).length);
})();
