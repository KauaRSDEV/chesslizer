// monta site/index.html com as artes e fontes embutidas
const fs = require('fs');
const { GRANDES, junta } = require('./partes.js');
const versao = require('./versao.js');
const sons = require('./sons.js');
const b = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64');
const font = (n, f, w) => `@font-face{font-family:'${n}';font-weight:${w};src:url(${b('node_modules/@fontsource/' + f, 'font/woff2')}) format('woff2')}`;
const map = {
  '@CSS@': fs.readFileSync('src/style.css', 'utf8') + fs.readFileSync('src/filme.css', 'utf8'),
  '@BOARD@': b('art/board.webp', 'image/webp'),
  '@SCENE@': fs.readFileSync('art/scene.svg', 'utf8'),
  '@MARK@': fs.readFileSync('art/mark.svg', 'utf8'),
  '/*FONTS*/': font('Grenze', 'grenze/files/grenze-latin-400-normal.woff2', 400) +
  font('Grenze', 'grenze/files/grenze-latin-500-normal.woff2', 500) +
  font('Grenze Gotisch', 'grenze-gotisch/files/grenze-gotisch-latin-500-normal.woff2', 500)
};
let h = fs.readFileSync('src/index.html', 'utf8');
for (const [k, v] of Object.entries(map)) {
  if (!h.includes(k)) throw k;
  h = h.split(k).join(v);
}
fs.writeFileSync('site/index.html', h);
fs.writeFileSync('site/versao.js', `window.VERSAO = ${JSON.stringify(versao.le(), null, 2)};\n`);
for (const f of [
  'junta.js', 'nuvem.js', 'app.js', 'vision.js', 'segue.js', 'eye.js', 'malha.js', 'pos.js', 'review.js',
  'resumo.js', 'partidas.js', 'historico.js', 'filme.js', 'sound.js', 'clock.js', 'bot.js', 'maia.js',
  'lessons.js', 'learn.js', 'forge.js', 'puzzle.js', 'save.js', 'elo.js', 'arrasta.js'
]) {
  if (GRANDES[f]) {
    fs.writeFileSync('site/' + f, junta(f));
  } else {
    fs.copyFileSync('src/' + f, 'site/' + f);
  }
}
fs.writeFileSync('site/batida.js', sons.batida());
const D = 'node_modules/onnxruntime-web/dist/';
for (const [a, b] of [
  [D + 'ort.wasm.min.js', 'ort.js'],
  [D + 'ort-wasm-simd-threaded.mjs', 'ortm.js'],
  [D + 'ort-wasm-simd-threaded.wasm', 'ort.wasm'],
  ['maia/int8.onnx', 'maia.onnx'],
  ['olho/eye.onnx', 'eye.onnx'],
  ['olho/grossa.onnx', 'grossa.onnx'],
  ['olho/fina.onnx', 'fina.onnx'],
  ['olho/letra.onnx', 'letra.onnx']
]) {
  fs.copyFileSync(a, 'site/' + b);
}
