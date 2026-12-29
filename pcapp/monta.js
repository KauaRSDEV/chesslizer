// monta pcapp/pc: a página que roda no notebook e que o celular também entrega pelo navegador
const fs = require('fs');
const { junta } = require('../partes.js');
const b = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64');
const o = 'pcapp/pc/';
fs.mkdirSync(o, { recursive: true });
const font = (n, f, w) => `@font-face{font-family:'${n}';font-weight:${w};src:url(${b('node_modules/@fontsource/' + f, 'font/woff2')}) format('woff2')}`;
const fs_ =
  font('Grenze', 'grenze/files/grenze-latin-400-normal.woff2', 400) +
  font('Grenze', 'grenze/files/grenze-latin-500-normal.woff2', 500) +
  font('Grenze Gotisch', 'grenze-gotisch/files/grenze-gotisch-latin-500-normal.woff2', 500);
fs.writeFileSync(
  o + 'estilo.css',
  (
    fs.readFileSync('pcapp/src/estilo.css', 'utf8') + fs.readFileSync('src/filme.css', 'utf8')
  ).replace('/*FONTS*/', fs_).replace('@BOARD@', b('art/board.webp', 'image/webp'))
);
fs.writeFileSync(
  o + 'index.html',
  fs.readFileSync('pcapp/src/index.html', 'utf8').replace('@MARK@', fs.readFileSync('art/mark.svg', 'utf8'))
);
const w = {};
new Function('window', fs.readFileSync('site/data.js', 'utf8'))(w);
fs.writeFileSync(
  o + 'pecas.js',
  'window.PIECES = ' +
  JSON.stringify(w.PIECES) +
  ';\nwindow.TABULEIRO = ' +
  JSON.stringify(b('art/board.webp', 'image/webp')) +
  ';\nwindow.MARCA = ' +
  JSON.stringify(fs.readFileSync('art/mark.svg', 'utf8')) +
  ';\nwindow.BRASA = ' +
  JSON.stringify(w.BRASA) +
  ';\n'
);
// o estilo do próprio celular, para a cópia da tela dele, mais o arranjo para a tela larga
const cel = fs.readFileSync('src/style.css', 'utf8')
  .replace('/*FONTS*/', '')
  .replace('@BOARD@', b('art/board.webp', 'image/webp'))
  .replace(/^:root \{/m, ':host {')
  .replace(/(^|[},]) *body(?=[{.\s])/gm, '$1 .corpo');
if (/@[A-Z]+@/.test(cel) || !cel.includes('.corpo {') || !cel.includes('.corpo.lc')) {
  throw 'celular.css';
}
fs.writeFileSync(o + 'celular.css', cel + fs.readFileSync('pcapp/src/area.css', 'utf8'));
for (const [a, c] of [
  ['pcapp/src/espelho.js', 'espelho.js'],
  ['pcapp/src/anota.js', 'anota.js'],
  ['src/review.js', 'review.js'],
  ['src/filme.js', 'filme.js'],
  ['site/batida.js', 'batida.js'],
  ['site/chess.js', 'chess.js'],
  ['site/versao.js', 'versao.js']
]) {
  fs.copyFileSync(a, o + c);
}
fs.writeFileSync(o + 'notebook.js', junta('notebook.js'));
console.log(fs.readdirSync(o).map(f => f + ' ' + (fs.statSync(o + f).size >> 10) + ' KB').join(', '));

// pcapp/nucleo: o app do celular, para o computador funcionar sem ele. Fica de fora só o que lê a câmera
const N = 'pcapp/nucleo/';
const CAMERA = ['eye.onnx', 'grossa.onnx', 'fina.onnx', 'letra.onnx'];
fs.rmSync(N, { recursive: true, force: true });
fs.mkdirSync(N);
for (const f of fs.readdirSync('site')) {
  if (/\.(js|wasm|onnx)$/.test(f) && !CAMERA.includes(f)) fs.copyFileSync('site/' + f, N + f);
}
fs.copyFileSync('pcapp/shell/ponte.js', N + 'ponte.js');
const pagina = fs.readFileSync('site/index.html', 'utf8');
const antes = '<script src="save.js"></script>';
if (!pagina.includes(antes)) throw 'site/index.html mudou: não achei onde pôr a ponte';
fs.writeFileSync(N + 'index.html', pagina.replace(antes, '<script src="ponte.js"></script>\n' + antes));
