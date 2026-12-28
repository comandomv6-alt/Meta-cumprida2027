(function () {
  S.reminders = S.reminders || [];
  let ref = new Date(), sel = dk();
  const br = k => new Date(k + 'T00:00:00').toLocaleDateString('pt-BR');

  const base = schedule;
  schedule = async function () {
    await base();
    const LN = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications;
    if (!LN) return;
    const list = S.reminders.map(r => ({id: r.id, title: 'Lembrete', body: r.t, schedule: {at: new Date(r.d + 'T' + r.h), allowWhileIdle: true}})).filter(n => n.schedule.at > new Date());
    try {
      if ((await LN.requestPermissions()).display === 'granted' && list.length) await LN.schedule({notifications: list});
    } catch (e) {}
  };

  const deadlines = () => {
    const out = [];
    if (S.answers.deadline) out.push({d: S.answers.deadline, t: 'Prazo: ' + S.answers.goal});
    S.goals.forEach(g => { const w = (S.wallets || {})[g.id]; if (w && !w.off && w.end) out.push({d: w.end, t: 'Prazo da carteira: ' + g.title}); });
    return out;
  };
  const count = (from, len) => {
    let n = 0;
    for (let i = from; i < from + len; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (S.log[dk(d)]) n++; }
    return n;
  };
  const diff = (a, b) => a > b ? '▲ ' + (a - b) + ' a mais' : a < b ? '▼ ' + (b - a) + ' a menos' : 'igual';

  views.agenda = function () {
    const y = ref.getFullYear(), m = ref.getMonth(), dl = deadlines();
    let grid = 'DSTQQSS'.split('').map(d => '<span class="small">' + d + '</span>').join('') + '<span></span>'.repeat(new Date(y, m, 1).getDay());
    for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
      const k = dk(new Date(y, m, d));
      const mark = dl.some(x => x.d === k) ? '🏁' : S.reminders.some(r => r.d === k) ? '🔔' : '';
      grid += '<button data-act="day" data-v="' + k + '" style="border:2px solid ' + (k === sel ? 'var(--pri)' : 'transparent') + ';border-radius:12px;padding:6px 0;height:44px;color:var(--text);background:' + (S.log[k] ? 'var(--pri-soft)' : 'transparent') + '">' + d + '<br><small>' + mark + '</small></button>';
    }
    const items = dl.filter(x => x.d === sel).map(x => '<p>🏁 ' + esc(x.t) + '</p>').join('') +
      S.reminders.filter(r => r.d === sel).map(r => '<div class="row"><span class="grow">🔔 ' + esc(r.h) + ' · ' + esc(r.t) + '</span><button class="link" data-act="delRem" data-v="' + r.id + '">Excluir</button></div>').join('');

    const week = count(0, 7), lastWeek = count(7, 7);
    const now = new Date().getDate(), prevLen = new Date(new Date().getFullYear(), new Date().getMonth(), 0).getDate();
    const month = count(0, now), lastMonth = count(now, prevLen);
    const byDay = [0, 0, 0, 0, 0, 0, 0];
    Object.keys(S.log).filter(k => S.log[k]).forEach(k => byDay[new Date(k + 'T00:00:00').getDay()]++);
    const best = Math.max(...byDay);
    const bars = [5, 4, 3, 2, 1, 0].map(w => { const n = count(w * 7, 7); return '<div style="flex:1;text-align:center"><div class="small">' + n + '</div><div style="height:' + (n * 12 + 4) + 'px;background:var(--pri);border-radius:8px"></div></div>'; }).join('');
    const money = Object.entries(S.wallets || {}).filter(([id, w]) => !w.off && S.goals.some(g => g.id == id)).reduce((a, [, w]) => a + w.moves.reduce((s, x) => s + x.v, 0), 0);

    return '<h1>Agenda</h1><div class="card"><div class="row"><button class="link" data-act="month" data-v="-1">◀</button><b class="grow center">' + ref.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'}) + '</b><button class="link" data-act="month" data-v="1">▶</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px">' + grid + '</div></div>' +
      '<div class="card"><b>' + br(sel) + (S.log[sel] ? ' · dia produtivo ✅' : '') + '</b>' + items +
      '<input id="rt" maxlength="80" placeholder="Novo lembrete" style="margin-top:12px"><input id="rh" type="time" value="09:00" style="margin-top:8px"><button class="btn" data-act="addRem">Criar lembrete</button></div>' +
      '<h2>Relatórios</h2><div class="card"><p>Últimos 7 dias: <b>' + week + '</b> (' + diff(week, lastWeek) + ' que os 7 anteriores)</p><p>Este mês: <b>' + month + '</b> (mês passado: ' + lastMonth + ')</p>' +
      '<p>Melhor dia: <b>' + (best ? ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][byDay.indexOf(best)] : 'ainda sem dados') + '</b></p>' +
      '<p>Metas concluídas: <b>' + stats().goalsDone + ' de ' + S.goals.length + '</b></p><p style="margin:0">Economias registradas: <b>' + (money / 100).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'}) + '</b></p></div>' +
      '<div class="card"><b>Dias produtivos, últimas 6 semanas</b><div style="display:flex;gap:8px;align-items:flex-end;margin-top:12px">' + bars + '</div></div>';
  };

  const stay = () => { const y = scrollY; render(); scrollTo(0, y); };
  acts.day = el => { sel = el.dataset.v; stay(); };
  acts.month = el => { ref = new Date(ref.getFullYear(), ref.getMonth() + +el.dataset.v, 1); stay(); };
  acts.addRem = () => {
    const t = document.querySelector('#rt').value.trim(), h = document.querySelector('#rh').value;
    if (!t || !h) return toast('Escreva o lembrete e a hora.');
    if (new Date(sel + 'T' + h) <= new Date()) return toast('Escolha um horário no futuro.');
    S.reminders.push({id: 1000 + Math.floor(Date.now() / 1000) % 100000000, t, h, d: sel});
    save(); schedule(); stay(); toast('Lembrete criado! 🔔');
  };
  acts.delRem = el => { S.reminders = S.reminders.filter(r => r.id != el.dataset.v); save(); schedule(); stay(); };

  const b = document.createElement('button');
  b.dataset.tab = 'agenda';
  b.innerHTML = '<span>📅</span>Agenda';
  tabsEl.appendChild(b);
  let x = null;
  app.addEventListener('touchstart', e => { x = e.target.closest('input,textarea,select,button,#focoCard') ? null : e.touches[0].clientX; }, {passive: true});
  app.addEventListener('touchend', e => {
    if (x === null || tabsEl.hidden) return;
    const dx = e.changedTouches[0].clientX - x;
    const to = tab === 'profile' && dx < -70 ? 'agenda' : tab === 'agenda' && dx > 70 ? 'profile' : null;
    if (to) setTimeout(() => { tab = to; render(); });
  });
  if (S.answers.goal) schedule();
  render();
})();
