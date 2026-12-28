(function () {
  S.wallets = S.wallets || {};
  const brl = c => (c / 100).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
  const cents = t => {
    t = String(t || '').replace(/[^\d,.]/g, '');
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return Math.round(Number(t) * 100) || 0;
  };
  const isMoney = g => {
    let t = g.title + (g.title === S.answers.goal ? ' ' + (S.answers.missing || '') : '');
    t = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return /r\$\s*\d|\d\s*(reais|mil reais)\b|\bdinheiro\b|\b(economizar|poupar|orcamento|salario)\b|\b(juntar|guardar)\b.*(\d|para comprar)|\breserva (de emergencia|financeira)\b|\bcomprar\b.*\b(carro|moto|casa|apartamento|computador|celular|notebook)\b/.test(t);
  };
  const saved = w => w.moves.reduce((a, m) => a + m.v, 0);
  const val = (id) => document.querySelector('#' + id).value;

  function card(g) {
    const w = S.wallets[g.id], title = '<b>' + esc(g.title) + '</b>';
    if (!w || w.off) {
      if (!w && isMoney(g)) return '<div class="card amber">' + title + '<p>Essa meta envolve dinheiro. Deseja ativar uma carteira para acompanhar suas economias?</p><button class="btn" data-act="wOn" data-id="' + g.id + '">Ativar carteira</button><button class="link" data-act="wOff" data-id="' + g.id + '">Agora não</button></div>';
      return '<div class="card">' + title + '<br><button class="link" data-act="wOn" data-id="' + g.id + '">Ativar carteira nesta meta</button></div>';
    }
    const has = saved(w), left = Math.max(0, w.target - has), pct = w.target ? Math.max(0, Math.min(100, Math.floor(has / w.target * 100))) : 0;
    const month = w.per === 'week' ? w.plan * 52 / 12 : w.plan;
    let fore = 'Informe o valor desejado e o plano para ver a previsão.';
    if (w.target && !left) fore = 'Objetivo alcançado! 🎉';
    else if (w.target && w.plan) {
      const n = Math.ceil(left / w.plan), end = new Date();
      if (w.per === 'week') end.setDate(end.getDate() + n * 7); else end.setMonth(end.getMonth() + n);
      fore = 'Previsão: ' + end.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'}) + ' (' + n + (w.per === 'week' ? ' semana(s))' : ' mês(es))');
      if (w.end) {
        const months = Math.max(1, (new Date(w.end + 'T00:00:00') - Date.now()) / 2629800000);
        fore += month * months >= left ? '. Dentro do prazo ✅' : '. Para cumprir o prazo, guarde ' + brl(Math.ceil(left / months)) + ' por mês.';
      }
    }
    const i = g.id;
    return '<div class="card">' + title + '<div class="big" style="color:var(--pri)">' + brl(has) + '</div><p class="small">de ' + brl(w.target) + ' · faltam ' + brl(left) + ' · ' + pct + '%</p><div class="bar"><b style="width:' + pct + '%"></b></div><p class="small" style="margin-top:10px">' + fore + '</p>' +
      '<p class="small">Valor desejado (R$)</p><input id="t' + i + '" inputmode="decimal" value="' + (w.target ? w.target / 100 : '') + '">' +
      '<p class="small">Quanto guardar (R$)</p><div class="row"><input id="p' + i + '" inputmode="decimal" value="' + (w.plan ? w.plan / 100 : '') + '"><select id="q' + i + '"><option value="month">por mês</option><option value="week"' + (w.per === 'week' ? ' selected' : '') + '>por semana</option></select></div>' +
      '<p class="small">Prazo final</p><input id="e' + i + '" type="date" value="' + esc(w.end || '') + '"><button class="btn ghost" data-act="wPlan" data-id="' + i + '">Salvar planejamento</button>' +
      '<input id="m' + i + '" inputmode="decimal" placeholder="Valor (R$)" style="margin-top:14px"><div class="row"><button class="btn" data-act="wMove" data-id="' + i + '" data-v="1">Guardei</button><button class="btn ghost" style="margin-top:12px" data-act="wMove" data-id="' + i + '" data-v="-1">Retirei</button></div>' +
      w.moves.slice().reverse().map(m => '<div class="row small"><span class="grow">' + esc(m.d) + ' · ' + brl(m.v) + '</span><button class="link" data-act="wEdit" data-id="' + i + '" data-v="' + m.id + '">Editar</button><button class="link" data-act="wDel" data-id="' + i + '" data-v="' + m.id + '">Excluir</button></div>').join('') +
      '<button class="link" data-act="wOff" data-id="' + i + '">Desativar carteira</button></div>';
  }

  const goals = views.goals;
  views.goals = function () {
    const active = S.goals.map(g => S.wallets[g.id]).filter(w => w && !w.off);
    const sum = active.length ? '<div class="card green"><p class="small" style="margin:0">Total das economias</p><div class="big">' + brl(active.reduce((a, w) => a + saved(w), 0)) + '</div></div>' : '';
    return goals() + '<h2>Carteiras</h2><p class="small">Só um organizador do que você informa. Não é conta bancária e não movimenta dinheiro.</p>' + sum + S.goals.map(card).join('');
  };
  const done = () => { save(); const y = scrollY; render(); scrollTo(0, y); };
  const get = el => S.wallets[el.dataset.id];
  acts.wOn = el => {
    const i = el.dataset.id, g = S.goals.find(x => x.id == i), m = g.title.match(/r\$\s*([\d.,]+)/i);
    S.wallets[i] = Object.assign({target: m ? cents(m[1]) : 0, plan: 0, per: 'month', end: '', moves: []}, S.wallets[i], {off: false});
    done();
  };
  acts.wOff = el => { const i = el.dataset.id; S.wallets[i] = Object.assign({target: 0, plan: 0, per: 'month', end: '', moves: []}, S.wallets[i], {off: true}); done(); };
  acts.wPlan = el => { const w = get(el), i = el.dataset.id; w.target = cents(val('t' + i)); w.plan = cents(val('p' + i)); w.per = val('q' + i); w.end = val('e' + i); done(); toast('Planejamento salvo!'); };
  acts.wMove = el => {
    const w = get(el), v = cents(val('m' + el.dataset.id)), sign = +el.dataset.v;
    if (!v) return toast('Digite um valor.');
    if (sign < 0 && v > saved(w)) return toast('A retirada é maior que o saldo.');
    w.moves.push({id: Date.now(), v: v * sign, d: new Date().toLocaleDateString('pt-BR')});
    done(); toast(sign > 0 ? 'Economia registrada! 💰' : 'Retirada registrada.');
  };
  acts.wEdit = el => {
    const w = get(el), m = w.moves.find(x => x.id == el.dataset.v), v = cents(prompt('Novo valor (R$)', String(Math.abs(m.v) / 100).replace('.', ',')));
    if (!v) return;
    const next = m.v < 0 ? -v : v;
    if (saved(w) - m.v + next < 0) return toast('O saldo ficaria negativo.');
    m.v = next; done();
  };
  acts.wDel = el => {
    const w = get(el), m = w.moves.find(x => x.id == el.dataset.v);
    if (saved(w) - m.v < 0) return toast('O saldo ficaria negativo.');
    if (confirm('Excluir esta movimentação?')) { w.moves = w.moves.filter(x => x !== m); done(); }
  };
  render();
})();
