/* Organiza o CSS: uma declaração por linha e um seletor por linha. Regra com uma declaração só fica numa linha.
     node arruma/css.js arquivo.css ... */
const fs = require('fs');

const LARGURA = 110;

/** separa em comentários, regras com { } e declarações, respeitando textos e parênteses */
function le(css, i = 0, dentro = false) {
  const saida = [];
  let atual = '';

  const fecha = () => {
    const t = atual.trim();
    if (t) saida.push({ t: 'decl', x: t });
    atual = '';
  };

  while (i < css.length) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const f = css.indexOf('*/', i + 2) + 2;
      if (atual.trim()) {
        atual += css.slice(i, f);
      } else {
        saida.push({ t: 'nota', x: css.slice(i, f) });
      }
      i = f;
    } else if (c === '"' || c === "'") {
      let f = i + 1;
      while (css[f] !== c) f += css[f] === '\\' ? 2 : 1;
      atual += css.slice(i, f + 1);
      i = f + 1;
    } else if (c === '(') {
      const f = fimDoParentese(css, i);
      atual += css.slice(i, f);
      i = f;
    } else if (c === ';') {
      fecha();
      i++;
    } else if (c === '{') {
      const r = le(css, i + 1, true);
      saida.push({ t: 'regra', x: atual.trim(), filhos: r.saida });
      atual = '';
      i = r.i;
    } else if (c === '}') {
      if (!dentro) throw Error('sobrou um }');
      fecha();
      return { saida, i: i + 1 };
    } else {
      atual += c;
      i++;
    }
  }
  fecha();
  return { saida, i };
}

function fimDoParentese(css, i) {
  let fundo = 0;
  for (; i < css.length; i++) {
    const c = css[i];
    if (c === '"' || c === "'") {
      i++;
      while (css[i] !== c) i += css[i] === '\\' ? 2 : 1;
    } else if (c === '(') {
      fundo++;
    } else if (c === ')' && !--fundo) return i + 1;
  }
  throw Error('faltou fechar um parêntese');
}

/** corta o texto nas vírgulas que estão fora de parênteses e de aspas */
function virgulas(x) {
  const l = [];
  let ini = 0;
  for (let i = 0; i < x.length; i++) {
    if (x[i] === '(') {
      i = fimDoParentese(x, i) - 1;
    } else if (x[i] === '[') {
      i = x.indexOf(']', i);
    } else if (x[i] === ',') {
      l.push(x.slice(ini, i).trim());
      ini = i + 1;
    }
  }
  return [...l, x.slice(ini).trim()];
}

const espacos = x => (/["']/.test(x) ? x : x.replace(/\s+/g, ' '));

function declaracao(x) {
  if (x.startsWith('/*') || x.startsWith('@')) return x + (x.startsWith('/*') ? '' : ';');
  const k = x.indexOf(':');
  return `${x.slice(0, k).trim()}: ${espacos(x.slice(k + 1).trim())};`;
}

function escreve(itens, rec) {
  const margem = ' '.repeat(rec);
  const saida = [];
  itens.forEach((r, i) => {
    if (r.t === 'nota') {
      if (i && itens[i - 1].t !== 'nota') saida.push('');
      saida.push(margem + r.x);
      return;
    }
    if (r.t === 'decl') {
      saida.push(margem + declaracao(r.x));
      return;
    }
    const seletor = r.x.startsWith('@') ? espacos(r.x) : virgulas(espacos(r.x)).join(', ');
    const varias = !r.x.startsWith('@') && margem.length + seletor.length > LARGURA - 30;
    const topo = varias ? virgulas(espacos(r.x)).join(',\n' + margem) : seletor;
    const so = r.filhos.length === 1 && r.filhos[0].t === 'decl' && declaracao(r.filhos[0].x);
    if (i && itens[i - 1].t !== 'nota') saida.push('');
    if (!r.filhos.length) {
      saida.push(`${margem}${topo} {}`);
    } else if (so && !varias && margem.length + topo.length + so.length + 5 <= LARGURA) {
      saida.push(`${margem}${topo} { ${so} }`);
    } else {
      saida.push(`${margem}${topo} {`, escreve(r.filhos, rec + 2), margem + '}');
    }
  });
  return juntaCurtas(saida).join('\n');
}

/** regras de uma linha seguidas ficam juntas, sem linha vazia entre elas */
function juntaCurtas(l) {
  const curta = x => /^\s*[^\n]* \{ [^\n]* \}$/.test(x || '');
  return l.filter((x, i) => !(x === '' && curta(l[i - 1]) && curta(l[i + 1])));
}

const essencia = css => css.replace(/\s+/g, '').replace(/;}/g, '}').replace(/;$/, '');

function arruma(css) {
  const texto = escreve(le(css).saida, 0) + '\n';
  if (essencia(texto) !== essencia(css)) throw Error('o estilo mudou');
  return texto;
}

if (require.main === module) {
  for (const f of process.argv.slice(2)) {
    const css = fs.readFileSync(f, 'utf8');
    const texto = arruma(css);
    if (texto === css) continue;
    fs.writeFileSync(f, texto);
    console.log(`${f}: ${css.split('\n').length} para ${texto.split('\n').length} linhas`);
  }
}

module.exports = { arruma };
