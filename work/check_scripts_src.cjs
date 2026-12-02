// Проверяет, совпадают ли блоки <script> в ps5-os.html с файлами src/js/*
const fs = require('fs');
const b = fs.readFileSync('ps5-os.html', 'utf8');
const ms = [...b.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
const idx = fs.readFileSync('src/index.html', 'utf8');
const srcs = [...idx.matchAll(/<script src="js\/([^"]+)"><\/script>/g)].map(m => m[1]);
console.log('bundle blocks:', ms.length, '| index scripts:', srcs.length);
const norm = s => s.replace(/\r\n/g, '\n').trim();
srcs.forEach((f, i) => {
  if (i >= ms.length) { console.log(f, '=> NO BLOCK IN BUNDLE'); return; }
  const src = fs.readFileSync('src/js/' + f, 'utf8');
  const ok = norm(src) === norm(ms[i][2]);
  console.log(String(i).padStart(2), f, 'match=' + ok, ok ? '' : ' src=' + src.length + ' blk=' + ms[i][2].length);
  if (!ok) {
    // найти первую различающуюся позицию
    const a = norm(src), c = norm(ms[i][2]);
    let p = 0; while (p < a.length && p < c.length && a[p] === c[p]) p++;
    console.log('   first diff at', p, JSON.stringify(a.slice(p, p + 60)), 'vs', JSON.stringify(c.slice(p, p + 60)));
  }
});
