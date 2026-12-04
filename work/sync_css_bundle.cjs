// Синхронизирует ps5-os.html с файлами src/css/* и src/js/*.
// Порядок блоков — как в src/index.html. Недостающие <style>/<script> вставляются.
const fs = require('fs');

const file = 'ps5-os.html';
const cssFiles = ['base', 'boot', 'home', 'views', 'real', 'downloads', 'extras', 'gameboot', 'gta', 'touch-controls'];

const idx = fs.readFileSync('src/index.html', 'utf8');
const jsFiles = [...idx.matchAll(/<script src="js\/([^"]+)"><\/script>/g)].map(m => m[1]);

let html = fs.readFileSync(file, 'utf8');
const norm = s => s.replace(/\r\n/g, '\n').trim();

/* ---------- CSS ---------- */
{
  const re = /<style[^>]*>([\s\S]*?)<\/style>/g;
  /* стили живут в head; внутри <script> (setup.js) встречается ложный '<style>' из строки кода */
  const headEnd = html.indexOf('<script');
  let blocks = [...html.matchAll(re)].filter((m) => m.index < headEnd);
  // вставляем недостающие пустые блоки в конец (порядок в index.html: ... gameboot, gta, touch-controls)
  if (blocks.length < cssFiles.length) {
    let out = '';
    let last = 0;
    // вставляем после последнего существующего style-блока
    const lastBlock = blocks[blocks.length - 1];
    out = html.slice(0, lastBlock.index + lastBlock[0].length) +
      Array(cssFiles.length - blocks.length).fill('<style></style>').join('') +
      html.slice(lastBlock.index + lastBlock[0].length);
    html = out;
    console.log('вставлено пустых <style>:', cssFiles.length - blocks.length);
    blocks = [...html.matchAll(re)].filter((m) => m.index < html.indexOf('<script'));
  }
  if (blocks.length !== cssFiles.length) {
    console.error('CSS: ожидалось ' + cssFiles.length + ' блоков, найдено ' + blocks.length);
    process.exit(1);
  }
  let out = '';
  let last = 0;
  let changed = 0;
  blocks.forEach((m, i) => {
    const name = cssFiles[i];
    const src = fs.readFileSync('src/css/' + name + '.css', 'utf8');
    out += html.slice(last, m.index);
    const openTag = m[0].slice(0, m[0].indexOf('>') + 1); // <style ...>
    if (norm(src) !== norm(m[1])) {
      out += openTag + src + '</style>';
      changed++;
      console.log('CSS обновлён: ' + name + '.css');
    } else {
      out += m[0];
    }
    last = m.index + m[0].length;
  });
  out += html.slice(last);
  html = out;
  console.log('CSS блоков:', blocks.length, 'обновлено:', changed);
}

/* ---------- JS ---------- */
{
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/g;
  let blocks = [...html.matchAll(re)];
  if (blocks.length < jsFiles.length) {
    const lastBlock = blocks[blocks.length - 1];
    const insertAt = lastBlock.index + lastBlock[0].length;
    html = html.slice(0, insertAt) +
      Array(jsFiles.length - blocks.length).fill('<script></script>').join('') +
      html.slice(insertAt);
    console.log('вставлено пустых <script>:', jsFiles.length - blocks.length);
    blocks = [...html.matchAll(re)];
  }
  if (blocks.length !== jsFiles.length) {
    console.error('JS: ожидалось ' + jsFiles.length + ' блоков, найдено ' + blocks.length);
    process.exit(1);
  }
  let out = '';
  let last = 0;
  let changed = 0;
  blocks.forEach((m, i) => {
    const name = jsFiles[i];
    const src = fs.readFileSync('src/js/' + name, 'utf8');
    out += html.slice(last, m.index);
    if (norm(src) !== norm(m[2])) {
      out += m[1] ? '<script' + m[1] + '>' + src + '</script>' : '<script>' + src + '</script>';
      changed++;
      console.log('JS обновлён: ' + name);
    } else {
      out += m[0];
    }
    last = m.index + m[0].length;
  });
  out += html.slice(last);
  html = out;
  console.log('JS блоков:', blocks.length, 'обновлено:', changed);
}

fs.writeFileSync(file, html, 'utf8');
console.log('Готово.');
