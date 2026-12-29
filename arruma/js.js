/* Organiza o JavaScript do projeto: uma instrução por linha, recuo de dois espaços e linhas de até 110 colunas.
     node arruma.js arquivo.js ...      reescreve os arquivos
     node arruma.js --confere arq.js    só diz quais estão fora do formato
   Não muda o programa. Depois de escrever, lê o resultado e compara as duas árvores; se elas diferirem ou se faltar um
   comentário, o arquivo fica como estava. Usa o acorn que já vem dentro do Node, sem instalar nada. */
const fs = require('fs');

if (require.main === module && !process.execArgv.includes('--expose-internals')) {
  const { spawnSync } = require('child_process');
  const args = ['--expose-internals', '--no-warnings', __filename, ...process.argv.slice(2)];
  process.exit(spawnSync(process.execPath, args, { stdio: 'inherit' }).status);
}

const acorn = require('internal/deps/acorn/acorn/dist/acorn');

const LARGURA = 110;
const CURTA = 100;

/* ---------- blocos do texto ----------
   O texto é montado em blocos, e quem decide onde quebrar é imprime(): um grupo fica numa linha só quando cabe. */
const linha = { t: 'linha' };
const macia = { t: 'linha', macia: true };
const dura = { t: 'linha', dura: true };
const recua = c => ({ t: 'recua', c });
const grupo = (c, quebra = false) => ({ t: 'grupo', c, quebra });
const seQuebra = (sim, nao = '') => ({ t: 'se', sim, nao });
const tenta = opcoes => ({ t: 'tenta', opcoes });
const reto = c => ({ t: 'reto', c });
const junta = (sep, l) => l.flatMap((x, i) => (i ? [sep, x] : [x]));

/** o bloco tem uma quebra obrigatória? */
function quebra(d) {
  if (typeof d === 'string') return d.includes('\n');
  if (Array.isArray(d)) return d.some(quebra);
  if (d.q === undefined) d.q = calculaQuebra(d);
  return d.q;
}

function calculaQuebra(d) {
  if (d.t === 'linha') return !!d.dura;
  if (d.t === 'tenta') return false;
  if (d.t === 'se') return quebra(d.sim);
  return !!d.quebra || quebra(d.c);
}

const temDura = d => {
  if (typeof d === 'string') return false;
  if (Array.isArray(d)) return d.some(temDura);
  if (d.t === 'linha') return !!d.dura;
  if (d.t === 'tenta') return temDura(d.opcoes[0]);
  if (d.t === 'se') return temDura(d.sim);
  return temDura(d.c);
};

/** cabe até a primeira quebra de linha? */
function cabe(resta, pilha, resto) {
  const fila = [...pilha];
  let r = resto.length;
  while (resta >= 0) {
    if (!fila.length) {
      if (!r) return true;
      const [, modo, d] = resto[--r];
      fila.push([modo, d, false]);
      continue;
    }
    const [modo, d, meu] = fila.pop();
    if (typeof d === 'string') {
      const n = d.indexOf('\n');
      if (n >= 0) return resta - n >= 0;
      resta -= d.length;
    } else if (Array.isArray(d)) {
      for (let i = d.length - 1; i >= 0; i--) fila.push([modo, d[i], meu]);
    } else if (d.t === 'linha') {
      if (d.dura || modo === 'quebra') return true;
      if (!d.macia) resta--;
    } else if (d.t === 'grupo') {
      fila.push([quebra(d) ? 'quebra' : meu ? 'reto' : modo, d.c, meu]);
    } else if (d.t === 'se') {
      fila.push([modo, modo === 'quebra' ? d.sim : d.nao, meu]);
    } else if (d.t === 'tenta') {
      fila.push([modo, d.opcoes[0], meu]);
    } else {
      fila.push([modo, d.c, meu]);
    }
  }
  return false;
}

function imprime(doc) {
  const sai = [];
  const pilha = [[0, 'quebra', doc]];
  let col = 0;

  const poe = s => {
    sai.push(s);
    const n = s.lastIndexOf('\n');
    col = n < 0 ? col + s.length : s.length - n - 1;
  };

  while (pilha.length) {
    const [rec, modo, d] = pilha.pop();
    if (typeof d === 'string') {
      poe(d);
    } else if (Array.isArray(d)) {
      for (let i = d.length - 1; i >= 0; i--) pilha.push([rec, modo, d[i]]);
    } else if (d.t === 'recua') {
      pilha.push([rec + 2, modo, d.c]);
    } else if (d.t === 'reto') {
      pilha.push([rec, 'reto', d.c]);
    } else if (d.t === 'se') {
      pilha.push([rec, modo, modo === 'quebra' ? d.sim : d.nao]);
    } else if (d.t === 'linha') {
      if (d.dura || modo === 'quebra') {
        poe('\n' + ' '.repeat(rec));
      } else if (!d.macia) poe(' ');
    } else if (d.t === 'grupo') {
      const cabeReto = !quebra(d) && (modo === 'reto' || cabe(LARGURA - col, [['reto', d.c, true]], pilha));
      pilha.push([rec, cabeReto ? 'reto' : 'quebra', d.c]);
    } else if (d.t === 'tenta') {
      const [a, ...outras] = d.opcoes;
      if (!temDura(a) && (modo === 'reto' || cabe(LARGURA - col, [['reto', a, true]], pilha))) {
        pilha.push([rec, 'reto', a]);
        continue;
      }
      const o = outras.find(
        (x, i) => i === outras.length - 1 || cabe(LARGURA - col, [['quebra', x, true]], pilha)
      );
      pilha.push([rec, 'quebra', o]);
    }
  }
  return sai.join('').replace(/[ \t]+$/gm, '') + '\n';
}

/* ---------- do programa para os blocos ---------- */
function escreve(fonte) {
  const notas = [];
  const arvore = acorn.parse(
    fonte,
    {
      ecmaVersion: 'latest',
      preserveParens: true,
      allowReturnOutsideFunction: true,
      allowAwaitOutsideFunction: true,
      allowHashBang: true,
      onComment: (bloco, texto, ini, fim) => notas.push({ bloco, texto, ini, fim, usado: false })
    }
  );
  const inicioDaLinha = p => fonte.lastIndexOf('\n', p - 1) + 1;
  const fimDaLinha = p => (fonte.indexOf('\n', p) < 0 ? fonte.length : fonte.indexOf('\n', p));
  const mesmaLinha = (a, b) => !fonte.slice(Math.min(a, b), Math.max(a, b)).includes('\n');
  const sozinha = n => !fonte.slice(inicioDaLinha(n.ini), n.ini).trim();
  const ultima = n => !fonte.slice(n.fim, fimDaLinha(n.fim)).trim();
  const livres = (a, b) => notas.filter(n => !n.usado && n.ini >= a && n.fim <= b);
  const bruto = n => fonte.slice(n.start, n.end);

  /** o comentário numa linha dele; os de // muito compridos são quebrados em várias */
  function nota(n, rec = 0) {
    n.usado = true;
    if (n.bloco) {
      const margem = n.ini - inicioDaLinha(n.ini);
      const recuo = l => Math.min(margem, l.length - l.trimStart().length);
      return `/*${n.texto}*/`.split('\n').map((l, i) => (i ? l.slice(recuo(l)) : l));
    }
    const texto = n.texto.replace(/^ /, '').trimEnd();
    if (texto.length <= LARGURA - 3 - rec) return [('// ' + texto).trimEnd()];
    const saida = [];
    let atual = '';
    for (const p of texto.split(' ')) {
      if (atual && atual.length + p.length + 1 > LARGURA - 3 - rec) {
        saida.push('// ' + atual);
        atual = p;
      } else {
        atual = atual ? atual + ' ' + p : p;
      }
    }
    return [...saida, '// ' + atual];
  }

  /* ----- instruções ----- */
  const SIMPLES = [
    'ExpressionStatement',
    'ReturnStatement',
    'BreakStatement',
    'ContinueStatement',
    'ThrowStatement'
  ];
  const simples = s =>
    SIMPLES.includes(s.type) && !(s.expression && s.expression.type === 'SequenceExpression');
  const conteudo = s => (s.type === 'BlockStatement' ? s.body.filter(x => x.type !== 'EmptyStatement') : [s]);
  const curto = d => !temDura(d) && larguraReta(d) <= CURTA;

  function larguraReta(d) {
    if (typeof d === 'string') return d.length;
    if (Array.isArray(d)) return d.reduce((a, x) => a + larguraReta(x), 0);
    if (d.t === 'linha') return d.macia ? 0 : 1;
    if (d.t === 'se') return larguraReta(d.nao);
    if (d.t === 'tenta') return larguraReta(d.opcoes[0]);
    return larguraReta(d.c);
  }

  const literal = e => !e || ['Literal', 'Identifier', 'UnaryExpression'].includes(e.type);

  /** uma instrução da fonte pode virar várias: cada const da lista e cada parte de "a, b, c" ganha a sua linha */
  function parte(s) {
    if (s.type === 'EmptyStatement') return [];
    if (s.type === 'VariableDeclaration' && s.declarations.length > 1) {
      const juntas = s.declarations.every(d => d.id.type === 'Identifier' && literal(d.init));
      if (!juntas || s.end - s.start > 90) {
        return s.declarations.map(
          (d, i) => ({
            type: 'VariableDeclaration',
            kind: s.kind,
            declarations: [d],
            start: i ? d.start : s.start,
            end: i === s.declarations.length - 1 ? s.end : d.end
          })
        );
      }
    }
    if (s.type === 'ExpressionStatement' && s.expression.type === 'SequenceExpression') {
      const l = s.expression.expressions;
      return l.map(
        (e, i) => ({
          type: 'ExpressionStatement',
          expression: e,
          start: i ? e.start : s.start,
          end: i === l.length - 1 ? s.end : e.end
        })
      );
    }
    return [s];
  }

  const grande = (s, d) =>
    (s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration' || ehFuncao(s)) && temDura(d);

  const ehFuncao = s => {
    const d = s.type === 'VariableDeclaration' && s.declarations[0].init;
    return !!d && ['ArrowFunctionExpression', 'FunctionExpression'].includes(d.type);
  };

  /** as instruções entre ini e fim, com os comentários que estão entre elas */
  function corpo(lista, ini, fim) {
    const itens = lista.flatMap(parte).map(s => ({ s, antes: [], depois: [], d: null }));
    const soltas = [];
    for (const n of livres(ini, fim)) {
      const k = itens.findIndex(x => x.s.end > n.ini);
      const dentro = k >= 0 && itens[k].s.start < n.ini;
      if (dentro) continue;
      const anterior = k < 0 ? itens[itens.length - 1] : itens[k - 1];
      const proxima = k < 0 ? null : itens[k];
      if (sozinha(n) || !anterior || !mesmaLinha(anterior.s.end, n.ini)) {
        (proxima ? proxima.antes : soltas).push(n);
      } else if (!ultima(n) && proxima) {
        proxima.antes.push(n);
      } else {
        /* fecha uma linha: se havia várias instruções nela, o comentário fala da linha toda e sobe para antes da primeira */
        const topo = inicioDaLinha(n.ini);
        const primeira = itens.find(x => x.s.start >= topo && x.s.start < n.ini) || anterior;
        const so = primeira === anterior && anterior.s.start >= topo;
        if (so && n.fim - n.ini < 60) {
          anterior.depois.push(n);
        } else {
          primeira.antes.push(n);
        }
      }
      n.usado = true;
    }
    const saida = [];
    itens.forEach((x, i) => {
      x.d = instrucao(x.s);
      // comentários no meio de uma expressão sobem para cima dela
      const presas = livres(x.s.start, x.s.end);
      const cima = [...x.antes, ...presas];
      const fimAntes = i ? itens[i - 1].s.end : ini;
      const comeco = x.antes.length ? x.antes[0].ini : x.s.start;
      const vao = i > 0 && /\n[ \t]*\r?\n/.test(fonte.slice(fimAntes, comeco));
      const respira = i > 0 && (grande(x.s, x.d) || grande(itens[i - 1].s, itens[i - 1].d));
      if (i) saida.push(dura);
      if (vao || respira) saida.push(dura);
      for (const n of cima) saida.push(junta(dura, nota(n)), dura);
      saida.push(x.d);
      if (x.depois.length) saida.push(' ' + x.depois.map(n => nota(n, -999).join(' ')).join(' '));
    });
    for (const n of soltas) {
      if (saida.length) saida.push(dura);
      saida.push(junta(dura, nota(n)));
    }
    return saida;
  }

  function bloco(b) {
    const d = corpo(b.body, b.start + 1, b.end - 1);
    return d.length ? ['{', recua([dura, ...d]), dura, '}'] : '{}';
  }

  /** corpo de função: numa linha só quando tem uma instrução simples e curta */
  function corpoFuncao(b) {
    const l = conteudo(b);
    if (l.length === 1 && simples(l[0]) && !livres(b.start, b.end).length) {
      const d = instrucao(l[0]);
      if (!temDura(d) && larguraReta(d) <= 72) {
        return tenta([['{ ', d, ' }'], ['{', recua([dura, d]), dura, '}']]);
      }
    }
    return bloco(b);
  }

  /** corpo de if, for e while quando precisa de chaves */
  function chaves(s) {
    if (s.type === 'BlockStatement') return bloco(s);
    return ['{', recua([dura, ...corpo([s], s.start, s.end)]), dura, '}'];
  }

  function controle(cabeca, s) {
    if (s.type === 'EmptyStatement') return [cabeca, ';'];
    const l = conteudo(s);
    if (l.length === 1 && simples(l[0]) && !livres(s.start, s.end).length) {
      const d = [cabeca, ' ', instrucao(l[0])];
      if (curto(d)) return d;
    }
    return [cabeca, ' ', chaves(s)];
  }

  function seNao(s) {
    const cabeca = ['if (', condicao(s.test), ')'];
    if (!s.alternate) return controle(cabeca, s.consequent);
    const alt = s.alternate;
    return [
      cabeca,
      ' ',
      chaves(s.consequent),
      ' else ',
      alt.type === 'IfStatement' ? seNao(comElse(alt)) : chaves(alt)
    ];
  }

  /* depois de um else, o if sempre leva chaves */
  const comElse = s => (s.alternate ? s : { ...s, forca: true });

  const condicao = e => grupo([recua([macia, expressao(e)]), macia]);

  function instrucao(s) {
    switch (s.type) {
      case 'ExpressionStatement':
        return [expressao(s.expression), ';'];
      case 'VariableDeclaration':
        return [declara(s), ';'];
      case 'FunctionDeclaration':
        return funcao(s, true);
      case 'ClassDeclaration':
        return classe(s);
      case 'ReturnStatement':
        return s.argument ? ['return ', devolve(s.argument), ';'] : 'return;';
      case 'ThrowStatement':
        return ['throw ', devolve(s.argument), ';'];
      case 'BreakStatement':
        return s.label ? `break ${s.label.name};` : 'break;';
      case 'ContinueStatement':
        return s.label ? `continue ${s.label.name};` : 'continue;';
      case 'IfStatement':
        return s.forca ? [['if (', condicao(s.test), ')'], ' ', chaves(s.consequent)] : seNao(s);
      case 'ForStatement':
        {
          const p = [
            s.init ? (s.init.type === 'VariableDeclaration' ? declara(s.init) : expressao(s.init)) : ''
          ];
          p.push(s.test ? [linha, expressao(s.test)] : '', s.update ? [linha, expressao(s.update)] : '');
          const vazio = !s.init && !s.test && !s.update;
          return controle(
            vazio ? 'for (;;)' : ['for (', grupo([recua([macia, p[0], ';', p[1], ';', p[2]]), macia]), ')'],
            s.body
          );
        }
      case 'ForOfStatement':
      case 'ForInStatement':
        {
          const e = s.left.type === 'VariableDeclaration' ? declara(s.left) : expressao(s.left);
          const meio = s.type === 'ForOfStatement' ? ' of ' : ' in ';
          return controle([s.await ? 'for await (' : 'for (', e, meio, expressao(s.right), ')'], s.body);
        }
      case 'WhileStatement':
        return controle(['while (', condicao(s.test), ')'], s.body);
      case 'DoWhileStatement':
        return ['do ', chaves(s.body), ' while (', condicao(s.test), ');'];
      case 'BlockStatement':
        return bloco(s);
      case 'LabeledStatement':
        return [s.label.name, ': ', instrucao(s.body)];
      case 'TryStatement':
        return tentativa(s);
      case 'SwitchStatement':
        return [
          'switch (',
          expressao(s.discriminant),
          ') {',
          recua([dura, ...junta(dura, s.cases.map(caso))]),
          dura,
          '}'
        ];
      case 'EmptyStatement':
        return ';';
    }
    throw Error('instrução que eu não conheço: ' + s.type);
  }

  function caso(c) {
    const topo = c.test ? ['case ', expressao(c.test), ':'] : 'default:';
    return c.consequent.length
      ? [topo, recua([dura, ...corpo(c.consequent, c.consequent[0].start, c.end)])]
      : topo;
  }

  function tentativa(s) {
    const partes = [s.block, s.handler && s.handler.body, s.finalizer].filter(Boolean);
    const leve = b => b.body.length === 0 || (b.body.length === 1 && simples(b.body[0]));
    const param = s.handler && s.handler.param ? ['(', padrao(s.handler.param), ') '] : '';
    if (partes.every(leve) && !livres(s.start, s.end).length) {
      const b = x => (x.body.length ? ['{ ', instrucao(x.body[0]), ' }'] : '{}');
      const d = ['try ', b(s.block)];
      if (s.handler) d.push(' catch ', param, b(s.handler.body));
      if (s.finalizer) d.push(' finally ', b(s.finalizer));
      if (curto(d)) return d;
    }
    const d = ['try ', bloco(s.block)];
    if (s.handler) d.push(' catch ', param, bloco(s.handler.body));
    if (s.finalizer) d.push(' finally ', bloco(s.finalizer));
    return d;
  }

  const devolve = e => (
    ['BinaryExpression', 'LogicalExpression'].includes(e.type) ? grupo(recua(expressao(e))) : expressao(e)
  );

  function declara(s) {
    const d = s.declarations.map(x => atribui(padrao(x.id), '=', x.init));
    return [s.kind + ' ', d.length > 1 ? grupo(recua(junta([',', linha], d))) : d[0]];
  }

  /** "nome = valor": contas compridas passam para a linha de baixo; o resto começa logo depois do sinal */
  function atribui(esq, op, dir) {
    if (!dir) return esq;
    const conta = ['BinaryExpression', 'LogicalExpression'].includes(dir.type);
    const texto = dir.type === 'Literal' && typeof dir.value === 'string' && bruto(dir).length > 60;
    if (conta || texto) return grupo([esq, ` ${op}`, recua([linha, expressao(dir)])]);
    return [esq, ` ${op} `, expressao(dir)];
  }

  /* ----- funções, classes e objetos ----- */
  function parametros(l) {
    if (!l.length) return '()';
    const d = l.map(padrao);
    if (l.length === 1 && l[0].type === 'ObjectPattern') return ['(', d[0], ')'];
    if (l.every(p => p.type === 'Identifier') && larguraReta(d) <= 40) {
      return ['(', ...junta(', ', d), ')'];
    }
    return grupo(['(', recua([macia, ...junta([',', linha], d)]), macia, ')']);
  }

  function funcao(f, declaracao) {
    const nome = f.id ? ' ' + f.id.name : declaracao ? '' : ' ';
    return [
      f.async ? 'async ' : '',
      'function',
      f.generator ? '*' : '',
      nome,
      parametros(f.params),
      ' ',
      corpoFuncao(f.body)
    ];
  }

  function seta(f) {
    const so = f.params.length === 1 && f.params[0].type === 'Identifier';
    const cabeca = [f.async ? 'async ' : '', so ? f.params[0].name : parametros(f.params), ' =>'];
    if (f.body.type === 'BlockStatement') return [...cabeca, ' ', corpoFuncao(f.body)];
    const junto = [
      'ArrayExpression',
      'ObjectExpression',
      'TemplateLiteral',
      'ArrowFunctionExpression',
      'ParenthesizedExpression'
    ];
    if (junto.includes(f.body.type)) return [...cabeca, ' ', expressao(f.body)];
    return [...cabeca, grupo(recua([linha, expressao(f.body)]))];
  }

  function metodo(m, valor) {
    const f = m.value;
    const tipo = m.kind === 'get' || m.kind === 'set' ? m.kind + ' ' : '';
    const chave = m.computed ? ['[', expressao(m.key), ']'] : bruto(m.key);
    return [
      valor,
      tipo,
      f.async ? 'async ' : '',
      f.generator ? '*' : '',
      chave,
      parametros(f.params),
      ' ',
      corpoFuncao(f.body)
    ];
  }

  function classe(c) {
    const topo = [
      'class',
      c.id ? ' ' + c.id.name : '',
      c.superClass ? [' extends ', expressao(c.superClass)] : '',
      ' '
    ];
    const saida = [];
    let antes = null;
    c.body.body.forEach((m, i) => {
      const comentarios = livres(i ? c.body.body[i - 1].end : c.body.start, m.start);
      const estatico = m.static ? 'static ' : '';
      const chave = m.computed ? ['[', expressao(m.key), ']'] : bruto(m.key);
      const campo = () => [estatico, chave, m.value ? [' = ', expressao(m.value)] : '', ';'];
      const d = m.type === 'MethodDefinition' ? metodo(m, estatico) : campo();
      if (i) saida.push(dura);
      if (i && (temDura(d) || temDura(antes))) saida.push(dura);
      for (const n of comentarios) saida.push(junta(dura, nota(n)), dura);
      saida.push(d);
      antes = d;
    });
    for (const n of livres(c.body.start, c.body.end)) saida.push(dura, junta(dura, nota(n)));
    return [...topo, '{', recua([dura, ...saida]), dura, '}'];
  }

  function propriedade(p) {
    if (p.type === 'SpreadElement' || p.type === 'RestElement') return ['...', expressao(p.argument)];
    if (p.method || p.kind === 'get' || p.kind === 'set') return metodo(p, '');
    if (p.shorthand) return expressao(p.value);
    const chave = p.computed ? ['[', expressao(p.key), ']'] : bruto(p.key);
    return [chave, ': ', expressao(p.value)];
  }

  /** itens separados por vírgula, com os comentários que estiverem entre eles */
  function lista(itens, ini, fim, desenha) {
    const saida = [];
    let forca = false;
    itens.forEach((x, i) => {
      const a = i ? itens[i - 1] : null;
      const antes = x ? livres(a ? a.end : ini, x.start) : [];
      const d = x ? desenha(x) : '';
      if (i) saida.push(',');
      const aoLado = antes.filter(n => a && !n.bloco && mesmaLinha(a.end, n.ini));
      for (const n of aoLado) {
        saida.push(' ' + nota(n, -999).join(' '));
        forca = true;
      }
      if (i) saida.push(aoLado.length ? dura : linha);
      for (const n of antes.filter(m => !m.usado)) {
        const acima = sozinha(n) || !n.bloco;
        saida.push(junta(dura, nota(n)), acima ? dura : ' ');
        forca = forca || acima;
      }
      saida.push(d);
    });
    if (itens.length) {
      for (const n of livres(itens[itens.length - 1] ? itens[itens.length - 1].end : ini, fim)) {
        saida.push(' ' + nota(n, -999).join(' '));
        forca = forca || !n.bloco;
      }
    }
    return { d: saida, forca };
  }

  function objeto(o) {
    if (!o.properties.length) return '{}';
    const { d, forca } = lista(o.properties, o.start, o.end, propriedade);
    return grupo(['{', recua([linha, ...d]), linha, '}'], forca);
  }

  const miudo = e =>
    !e || e.type === 'Literal' || (e.type === 'UnaryExpression' && e.argument.type === 'Literal');

  function vetor(v) {
    if (!v.elements.length) return '[]';
    const furo = v.elements[v.elements.length - 1] === null ? ',' : '';
    if (v.elements.length > 8 && v.elements.every(miudo) && !livres(v.start, v.end).length) {
      const d = v.elements.map((e, i) => [e ? expressao(e) : '', i < v.elements.length - 1 ? ',' : furo]);
      return grupo(['[', recua([macia, ...d.map((x, i) => (i ? grupo([linha, x]) : x))]), macia, ']']);
    }
    const { d, forca } = lista(v.elements, v.start, v.end, expressao);
    return grupo(['[', recua([macia, ...d]), furo, macia, ']'], forca);
  }

  /** o lado esquerdo de uma atribuição ou um parâmetro */
  function padrao(p) {
    if (p.type === 'AssignmentPattern') return [padrao(p.left), ' = ', expressao(p.right)];
    if (p.type === 'RestElement') return ['...', padrao(p.argument)];
    if (p.type === 'ObjectPattern') {
      if (!p.properties.length) return '{}';
      const d = p.properties.map(x => {
        if (x.type === 'RestElement') return ['...', padrao(x.argument)];
        if (x.shorthand) return padrao(x.value);
        return [x.computed ? ['[', expressao(x.key), ']'] : bruto(x.key), ': ', padrao(x.value)];
      });
      return grupo(['{', recua([linha, ...junta([',', linha], d)]), linha, '}']);
    }
    if (p.type === 'ArrayPattern') {
      const furo = p.elements.length && p.elements[p.elements.length - 1] === null ? ',' : '';
      return ['[', ...junta(', ', p.elements.map(x => (x ? padrao(x) : ''))), furo, ']'];
    }
    return expressao(p);
  }

  /* ----- expressões ----- */
  const PRIORIDADE = [['??'], ['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!=', '===', '!==']];

  const nivel = op => {
    const k = PRIORIDADE.findIndex(l => l.includes(op));
    if (k >= 0) return k;
    if (['<', '>', '<=', '>=', 'in', 'instanceof'].includes(op)) return 7;
    if (['<<', '>>', '>>>'].includes(op)) return 8;
    return op === '+' || op === '-' ? 9 : 10;
  };

  function conta(e) {
    const pecas = [];

    const abre = x => {
      if (
        ['BinaryExpression', 'LogicalExpression'].includes(x.type) && nivel(x.operator) === nivel(e.operator)
      ) {
        abre(x.left);
        pecas.push([` ${x.operator}`, linha, expressao(x.right)]);
      } else {
        pecas.push(expressao(x));
      }
    };

    abre(e.left);
    pecas.push([` ${e.operator}`, linha, expressao(e.right)]);
    return grupo(pecas);
  }

  function escolha(e) {
    if (e.alternate.type !== 'ConditionalExpression') {
      return grupo(
        [
          expressao(e.test),
          recua([linha, '? ', expressao(e.consequent), linha, ': ', expressao(e.alternate)])
        ]
      );
    }
    const casos = [];
    let x = e;
    while (x.type === 'ConditionalExpression') {
      casos.push(grupo([expressao(x.test), recua([linha, '? ', expressao(x.consequent)])]));
      x = x.alternate;
    }
    return grupo(
      [casos[0], recua([...casos.slice(1).map(c => [linha, ': ', c]), linha, ': ', expressao(x)])]
    );
  }

  const COLADOS = [
    'FunctionExpression',
    'ArrowFunctionExpression',
    'ObjectExpression',
    'ArrayExpression',
    'AssignmentExpression'
  ];
  const ABRACA = ['ArrowFunctionExpression', 'FunctionExpression', 'ObjectExpression', 'ArrayExpression'];

  function argumentos(l, ini, fim) {
    if (!l.length) return '()';
    const comNota = livres(ini, fim).filter(n => !l.some(a => n.ini >= a.start && n.fim <= a.end)).length;
    if (comNota) {
      const { d, forca } = lista(l, ini, fim, expressao);
      return grupo(['(', recua([macia, ...d]), macia, ')'], forca);
    }
    const d = l.map(expressao);
    const tudo = ['(', ...junta(', ', d), ')'];
    if (l.every(literal) && larguraReta(tudo) <= 40) return tudo;
    const aberto = grupo(['(', recua([macia, ...junta([',', linha], d)]), macia, ')'], true);
    const fimDaLista = l[l.length - 1];
    const antes = l.slice(0, -1);
    const vazio = x => (x.elements || x.properties || [1]).length === 0;
    if (
      ABRACA.includes(fimDaLista.type) &&
      !vazio(fimDaLista) &&
      !antes.some(a => ABRACA.includes(a.type) && !vazio(a))
    ) {
      if (d.slice(0, -1).some(temDura)) return aberto;
      const abraco = [
        '(',
        ...d.slice(0, -1).flatMap(x => [x, ', ']),
        grupo(d[d.length - 1], !temDura(d[d.length - 1])),
        ')'
      ];
      return tenta([tudo, abraco, aberto]);
    }
    if (l.length === 1 && ['TemplateLiteral', 'CallExpression'].includes(fimDaLista.type)) return tudo;
    return grupo(['(', recua([macia, ...junta([',', linha], d)]), macia, ')']);
  }

  /** a.b(c).d(e): três chamadas ou mais viram uma por linha quando não cabem */
  function cadeia(e) {
    const elos = [];
    let x = e;
    while (x.type === 'CallExpression' || x.type === 'MemberExpression') {
      if (x.type === 'CallExpression') {
        const fimAlvo = x.callee.end;
        elos.unshift({ chama: true, d: [x.optional ? '?.' : '', argumentos(x.arguments, fimAlvo, x.end)] });
        x = x.callee;
      } else {
        const nome = x.computed
          ? [x.optional ? '?.' : '', '[', expressao(x.property), ']']
          : [x.optional ? '?.' : '.', x.property.type === 'PrivateIdentifier' ? '#' : '', x.property.name];
        elos.unshift({ ponto: !x.computed, d: nome });
        x = x.object;
      }
    }
    const base = expressao(x);
    const reta = [base, ...elos.map(l => l.d)];
    const passos = []; // cada passo: .nome seguido do que vem colado nele
    for (const l of elos) {
      if (l.ponto || !passos.length) {
        passos.push({ d: [l.d], chama: !!l.chama, ponto: !!l.ponto });
      } else {
        passos[passos.length - 1].d.push(l.d);
        passos[passos.length - 1].chama = passos[passos.length - 1].chama || !!l.chama;
      }
    }
    const chamadas = passos.filter(p => p.chama && p.ponto).length;
    if (chamadas < 3) return reta;
    let k = 0;
    while (k < passos.length && (!passos[k].ponto || !passos[k].chama)) k++;
    if (k === 0 && larguraReta(base) <= 4) k = 1;
    const topo = [base, ...passos.slice(0, k).map(p => p.d)];
    const aberta = [topo, recua(passos.slice(k).map(p => [dura, p.d]))];
    if (passos.slice(0, -1).some(p => temDura(p.d))) return aberta;
    return temDura(passos[passos.length - 1].d) ? tenta([reta, reta, aberta]) : tenta([reta, aberta]);
  }

  function modelo(e) {
    const saida = ['`'];
    e.quasis.forEach((q, i) => {
      saida.push(q.value.raw);
      if (i < e.expressions.length) saida.push('${', reto(expressao(e.expressions[i])), '}');
    });
    saida.push('`');
    return saida;
  }

  function expressao(e) {
    switch (e.type) {
      case 'Identifier':
        return e.name;
      case 'PrivateIdentifier':
        return '#' + e.name;
      case 'Literal':
        return bruto(e);
      case 'TemplateLiteral':
        return modelo(e);
      case 'TaggedTemplateExpression':
        return [expressao(e.tag), modelo(e.quasi)];
      case 'ThisExpression':
        return 'this';
      case 'Super':
        return 'super';
      case 'MetaProperty':
        return bruto(e);
      case 'ParenthesizedExpression':
        if (COLADOS.includes(e.expression.type)) return ['(', expressao(e.expression), ')'];
        return grupo(['(', recua([macia, expressao(e.expression)]), macia, ')']);
      case 'SequenceExpression':
        return grupo(junta([',', linha], e.expressions.map(expressao)));
      case 'ArrayExpression':
        return vetor(e);
      case 'ObjectExpression':
        return objeto(e);
      case 'ArrowFunctionExpression':
        return seta(e);
      case 'FunctionExpression':
        return funcao(e, false);
      case 'ClassExpression':
        return classe(e);
      case 'CallExpression':
      case 'MemberExpression':
        return cadeia(e);
      case 'ChainExpression':
        return expressao(e.expression);
      case 'NewExpression':
        return ['new ', expressao(e.callee), argumentos(e.arguments, e.callee.end, e.end)];
      case 'ImportExpression':
        return ['import(', expressao(e.source), ')'];
      case 'SpreadElement':
        return ['...', expressao(e.argument)];
      case 'AwaitExpression':
        return ['await ', expressao(e.argument)];
      case 'YieldExpression':
        return [e.delegate ? 'yield*' : 'yield', e.argument ? [' ', expressao(e.argument)] : ''];
      case 'UnaryExpression':
        {
          const a = expressao(e.argument);
          const sinal = /^[+-]$/.test(e.operator) && bruto(e.argument).startsWith(e.operator);
          return [e.operator, /^[a-z]/.test(e.operator) || sinal ? ' ' : '', a];
        }
      case 'UpdateExpression':
        return e.prefix ? [e.operator, expressao(e.argument)] : [expressao(e.argument), e.operator];
      case 'BinaryExpression':
      case 'LogicalExpression':
        return conta(e);
      case 'ConditionalExpression':
        return escolha(e);
      case 'AssignmentExpression':
        return atribui(padrao(e.left), e.operator, e.right);
      case 'ObjectPattern':
      case 'ArrayPattern':
      case 'AssignmentPattern':
      case 'RestElement':
        return padrao(e);
    }
    throw Error('expressão que eu não conheço: ' + e.type);
  }

  const cerquilha = fonte.startsWith('#!') ? fonte.slice(0, fonte.indexOf('\n')) : '';
  if (cerquilha) notas.forEach(n => (n.usado = n.usado || n.ini === 0));
  const texto = imprime(corpo(arvore.body, 0, fonte.length));
  return { texto: cerquilha ? cerquilha + '\n' + texto : texto, arvore, notas };
}

/* ---------- a prova ----------
   As duas árvores, sem posições. "const a = 1, b = 2" e duas linhas de const são a mesma coisa, assim como "if (a) b;" e
   "if (a) { b; }". Qualquer outra diferença reprova. */
const CORPOS = ['consequent', 'alternate', 'body'];
const COM_CORPO = [
  'IfStatement',
  'ForStatement',
  'ForOfStatement',
  'ForInStatement',
  'WhileStatement',
  'DoWhileStatement'
];

function abreLista(l) {
  return l.flatMap(s => {
    if (s.type === 'EmptyStatement') return [];
    if (s.type === 'VariableDeclaration') return s.declarations.map(d => ({ ...s, declarations: [d] }));
    if (s.type === 'ExpressionStatement' && s.expression.type === 'SequenceExpression') {
      return s.expression.expressions.map(e => ({ type: 'ExpressionStatement', expression: e }));
    }
    return [s];
  });
}

function limpa(n) {
  if (Array.isArray(n)) return n.map(limpa);
  if (!n || typeof n !== 'object') return typeof n === 'bigint' ? String(n) : n;
  if (n instanceof RegExp) return String(n);
  const o = {};
  for (const k of Object.keys(n)) {
    if (['start', 'end', 'loc', 'range', 'directive'].includes(k)) continue;
    const v = n[k];
    if (COM_CORPO.includes(n.type) && CORPOS.includes(k) && v) {
      o[k] = limpa(abreLista(v.type === 'BlockStatement' ? v.body : [v]));
    } else if (k === 'body' && Array.isArray(v) && n.type !== 'ClassBody') {
      o[k] = limpa(abreLista(v));
    } else {
      o[k] = limpa(v);
    }
  }
  return o;
}

const palavras = notas => notas.map(n => n.texto.replace(/\/\//g, ' ').split(/\s+/).join('')).join('');
const letras = notas => [...palavras(notas)].sort().join('');

function arruma(fonte) {
  const { texto, arvore, notas } = escreve(fonte);
  const faltou = notas.filter(n => !n.usado);
  if (faltou.length) throw Error('comentário sem lugar: ' + faltou[0].texto.slice(0, 60));
  const novas = [];
  const nova = acorn.parse(
    texto,
    {
      ecmaVersion: 'latest',
      preserveParens: true,
      allowReturnOutsideFunction: true,
      allowAwaitOutsideFunction: true,
      allowHashBang: true,
      onComment: (bloco, t, ini, fim) => novas.push({ texto: t, ini, fim })
    }
  );
  if (JSON.stringify(limpa(arvore)) !== JSON.stringify(limpa(nova))) throw Error('o programa mudou');
  if (letras(notas) !== letras(novas)) throw Error('os comentários mudaram');
  return texto;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const confere = args[0] === '--confere';
  let ruins = 0;
  for (const f of confere ? args.slice(1) : args) {
    const fonte = fs.readFileSync(f, 'utf8');
    try {
      let texto = arruma(fonte);
      texto = arruma(texto);
      if (texto === fonte) continue;
      if (confere) {
        console.log('fora do formato:', f);
        ruins++;
      } else {
        fs.writeFileSync(f, texto);
        console.log(`${f}: ${fonte.split('\n').length} para ${texto.split('\n').length} linhas`);
      }
    } catch (e) {
      console.log(`${f}: ${e.message}`);
      ruins++;
    }
  }
  process.exit(ruins ? 1 : 0);
}

/** dois textos são o mesmo programa? */
function iguais(a, b) {
  return JSON.stringify(limpa(abreLista(escreve(a).arvore.body))) ===
    JSON.stringify(limpa(abreLista(escreve(b).arvore.body)));
}

module.exports = { arruma, iguais };
