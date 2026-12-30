(function () {
  S.dash = S.dash || {order: [], hidden: []};
  let editing = false;
  const NAMES = {ritmo: 'Seu ritmo', agora: 'O que fazer agora', missao: 'Missão de hoje', foco: 'Modo foco', semana: 'Sua semana', desafios: 'Desafios', mensagem: 'Mensagem do dia', bau: 'Baú surpresa', humor: 'Humor'};
  const MARKS = [['missao', 'Missão de hoje'], ['mensagem', 'Mensagem do dia'], ['semana', 'Sua semana'], ['bau', 'baú'], ['bau', 'Baú'], ['humor', 'Como você está'], ['foco', 'Modo foco']];
  const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return dk(d); };

  // Ritmo de 0 a 100: os últimos 14 dias, com peso maior para os mais recentes
  function rhythm() {
    let got = 0, total = 0;
    const start = S.started || dk();
    for (let i = 0; i < 14; i++) {
      const k = ago(i);
      if (k < start) break;
      if (i === 0 && !S.log[k]) continue;
      const w = 14 - i;
      total += w;
      got += w * Math.min(1, (S.log[k] ? .8 : 0) + ((S.focusDays || {})[k] ? .2 : 0));
    }
    return total ? Math.round(got / total * 100) : null;
  }

  // Cada sugestão ganha uma nota; aparecem as três maiores
  function suggestions() {
    const t = dk(), hour = new Date().getHours(), st = stats(), out = [];
    const add = (score, text, label, act, v) => out.push({score, text, label, act, v});
    if (!S.log[t]) add(70 + (st.cur ? 15 : 0) + (hour >= 18 ? 10 : 0), st.cur ? 'Sua sequência de ' + st.cur + ' dia(s) depende da missão de hoje.' : 'Comece sua sequência com a missão de hoje.', 'Ver missão', 'jump', 'missao');
    else if (!(S.chest || {})[t]) add(60, 'Você tem um baú esperando.', 'Abrir baú', 'chest', '');
    (S.reminders || []).filter(r => r.d === t).forEach(r => add(80, 'Lembrete de hoje às ' + r.h + ': ' + r.t, 'Ver agenda', 'go', 'agenda'));
    S.goals.forEach(g => {
      const w = (S.wallets || {})[g.id];
      if (g.done || !w || w.off || !w.target) return;
      const left = w.target - w.moves.reduce((a, m) => a + m.v, 0);
      const last = w.moves.length ? w.moves[w.moves.length - 1].id : +g.id;
      const days = Math.floor((Date.now() - last) / 864e5);
      if (left > 0 && days >= (w.per === 'week' ? 7 : 30)) add(65, 'Faz ' + days + ' dias sem registrar economia em "' + g.title + '".', 'Abrir carteira', 'go', 'goals');
    });
    const step = (S.steps || []).find(s => !s.done);
    if (step) add(55, 'Próximo passo: ' + step.t, 'Ver passos', 'go', 'goals');
    else add(40, 'Quebre sua meta em um passo pequeno.', 'Criar passo', 'go', 'goals');
    if (!(S.focusDays || {})[t]) add(50 + (hour >= 8 && hour < 18 ? 8 : 0), 'Faça uma sessão de foco hoje.', 'Focar', 'jump', 'foco');
    if (hour >= 18 && !S.wins.some(w => w.d === new Date().toLocaleDateString('pt-BR'))) add(45, 'Registre uma vitória do seu dia.', 'Abrir diário', 'go', 'diary');
    return out.sort((a, b) => b.score - a.score).slice(0, 3);
  }

  const home = views.home;
  views.home = function () {
    const box = document.createElement('div');
    box.innerHTML = home();
    const blocks = {}, top = [];
    let challenges = false;
    [...box.children].forEach(el => {
      if (el.tagName === 'H2' && el.textContent === 'Desafios') challenges = true;
      const mark = MARKS.find(m => el.textContent.includes(m[1]));
      const key = challenges ? 'desafios' : el.classList.contains('dash') || !el.classList.contains('card') ? null : mark ? mark[0] : null;
      if (key) blocks[key] = (blocks[key] || '') + el.outerHTML;
      else top.push(el.outerHTML);
    });
    const r = rhythm();
    blocks.ritmo = '<div class="card"><p class="small" style="margin:0">Seu ritmo (14 dias)</p><div class="big" style="color:var(--pri)">' + (r === null ? '—' : r) + '</div><p style="margin:0">' + (r === null ? 'Cumpra a primeira missão para calcular.' : r >= 75 ? 'Excelente constância!' : r >= 45 ? 'Bom ritmo. Um dia a mais faz diferença.' : 'Recomece leve: só a missão de hoje.') + '</p></div>';
    blocks.agora = '<div class="card"><b>O que fazer agora</b>' + suggestions().map(s => '<div class="row" style="margin-top:14px"><span class="grow">' + esc(s.text) + '</span><button class="btn ghost" style="width:auto;margin:0;padding:10px 12px;font-size:13px" data-act="' + s.act + '" data-v="' + s.v + '">' + s.label + '</button></div>').join('') + '</div>';

    const all = Object.keys(NAMES);
    const order = S.dash.order.filter(k => all.includes(k)).concat(all.filter(k => !S.dash.order.includes(k)));
    if (editing) {
      return '<h1>Organizar início</h1>' + order.map((k, i) => '<div class="card"><div class="row"><b class="grow">' + NAMES[k] + '</b><button class="link" data-act="dashUp" data-v="' + i + '">▲</button><button class="link" data-act="dashDown" data-v="' + i + '">▼</button><button class="link" data-act="dashShow" data-v="' + k + '">' + (S.dash.hidden.includes(k) ? 'Mostrar' : 'Ocultar') + '</button></div></div>').join('') + '<button class="btn" data-act="dashEdit">Pronto</button>';
    }
    return top.join('') + order.filter(k => !S.dash.hidden.includes(k) && blocks[k]).map(k => '<div data-k="' + k + '">' + blocks[k] + '</div>').join('') + '<button class="btn ghost" data-act="dashEdit">Organizar início</button>';
  };

  const redraw = () => { save(); render(); };
  const move = (i, step) => {
    const all = Object.keys(NAMES);
    const order = S.dash.order.filter(k => all.includes(k)).concat(all.filter(k => !S.dash.order.includes(k)));
    const j = i + step;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    S.dash.order = order;
    const y = scrollY; redraw(); scrollTo(0, y);
  };
  acts.dashEdit = () => { editing = !editing; redraw(); };
  acts.dashUp = el => move(+el.dataset.v, -1);
  acts.dashDown = el => move(+el.dataset.v, 1);
  acts.dashShow = el => {
    const k = el.dataset.v, h = S.dash.hidden;
    S.dash.hidden = h.includes(k) ? h.filter(x => x !== k) : h.concat(k);
    const y = scrollY; redraw(); scrollTo(0, y);
  };
  acts.jump = el => {
    const target = document.querySelector('[data-k="' + el.dataset.v + '"]');
    if (target) target.scrollIntoView({behavior: 'smooth', block: 'center'});
    else toast('Esse cartão está oculto. Toque em Organizar início.');
  };
  const go = acts.go;
  acts.go = el => {
    if (el.dataset.v === 'foco' && !document.querySelector('#focoCard')) return toast('O Modo foco está oculto.');
    go(el);
  };
  render();
})();
