"""Organiza os scripts em Python: uma instrução por linha. Compara a árvore do programa antes de gravar.
     python3 arruma/python.py arquivo.py ...
"""
import ast
import io
import sys
import tokenize

COMPOSTAS = {'if', 'elif', 'else', 'for', 'while', 'with', 'try', 'except', 'finally', 'def', 'class', 'async'}
FORA = {tokenize.NL, tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT, tokenize.ENDMARKER}


def pedacos(tokens):
    """corta uma linha lógica nos ";" e depois do ":" de um if, for, def..."""
    partes, atual, fundo, lambdas = [], [], 0, 0
    composta = tokens[0].string in COMPOSTAS
    for t in tokens:
        x = t.string if t.type == tokenize.OP or t.type == tokenize.NAME else ''
        if x in ('(', '[', '{'):
            fundo += 1
        elif x in (')', ']', '}'):
            fundo -= 1
        if x == 'lambda' and fundo == 0:
            lambdas += 1
        if fundo == 0 and x == ';':
            partes.append(atual)
            atual = []
            continue
        atual.append(t)
        if fundo == 0 and x == ':':
            if lambdas:
                lambdas -= 1
            elif composta:
                partes.append(atual)
                atual = []
                composta = False
    if atual:
        partes.append(atual)
    return [p for p in partes if p]


def arruma(fonte):
    linhas = fonte.split('\n')

    def texto(p):
        (l1, c1), (l2, c2) = p[0].start, p[-1].end
        if l1 == l2:
            return linhas[l1 - 1][c1:c2]
        return '\n'.join([linhas[l1 - 1][c1:], *linhas[l1:l2 - 1], linhas[l2 - 1][:c2]])

    saida, logica, ultima = [], [], 0
    for t in tokenize.generate_tokens(io.StringIO(fonte).readline):
        if t.type not in FORA and t.type != tokenize.COMMENT:
            logica.append(t)
            continue
        if t.type == tokenize.COMMENT:
            if logica:
                logica.append(t)
            else:
                saida += [''] * min(2, t.start[0] - ultima - 1) + [t.line[:t.start[1]] + t.string]
                ultima = t.end[0]
            continue
        if t.type != tokenize.NEWLINE or not logica:
            continue
        notas = [x for x in logica if x.type == tokenize.COMMENT]
        fim = notas[-1] if notas and notas[-1] is logica[-1] else None
        if fim:
            logica = logica[:-1]
        margem = linhas[logica[0].start[0] - 1][:logica[0].start[1]]
        saida += [''] * min(2, max(0, logica[0].start[0] - ultima - 1))
        partes = pedacos(logica)
        if fim and len(partes) > 1:
            saida.append(margem + fim.string)
        dentro = logica[0].string in COMPOSTAS
        for i, p in enumerate(partes):
            saida.append(margem + ('    ' if dentro and i else '') + texto(p))
        if fim and len(partes) == 1:
            saida[-1] += '  ' + fim.string
        ultima = t.end[0]
        logica = []
    novo = '\n'.join(x.rstrip() if '\n' not in x else x for x in saida) + '\n'
    if ast.dump(ast.parse(novo)) != ast.dump(ast.parse(fonte)):
        raise ValueError('o programa mudou')
    return novo


if __name__ == '__main__':
    for f in sys.argv[1:]:
        antes = open(f, encoding='utf8').read()
        try:
            depois = arruma(antes)
        except (ValueError, SyntaxError, tokenize.TokenError) as e:
            print(f'{f}: não mexi ({e})')
            continue
        if depois != antes:
            open(f, 'w', encoding='utf8').write(depois)
            print(f'{f}: {antes.count(chr(10))} para {depois.count(chr(10))} linhas')
