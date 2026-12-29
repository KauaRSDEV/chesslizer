# celular com uma versão antiga, que não sabe trocar o progresso; depois o botão Desconectar
from pc import *
ruim = 0


def ok(t, v, x=''):
    global ruim
    ruim += not v
    print('ok   ' if v else 'FALHA', t, x, flush=True)


with sync_playwright() as p:
    m = Pc(p, celular=True)
    n, J = m.n, m.n.evaluate
    m.gira(.6)
    m.g.evaluate("(() => { const f = window.__elo; window.__elo = (t, d) => { if (!String(d).includes('\"sinc\"')) f(t, d); }; })()")
    m.g.evaluate("VERSAO.n = '5.6.0'")
    ok('computador aberto', m.abre())
    ok('conectou', m.liga())
    ok('pede para atualizar o celular', m.ate(lambda: n.is_visible('#toque') and 'atualize' in n.inner_text('#toque'), 12), n.inner_text('#toque'))
    n.click('#onde [data-o=cel]')
    ok('mesmo assim dá para usar o celular', m.ate(lambda: J('__mesa.on') and n.is_visible('#abreCam'), 6))
    n.click('#lig')
    ok('ajustes do celular', m.ate(lambda: J("!!__mesa.telaCfg.acha('#sMute')"), 6), n.inner_text('#cE'))
    ok('avisa que as versões são diferentes', n.is_visible('#cV') and '5.6.0' in n.inner_text('#cV') and json.load(open(os.path.join(RAIZ, '..', 'package.json')))['version'] in n.inner_text('#cV'), n.inner_text('#cV'))
    n.screenshot(path='pc3_cfg.png')
    n.click('#cD')
    ok('desconectou e voltou ao computador', m.ate(lambda: J("__mesa.fonte") == 'aqui' and not J('__mesa.celOn') and not n.is_visible('#onde'), 6), n.inner_text('#cE'))
    ok('ajustes agora são os do computador', m.ate(lambda: J("!!__mesa.telaCfg.acha('#sMute')") and n.inner_text('#cfgH') == 'Neste computador', 6))
    n.screenshot(path='pc3_aqui.png')
    ok('sem erros na página', not m.erros, m.erros[:4])
    print('falhas:', ruim)
    sys.exit(1 if ruim else 0)
