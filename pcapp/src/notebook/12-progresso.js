/* ---------- progresso ---------- */
const mil = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const linhaT = (pic, nome, a, b, extra) => `<div><i class="casa p-${pic}"></i><span>${esc(nome)}${extra ? `<small>${esc(extra)}</small>` : ''}</span><span class="fio"><i style="width:${b ? Math.round(100 * a / b) : 0}%"></i></span><output>${a} de ${b}</output></div>`;

function pProgresso() {
  const s = on && E.progresso ? { d: E.progresso, em: 0 } : mem.get('progresso', null);
  const d = s && s.d;
  $('pVazio').hidden = !!d;
  $('pCorpo').hidden = !d;
  if (!d) return;
  const q = d.puzzles;
  $('pN').innerHTML = [
    [mil(d.xp), 'pontos'],
    [d.dias, d.dias === 1 ? 'dia seguido' : 'dias seguidos'],
    [d.licoes, `de ${d.total} lições`],
    [d.estrelas, d.estrelas === 1 ? 'estrela' : 'estrelas'],
    [q.r, 'rating de puzzles']
  ].map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join('');
  const h = q.hist;
  const W = 560;
  const H = 140;
  let gr = '';
  if (h.length > 2) {
    const a = Math.floor(Math.min(...h) / 50) * 50;
    const b = Math.max(a + 100, Math.ceil(Math.max(...h) / 50) * 50);
    const X = i => 4 + (W - 60) * i / (h.length - 1);
    const Y = v => H - 12 - (H - 24) * (v - a) / (b - a);
    gr =
      `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating nos últimos ${h.length} puzzles, de ${h[0]} a ${h[h.length - 1]}">` +
      [a, (a + b) / 2, b].map(
        v => `<path d="M4 ${Y(v)}H${W - 48}" class="g"/><text x="${W}" y="${Y(v) + 5}" text-anchor="end">${v}</text>`
      ).join('') +
      `<path class="l" d="M${h.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L')}"/><circle cx="${X(h.length - 1)}" cy="${Y(h[h.length - 1])}" r="5"/></svg>`;
  }
  $('pz').innerHTML =
    (
      q.n
        ? `<p>${mil(q.ok)} de ${mil(q.n)} resolvidos sem erro${q.seguidos > 1 ? `, ${q.seguidos} seguidos` : ''}.</p>`
        : '<p>Nenhum puzzle resolvido ainda.</p>'
    ) +
    (h.length > 2 ? gr + `<p class="fraco">Rating nos últimos ${h.length} puzzles.</p>` : '') +
    `<p>${q.hoje ? 'Treino de hoje feito' : q.tema ? 'Treino de hoje por fazer' : 'O treino do dia ainda não foi montado'}${q.tema ? `, tema ${q.tema.toLowerCase()}` : ''}.${q.suas ? ` ${q.suas === 1 ? 'Um puzzle saiu' : q.suas + ' puzzles saíram'} das suas partidas.` : ''}</p>`;
  $('pt').innerHTML = q.temas.length
    ? q.temas.sort((a, b) => b[2] - a[2]).map(([n, a, b, p]) => linhaT(p || 'wP', n, a, b)).join('')
    : '<p class="fraco">Resolva alguns puzzles para ver em que tema você vai melhor.</p>';
  $('pu').innerHTML =
    d.unidades.map(
      u =>
        linhaT(
          'w' + u.i,
          u.n,
          u.feitas,
          u.total,
          u.prova ? 'Prova feita' : u.estrelas ? `${u.estrelas} de ${u.total * 3} estrelas` : ''
        )
    ).join('') +
    `<p>${d.proxima ? `A próxima lição é ${esc(d.proxima.n)}, em ${esc(d.proxima.u)}.` : 'Trilha completa.'}${d.erros ? ` Há ${d.erros === 1 ? '1 passo' : d.erros + ' passos'} para rever.` : ''}</p>`;
  const set = new Set(d.jogou);
  const z = new Date();
  const dia = x => `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`;
  let t = '';
  const ini = new Date(z);
  ini.setDate(ini.getDate() - 83 - z.getDay());
  let c = 0;
  for (const x = new Date(ini); x <= z; x.setDate(x.getDate() + 1)) {
    const f = set.has(dia(x));
    if (f) c++;
    t += `<i class="${f ? 'sim' : ''}" title="${x.toLocaleDateString('pt-BR')}${f ? ', treinou' : ''}"></i>`;
  }
  $('pd').innerHTML = `<div class="dias">${t}</div><p class="fraco">${c === 0 ? 'Nenhum treino' : c === 1 ? '1 dia com treino' : c + ' dias com treino'} nas últimas doze semanas.</p>`;
  $('pq').textContent = s.em && !temNuc
    ? 'Última atualização: ' + quando(s.em) + '. Conecte o celular para trazer o que mudou.'
    : '';
}
