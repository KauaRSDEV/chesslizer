/* ---------- Stockfish completo: roda aqui, e o celular recebe a conta pronta ---------- */
const MOT = { m: Math.random().toString(36).slice(2, 10), tem: false, usa: mem.get('motor', true) };

const anuncia = () => {
  if (on && MOT.tem) manda({ t: 'faz', c: 'motor', m: MOT.m, on: MOT.usa });
};

if (window.Mesa && Mesa.motor) {
  Mesa.motor.ouve(d => manda({ t: 'faz', c: 'sf', m: MOT.m, id: d.id, x: d.x }));
  Mesa.motor.info().then(i => {
    MOT.tem = i.ok;
    $('motCard').hidden = !i.ok;
    $('motN').textContent = `${i.nome} completo`;
    $('motU').checked = MOT.usa;
    $('motF').textContent = `Usa ${i.fios === 1 ? 'um núcleo' : i.fios + ' núcleos'} do processador e deixa o resto livre. O celular não precisa fazer a conta.`;
    anuncia();
  });
  $('motU').onchange = e => {
    MOT.usa = e.target.checked;
    mem.set('motor', MOT.usa);
    anuncia();
    if (!MOT.usa) Mesa.motor.fecha();
  };
}
