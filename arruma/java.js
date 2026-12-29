/* Organiza o Java: uma instrução por linha, recuo de quatro espaços. Só mexe em espaços e quebras de linha: a sequência de
   palavras do programa, comentários incluídos, tem de sair igual.
     node arruma/java.js arquivo.java ... */
const fs = require('fs');

const LARGURA = 110;
const PALAVRA = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|[\w$]+(?:\.\d+\w*)?|->|::|\+\+|--|&&|\|\||[-+*/%&|^=!<>]=|\S/g;

function le(java) {
  const l = [];
  let antes = 0;
  for (const m of java.matchAll(PALAVRA)) {
    const vao = java.slice(antes, m.index);
    l.push({ x: m[0], espaco: vao.length > 0, linhas: vao.split('\n').length - 1 });
    antes = m.index + m[0].length;
  }
  return l;
}

/** par de cada chave, e quais são de lista de valores: new int[] { 1, 2 } */
function chaves(l) {
  const pilha = [];
  l.forEach((p, i) => {
    if (p.x === '{') {
      const a = l[i - 1];
      const pai = pilha.length ? l[pilha[pilha.length - 1]] : null;
      p.lista = !!a && (a.x === ']' || a.x === '=' || (!!pai && pai.lista && (a.x === ',' || a.x === '{')));
      pilha.push(i);
    } else if (p.x === '}') {
      const k = pilha.pop();
      l[k].par = i;
      p.par = k;
      p.lista = l[k].lista;
    }
  });
}

const nota = p => p.x.startsWith('//') || p.x.startsWith('/*');

/** bloco com uma instrução só, que cabe na linha */
function curto(l, i, coluna) {
  const dentro = l.slice(i + 1, l[i].par);
  if (dentro.some(p => (p.x === '{' && !p.lista) || p.x.startsWith('//'))) return false;
  if (dentro.filter(p => p.x === ';').length > 1) return false;
  const largura = dentro.reduce((a, p) => a + p.x.length + (p.espaco ? 1 : 0), 0);
  const cauda = l.slice(l[i].par + 1).findIndex(p => p.linhas > 0);
  const resto = l.slice(l[i].par, l[i].par + 1 + Math.max(0, cauda)).filter(
    p => ['}', ')', ';', ','].includes(p.x)
  ).length;
  return coluna + largura + resto + 3 <= LARGURA;
}

function escreve(java) {
  const l = le(java);
  chaves(l);
  const saida = [];
  let linha = '';
  let rec = 0;
  let parenteses = [0];
  let continua = false;

  const quebra = () => {
    if (linha.trim()) saida.push(linha.trimEnd());
    linha = '';
  };

  const junto = ['else', 'catch', 'finally', ')', ';', ',', '.'];
  l.forEach((p, i) => {
    const a = l[i - 1];
    const naLinha = a && !p.linhas;
    if (p.x === '}' && !p.lista && !l[p.par].curto) {
      quebra();
      rec--;
      parenteses.pop();
    } else if (a && a.quebraDepois && !(a.x === '}' && junto.includes(p.x)) && !(nota(p) && naLinha)) {
      quebra();
    } else if (
      p.linhas && linha.trim() && !(a && a.x === '}' && junto.includes(p.x)) && !(a && a.x === '{')
    ) {
      quebra();
      continua = !(a && (nota(a) || a.x.startsWith('@') || (l[i - 2] || {}).x === '@'));
    }
    if (!linha) {
      if (p.linhas > 1 && saida.length && !saida[saida.length - 1].endsWith('{') && p.x !== '}') {
        saida.push('');
      }
      linha = ' '.repeat(4 * (rec + (continua ? 2 : 0)));
      continua = false;
      linha += p.x;
    } else {
      const cola = a && a.x === '}' && a.quebraDepois && [')', ';', ',', '.'].includes(p.x);
      linha += (!cola && (p.espaco || (a && a.quebraDepois)) ? ' ' : '') + p.x;
    }
    if (p.x === '(') parenteses[parenteses.length - 1]++;
    if (p.x === ')') parenteses[parenteses.length - 1]--;
    if (p.x === '{' && !p.lista) {
      p.curto = curto(l, i, linha.length);
      if (!p.curto) {
        p.quebraDepois = true;
        rec++;
        parenteses.push(0);
      }
    } else if (p.x === '}' && !p.lista) {
      p.quebraDepois = !dentroDeCurto(l, i);
    } else if (p.x === ';' && !parenteses[parenteses.length - 1] && !dentroDeCurto(l, i)) {
      p.quebraDepois = true;
    } else if (p.x.startsWith('//') || (p.x.startsWith('/*') && a && a.quebraDepois)) p.quebraDepois = true;
  });
  quebra();
  return saida.join('\n') + '\n';
}

function dentroDeCurto(l, i) {
  for (let k = i - 1; k >= 0; k--) {
    if (l[k].x === '{' && l[k].curto && l[k].par > i) return true;
  }
  return false;
}

function arruma(java) {
  const texto = escreve(java);
  const palavras = t => JSON.stringify(le(t).map(p => p.x.replace(/\s+/g, ' ')));
  if (palavras(texto) !== palavras(java)) throw Error('o programa mudou');
  return texto;
}

if (require.main === module) {
  for (const f of process.argv.slice(2)) {
    const java = fs.readFileSync(f, 'utf8');
    const texto = arruma(java);
    if (texto === java) continue;
    fs.writeFileSync(f, texto);
    console.log(`${f}: ${java.split('\n').length} para ${texto.split('\n').length} linhas`);
  }
}

module.exports = { arruma };
