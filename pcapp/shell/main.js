// Janela do Chesslizer no computador: a janela, a busca do celular na rede, o Stockfish completo e os
// arquivos do núcleo. A conversa com o celular acontece na página.
const { app, BrowserWindow, Menu, shell, ipcMain, protocol } = require('electron');
const path = require('path');
const fs = require('fs');
const dgram = require('dgram');
const os = require('os');
const { spawn } = require('child_process');
const PORTA = 47801;
let win = null;
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
}

// o celular se anuncia a cada poucos segundos; o notebook também pergunta, porque alguns roteadores só deixam
// passar um dos dois
function busca() {
  const fala = c => {
    if (win && !win.isDestroyed()) win.webContents.send('achado', c);
  };

  const abre = porta => {
    const s = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    let vivo = true;
    s.on('message', (b, r) => {
      if (b.length > 600) return;
      try {
        const m = JSON.parse(b.toString('utf8'));
        if (m.app === 'chesslizer') {
          fala(
            { ip: r.address, nome: String(m.nome || 'Celular').slice(0, 60), porta: Number(m.porta) || 47800 }
          );
        }
      } catch {
        /* outro programa falando na mesma porta */
      }
    });
    s.on('error', () => {
      vivo = false;
      try { s.close(); } catch {}
      if (porta) abre(0);
    });
    s.bind(porta, () => {
      try { s.setBroadcast(true); } catch {}
      const p = Buffer.from('chesslizer?');

      const pede = () => {
        if (!vivo) return;
        for (const a of Object.values(os.networkInterfaces()).flat()) {
          if (a.family !== 'IPv4' || a.internal) continue;
          const ip = a.address.split('.').map(Number);
          const mk = a.netmask.split('.').map(Number);
          s.send(p, PORTA, ip.map((x, i) => (x & mk[i]) | (~mk[i] & 255)).join('.'), () => {});
        }
      };

      pede();
      const t = setInterval(() => vivo ? pede() : clearInterval(t), 3000);
    });
  };

  abre(PORTA);
}

/* Stockfish 19 completo. A página pede em texto UCI, e só passa daqui o que está nesta lista: os pedidos vêm pela rede. */
const PASTA = path.join(process.resourcesPath || __dirname, 'motor');
const BIN = path.join(PASTA, 'stockfish');
const motores = new Map();
const CPUS = os.cpus().length;
const FIOS = Math.max(1, Math.min(8, CPUS > 2 ? Math.floor(CPUS / 2) : 1));
const HASH = os.totalmem() > 7e9 ? 256 : 96;
const VALE = [
  /^(uci|isready|stop|ucinewgame)$/,
  /^setoption name MultiPV value ([1-9]|[1-4]\d)$/,
  /^position fen [1-8pnbrqkPNBRQK/]{15,90} [wb] (-|[KQkq]{1,4}) (-|[a-h][36]) \d{1,3} \d{1,4}$/,
  /^go (movetime \d{1,5}|depth \d{1,2})$/
];

const temMotor = () => {
  try {
    fs.accessSync(BIN, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
};

const fecha = id => {
  const m = motores.get(id);
  if (m) {
    motores.delete(id);
    clearInterval(m.t);
    try { m.p.kill(); } catch {}
  }
};

function motor(id) {
  // a janela continua leve enquanto ele pensa
  if (motores.has(id)) return motores.get(id);
  if (motores.size > 3) return null;
  const p = spawn(BIN, [], { cwd: PASTA, stdio: ['pipe', 'pipe', 'ignore'] });
  const m = { p, resto: '', sai: [], pv: new Map() };
  motores.set(id, m);
  try { os.setPriority(p.pid, 8); } catch {}

  const manda = () => {
    const x = [...m.sai, ...m.pv.values()];
    m.sai = [];
    m.pv.clear();
    if (x.length && win && !win.isDestroyed()) win.webContents.send('motor', { id, x });
  };

  m.t = setInterval(manda, 200);
  p.stdout.on('data', b => {
    m.resto += b;
    let k;
    while ((k = m.resto.indexOf('\n')) >= 0) {
      const l = m.resto.slice(0, k).trim();
      m.resto = m.resto.slice(k + 1);
      if (l.startsWith('info ')) {
        if (l.includes(' pv ') && !/bound/.test(l)) {
          m.pv.set((/multipv (\d+)/.exec(l) || [0, 1])[1], l.slice(0, 600));
        }
      } else if (l === 'readyok' || l.startsWith('bestmove')) {
        const pv = [...m.pv.values()];
        m.pv.clear();
        m.sai.push(...pv, l);
        manda();
      }
    }
  });
  p.on('error', () => fecha(id));
  p.stdin.on('error', () => {});
  p.on('exit', () => {
    if (motores.get(id) === m) fecha(id);
  });
  p.stdin.write(`setoption name Threads value ${motores.size > 1 ? 1 : FIOS}\nsetoption name Hash value ${motores.size > 1 ? 32 : HASH}\n`);
  return m;
}

ipcMain.handle('motor-info', () => ({ ok: temMotor(), nome: 'Stockfish 19', fios: FIOS }));
ipcMain.on('motor', (e, id, x) => {
  if (!Number.isInteger(id)) return;
  if (x === null) return fecha(id);
  x = String(x).trim();
  if (!VALE.some(r => r.test(x)) || !temMotor()) return;
  const m = motor(id);
  if (m) m.p.stdin.write(x + '\n');
});
ipcMain.on('motor-fecha', () => {
  for (const id of [...motores.keys()]) fecha(id);
});
app.on('will-quit', () => {
  for (const id of [...motores.keys()]) fecha(id);
});

/* O núcleo é o app do celular rodando num quadro escondido da página. Ele tem um endereço só dele, nucleo://app/, porque o progresso
   precisa de uma origem fixa para ficar guardado, e páginas abertas por file:// não têm uma. */
const NUCLEO = path.join(__dirname, 'nucleo');
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream'
};
protocol.registerSchemesAsPrivileged(
  [{ scheme: 'nucleo', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]
);

async function entrega(pedido) {
  const nome = path.basename(new URL(pedido.url).pathname) || 'index.html';
  const tipo = TIPOS[path.extname(nome)];
  if (!tipo) return new Response('', { status: 404 });
  try {
    return new Response(
      await fs.promises.readFile(path.join(NUCLEO, nome)),
      { headers: { 'Content-Type': tipo, 'Cache-Control': 'no-cache' } }
    );
  } catch {
    return new Response('', { status: 404 });
  }
}

function abre() {
  win = new BrowserWindow(
    {
      width: 1280,
      height: 800,
      minWidth: 720,
      minHeight: 560,
      backgroundColor: '#161513',
      title: 'Chesslizer',
      icon: path.join(__dirname, 'icone.png'),
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        spellcheck: false,
        autoplayPolicy: 'no-user-gesture-required'
      }
    }
  );
  win.once('ready-to-show', () => {
    win.maximize();
    win.show();
  });
  // o que ainda não foi para a nuvem vai antes de fechar, com a janela já fora da vista
  let solta = false;
  win.on('close', e => {
    if (solta) return;
    e.preventDefault();
    solta = true;
    const w = win;
    const nuc = w.webContents.mainFrame.frames.find(f => f.url.startsWith('nucleo:'));
    w.hide();
    Promise
      .race(
        [
          nuc ? nuc.executeJavaScript('window.Nuvem && Nuvem.falta() ? Nuvem.troca().then(() => 0) : 0') : 0,
          new Promise(f => setTimeout(f, 8000))
        ]
      )
      .catch(() => {})
      .then(() => w.isDestroyed() || w.destroy());
  });
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.session.setPermissionRequestHandler(
    (w, p, ok) => ok(p === 'clipboard-sanitized-write' || p === 'fullscreen')
  );
  // PGN e cópia do progresso vão direto para Downloads, sem perguntar e sem apagar o que já está lá
  win.webContents.session.on('will-download', (e, item) => {
    const d = app.getPath('downloads');
    const n = path.basename(item.getFilename()).replace(/[/\\\0]/g, '') || 'chesslizer';
    const x = path.extname(n);
    const b = n.slice(0, n.length - x.length);
    try { fs.mkdirSync(d, { recursive: true }); } catch {}
    let i = 1;
    let f = path.join(d, n);
    while (fs.existsSync(f)) f = path.join(d, `${b} (${++i})${x}`);
    item.setSavePath(f);
    item.once('done', (_, st) => {
      if (win && !win.isDestroyed()) {
        win.webContents.send(
          'baixou',
          { ok: st === 'completed', nome: path.basename(f), pasta: path.basename(d) }
        );
      }
    });
  });
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type === 'keyDown' && k.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });
  win.loadFile(path.join(__dirname, 'pc', 'index.html'));
}

// da internet, só o progresso na nuvem, quando a pessoa liga (src/nuvem.js). Nada de tráfego do próprio
// navegador
for (const k of ['disable-component-update', 'disable-background-networking', 'no-proxy-server']) {
  app.commandLine.appendSwitch(k);
}
Menu.setApplicationMenu(null);
app.whenReady().then(() => {
  protocol.handle('nucleo', entrega);
  abre();
  busca();
  app.on('activate', () => {
    if (!win) abre();
  });
});
app.on('window-all-closed', () => app.quit());
