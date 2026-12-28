// Reproduces @capacitor/assets' real css-select path against node-html-parser with the
// domutils override in package.json applied. Run from frontend/:
//   node scripts/domutils-override-probe.cjs
// See DEPENDENCY-OVERRIDES.md.
const path = require('node:path');

const root = path.join(__dirname, '..');
const { parse } = require(path.join(root, 'node_modules/node-html-parser'));
const domutilsVersion = require(path.join(root, 'node_modules/domutils/package.json')).version;

const html = `<!doctype html><html><body>
<main><section>
  <div class="row"><div class="column">
    <table><tr><td>icon</td><td>512x512</td></tr><tr><td>splash</td><td>2732x2732</td></tr></table>
  </div></div>
</section></main>
<ul id="list"><li class="item active" data-x="1">One</li><li class="item" data-x="2">Two</li><li class="item" data-x="3">Three</li></ul>
<p><span>inner</span><b>bold</b></p>
<div class="row"><div class="column"><table><tr><td>decoy</td><td>999x999</td></tr></table></div></div>
</body></html>`;

const doc = parse(html);
const target = doc.querySelector('main > section .row > .column table');
if (!target) throw new Error('selectOne for "main > section .row > .column table" returned null');

const sizes = target.querySelectorAll('tr > td:nth-child(2)').map((n) => n.textContent);
console.log('target found:', target.tagName);
console.log('sizes:', JSON.stringify(sizes));
console.log('active domutils:', domutilsVersion);

if (sizes.join(',') !== '512x512,2732x2732') throw new Error('unexpected sizes: ' + sizes.join(','));
if (domutilsVersion !== '4.1.0') throw new Error('domutils is not pinned to 4.1.0: ' + domutilsVersion);

// css-select corpus through the overridden domutils (matches the pre-override output).
const corpus = {
  'ul#list li.item': 'One,Three,Two',
  'li:first-child': 'One',
  'li:not(.active)': 'Three,Two',
  'li[data-x="2"]': 'Two',
  'p span + b': 'bold',
  'p > span': 'inner',
};
for (const [sel, want] of Object.entries(corpus)) {
  const got = doc.querySelectorAll(sel).map((n) => n.textContent.trim()).sort().join(',');
  const norm = want.split(',').sort().join(',');
  if (got !== norm) throw new Error(`selector ${sel}: got ${got}, want ${norm}`);
}
console.log('OK: capacitor/assets selector path works on domutils 4.1.0');
