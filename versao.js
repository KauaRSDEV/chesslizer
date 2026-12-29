/* A versão dos dois apps. O número mora em package.json e a lista do que mudou, em HISTORICO.md.
     node versao.js           6.0.0
     node versao.js codigo    60000, o versionCode do Android, que nunca pode diminuir
     node versao.js data      2026-12-29
     node versao.js 6.1.0     muda o número e abre a seção dela no histórico */
const fs = require('fs');
const path = require('path');

const PACOTES = ['package.json', 'package-lock.json'].map(f => path.join(__dirname, f));
const HISTORICO = path.join(__dirname, 'HISTORICO.md');
const FORMA = /^\d+\.\d{1,2}\.\d{1,2}$/;

const numero = () => JSON.parse(fs.readFileSync(PACOTES[0], 'utf8')).version;

/** a seção da versão: a data e os itens antes de "Por dentro" */
function le(n = numero()) {
  if (!FORMA.test(n)) {
    throw Error(`Versão estranha em package.json: ${n}. Use três números, como 6.1.0.`);
  }
  const texto = fs.readFileSync(HISTORICO, 'utf8');
  const topo = texto.match(new RegExp(`^## ${n.replace(/\./g, '\\.')} \\((\\d\\d/\\d\\d/\\d{4})\\)$`, 'm'));
  if (!topo) throw Error(`A versão ${n} não está em HISTORICO.md.`);
  const secao = texto.slice(topo.index + topo[0].length).split(/^##/m)[0];
  const mudou = secao.split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2).trim());
  if (!mudou.length) throw Error(`Falta escrever em HISTORICO.md o que mudou na ${n}.`);
  return { n, data: topo[1], mudou };
}

const codigo = n => n.split('.').reduce((a, x) => a * 100 + +x, 0);

function muda(n) {
  if (codigo(n) <= codigo(numero())) {
    throw Error(`A versão atual já é ${numero()}, e o Android não aceita voltar.`);
  }
  for (const f of PACOTES) {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    j.version = n;
    if (j.packages) j.packages[''].version = n;
    fs.writeFileSync(f, JSON.stringify(j, null, 2) + '\n');
  }
  const texto = fs.readFileSync(HISTORICO, 'utf8');
  const hoje = new Date().toLocaleDateString('pt-BR');
  if (!texto.includes(`\n## ${n} (`)) {
    fs.writeFileSync(HISTORICO, texto.replace('\n## ', `\n## ${n} (${hoje})\n\n\n## `));
  }
  console.log(`Agora é a ${n}. Escreva em HISTORICO.md o que mudou.`);
}

if (require.main === module) {
  const [pede] = process.argv.slice(2);
  try {
    if (FORMA.test(pede || '')) {
      muda(pede);
    } else if (pede === 'codigo') {
      console.log(codigo(numero()));
    } else if (pede === 'data') {
      console.log(le().data.split('/').reverse().join('-'));
    } else {
      console.log(numero());
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

module.exports = { numero, le, codigo };
