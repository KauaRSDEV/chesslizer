const fs = require('fs');
const { Chess } = require('chess.js');
const R = require('./src/review.js');
const PT = require('./abre.js');
fs.mkdirSync('site', { recursive: true });
// aberturas: conjunto de posições de livro + nomes
const pos = new Set();
const names = {};
let skipped = 0;
for (const f of 'abcde') {
  for (const l of fs.readFileSync(f + '.tsv', 'utf8').trim().split('\n').slice(1)) {
    const [eco, name, pgn] = l.split('\t');
    const c = new Chess();
    for (const m of pgn.replace(/\d+\.+/g, ' ').trim().split(/\s+/)) {
      const x = c.move(m);
      pos.add(R.hash(R.epd(x.after)));
    }
    names[R.hash(R.epd(c.fen()))] = PT(name);
  }
}
const pc = {};
for (const f of fs.readdirSync('art').filter(f => /^[wb][KQRBNP]\.svg$/.test(f))) {
  pc[f.slice(0, 2)] = fs.readFileSync('art/' + f, 'utf8');
}
const br = {};
for (const k of ['calm', 'happy', 'hmm']) br[k] = fs.readFileSync(`art/brasa-${k}.svg`, 'utf8');
fs.writeFileSync(
  'site/data.js',
  '// Aberturas: lichess-org/chess-openings (CC0). Peças: desenho original do Chesslizer.\nwindow.BOOK = new Set("' +
  [...pos].join(' ') +
  '".split(" "));\nwindow.OPENINGS = ' +
  JSON.stringify(names) +
  ';\nwindow.PIECES = ' +
  JSON.stringify(pc) +
  ';\nwindow.BRASA = ' +
  JSON.stringify(br) +
  ';\n'
);
const js = fs.readFileSync('node_modules/stockfish/bin/stockfish-19-lite-single.js', 'utf8');
const wasm = fs.readFileSync('node_modules/stockfish/bin/stockfish-19-lite-single.wasm');
fs.writeFileSync(
  'site/engine.js',
  '// Stockfish.js 19 lite (GPLv3) - https://github.com/nmrugg/stockfish.js - código e wasm embutidos para rodar sem internet\nwindow.ENGINE_JS = ' +
  JSON.stringify(js).replace(/<\//g, '<\\/') +
  ';\nwindow.ENGINE_WASM = "' +
  wasm.toString('base64') +
  '";\n'
);
const cj = fs.readFileSync(
  'node_modules/chess.js/dist/cjs/chess.js',
  'utf8'
).replace(/\/\/# sourceMappingURL.*/, '');
fs.writeFileSync(
  'site/chess.js',
  '// chess.js 1.4.0 (BSD-2-Clause) - https://github.com/jhlywa/chess.js\nwindow.Chess = (function () { const exports = {}; ' +
  cj +
  '\nreturn exports.Chess; })();\n'
);
for (const f of ['vision.js', 'review.js']) fs.copyFileSync('src/' + f, 'site/' + f);
console.log('posições', pos.size);
