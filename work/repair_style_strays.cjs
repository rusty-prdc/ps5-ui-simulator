// Ремонт: CSS, вставленный перед <style></style> (вне тега), возвращает внутрь.
const fs = require('fs');
const file = 'ps5-os.html';
let html = fs.readFileSync(file, 'utf8');
// ...</style>STRAIGHT_CSS<style></style> -> ...</style><style>STRAIGHT_CSS</style>
const re = /(?<=<\/style>)((?:(?!<\/style>|<style)[\s\S])*?)<style><\/style>/g;
let n = 0;
html = html.replace(re, (m, css) => {
  if (!css.trim()) return m;
  n++;
  return '<style>' + css + '</style>';
});
fs.writeFileSync(file, html, 'utf8');
console.log('починено блоков:', n);
