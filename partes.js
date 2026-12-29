/* Os três maiores arquivos do projeto ficam em pedaços, um por assunto. Aqui eles são juntados, na ordem do número, dentro do mesmo
   bloco: para o programa é um arquivo só, e o que um pedaço declara os outros enxergam. */
const fs = require('fs');
const path = require('path');

const GRANDES = {
  'app.js': { pasta: 'src/app', antes: '{', depois: '}' },
  'learn.js': { pasta: 'src/learn', antes: '(function (root) {', depois: '})(self);' },
  'notebook.js': { pasta: 'pcapp/src/notebook', antes: '(() => {', depois: '})();' }
};

/** o texto do arquivo inteiro */
function junta(nome) {
  const { pasta, antes, depois } = GRANDES[nome];
  const partes = fs.readdirSync(path.join(__dirname, pasta)).filter(f => /^\d\d-.*\.js$/.test(f)).sort();
  const texto = partes.map(
    f => `/* ===== ${pasta}/${f} ===== */\n` + fs.readFileSync(path.join(__dirname, pasta, f), 'utf8')
  );
  return [antes, ...texto, depois, ''].join('\n');
}

module.exports = { GRANDES, junta };
