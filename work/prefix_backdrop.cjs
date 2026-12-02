// Префикс backdrop-filter с -webkit- (iOS Safari < 18).
// Идемпотентно: сначала снимает все старые -webkit-декларации, потом ставит одну.
const fs = require('fs');
const dir = 'src/css';
let total = 0;
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.css'))) {
  const p = dir + '/' + f;
  const s = fs.readFileSync(p, 'utf8');
  const out = s
    .replace(/-webkit-backdrop-filter:[^;}]+;\s*/g, '')
    .replace(/([{;])(\s*)(backdrop-filter:[^;}]+)/g, (m, br, ws, decl) => {
      total++;
      return `${br}${ws}-webkit-${decl};${ws}${decl}`;
    });
  if (out !== s) fs.writeFileSync(p, out);
}
console.log('prefixed backdrop-filter:', total);
