(function () {
  S.focusDays = S.focusDays || {};
  const tick = tickF;
  tickF = function () {
    const n = S.focus;
    tick();
    if (S.focus > n) { S.focusDays[dk()] = (S.focusDays[dk()] || 0) + 1; save(); if (tab === 'home') render(); }
  };

  const week = () => {
    const d = new Date();
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return Array.from({length: 7}, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return dk(x); });
  };
  const winsToday = () => S.wins.filter(w => w.d === new Date().toLocaleDateString('pt-BR')).length;

  function list() {
    const w = week(), t = dk();
    const daily = [
      ['Cumpra a missão de hoje', S.log[t] ? 1 : 0, 1],
      ['Faça 1 sessão de foco', S.focusDays[t] || 0, 1],
      ['Registre 1 vitória no diário', winsToday(), 1]
    ][dayNum() % 3];
    return [
      {id: 'cd' + t, tag: 'Desafio de hoje', t: daily[0], n: daily[1], max: daily[2], xp: 15},
      {id: 'cw' + w[0], tag: 'Desafio da semana', t: 'Cumpra 5 missões', n: w.filter(k => S.log[k]).length, max: 5, xp: 50},
      {id: 'cf' + w[0], tag: 'Desafio da semana', t: 'Faça 3 sessões de foco', n: w.reduce((a, k) => a + (S.focusDays[k] || 0), 0), max: 3, xp: 30}
    ];
  }

  const wallets = () => Object.values(S.wallets || {}).filter(w => !w.off);
  const ratio = w => w.target ? w.moves.reduce((a, m) => a + m.v, 0) / w.target : 0;
  BADGES.push(
    {id: 's60', e: '🌟', n: '60 dias seguidos', ok: s => s.best >= 60},
    {id: 'f25', e: '🧠', n: '25 focos', ok: () => S.focus >= 25},
    {id: 'fm', e: '⌛', n: '300 min de foco', ok: () => (S.focusMin || 0) >= 300},
    {id: 'g3', e: '🥇', n: '3 metas concluídas', ok: s => s.goalsDone >= 3},
    {id: 'm1', e: '🪙', n: 'Primeira economia', ok: () => wallets().some(w => w.moves.some(m => m.v > 0))},
    {id: 'm50', e: '💰', n: 'Metade do objetivo', ok: () => wallets().some(w => ratio(w) >= .5)},
    {id: 'm100', e: '🏦', n: 'Objetivo juntado', ok: () => wallets().some(w => ratio(w) >= 1)}
  );

  const home = views.home;
  views.home = function () {
    return home() + '<h2>Desafios</h2>' + list().map(c => {
      const got = S.xpLog[c.id], ready = c.n >= c.max;
      return '<div class="card' + (got ? ' green' : '') + '"><p class="small" style="margin:0">' + c.tag + ' · ' + c.xp + ' XP</p><b>' + c.t + '</b>' +
        '<div class="bar" style="margin-top:10px"><b style="width:' + Math.min(100, c.n / c.max * 100) + '%"></b></div>' +
        (got ? '<p class="small" style="margin:8px 0 0">Recompensa recebida ✅</p>' : ready ? '<button class="btn" data-act="claim" data-v="' + c.id + '">Receber ' + c.xp + ' XP 🎁</button>' : '<p class="small" style="margin:8px 0 0">' + c.n + ' de ' + c.max + '</p>') + '</div>';
    }).join('');
  };
  acts.claim = function (el) {
    const c = list().find(x => x.id === el.dataset.v);
    if (!c || c.n < c.max || S.xpLog[c.id]) return;
    S.xpLog[c.id] = 1;
    addXP(c.xp); confetti(); checkBadges();
    const y = scrollY; render(); scrollTo(0, y);
    toast('+' + c.xp + ' XP 🎉');
  };
  render();
  checkBadges();
})();
