// Reproduces @capacitor/assets' real css-select path against node-html-parser with the
// css-what override in package.json applied. Run from frontend/:
//   node scripts/css-what-override-probe.cjs
// See DEPENDENCY-OVERRIDES.md.
const path = require('node:path');

const root = path.join(__dirname, '..');
const { parse } = require(path.join(root, 'node_modules/node-html-parser'));
const cssWhatVersion = require(path.join(root, 'node_modules/css-what/package.json')).version;

const html = `<!doctype html><html><body>
<main><section>
  <div class="row"><div class="column">
    <table><tr><td>icon</td><td>512x512</td></tr><tr><td>splash</td><td>2732x2732</td></tr></table>
  </div></div>
</section></main>
<div class="row"><div class="column"><table><tr><td>decoy</td><td>999x999</td></tr></table></div></div>
</body></html>`;

const doc = parse(html);
const target = doc.querySelector('main > section .row > .column table');
if (!target) throw new Error('selectOne for "main > section .row > .column table" returned null');

const sizes = target.querySelectorAll('tr > td:nth-child(2)').map((n) => n.textContent);
console.log('target found:', target.tagName);
console.log('sizes:', JSON.stringify(sizes));
console.log('active css-what:', cssWhatVersion);

if (sizes.join(',') !== '512x512,2732x2732') throw new Error('unexpected sizes: ' + sizes.join(','));
if (cssWhatVersion !== '8.1.0') throw new Error('css-what is not pinned to 8.1.0: ' + cssWhatVersion);
console.log('OK: capacitor/assets selector path works on css-what 8.1.0');
