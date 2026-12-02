// Проверяет, совпадают ли блоки <style> в ps5-os.html с файлами src/css/*
const fs = require('fs');
const b = fs.readFileSync('ps5-os.html', 'utf8');
const ms = [...b.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)];
const cssFiles = ['base', 'boot', 'home', 'views', 'real', 'downloads', 'extras', 'gameboot', 'gta', 'touch-controls'];
console.log('bundle blocks:', ms.length, '| expected:', cssFiles.length);
const norm = s => s.replace(/\r\n/g, '\n').trim();
cssFiles.forEach((f, i) => {
  if (i >= ms.length) { console.log(f, '=> NO BLOCK IN BUNDLE'); return; }
  const src = fs.readFileSync('src/css/' + f + '.css', 'utf8');
  const ok = norm(src) === norm(ms[i][1]);
  console.log(String(i).padStart(2), f, 'match=' + ok, ok ? '' : ' src=' + src.length + ' blk=' + ms[i][1].length);
});
