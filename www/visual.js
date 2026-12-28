(function () {
  const home = views.home;
  views.home = function () {
    const st = stats(), pct = progress(), box = document.createElement('div');
    box.innerHTML = home();
    box.querySelectorAll('.card').forEach(c => {
      const t = c.textContent;
      if (t.includes('dias seguidos') || t.includes('Progresso da meta') || t.includes('XP para o próximo')) c.remove();
      else if (t.includes('Modo foco')) c.id = 'focoCard';
    });
    const h = new Date().getHours(), hi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    [...box.children].slice(0, 2).forEach(e => { if (!e.classList.contains('card')) e.remove(); });
    const quick = [['foco', '⏱️', 'Foco'], ['goals', '🎯', 'Metas'], ['diary', '📖', 'Diário'], ['profile', '🏅', 'Prêmios']];
    return '<p class="small">' + hi + '</p>' +
      '<div class="dash"><div>' + esc(S.answers.goal) + '</div><div class="pct">' + pct + '%</div>' +
      '<div class="bar"><b style="width:' + pct + '%"></b></div>' +
      '<div class="stats"><div><b>🔥 ' + st.cur + '</b>dias seguidos</div><div><b>⭐ ' + lvl() + '</b>nível · ' + S.xp + ' XP</div><div><b>⏱️ ' + S.focus + '</b>focos</div></div>' +
      '<div class="quick">' + quick.map(q => '<button data-act="go" data-v="' + q[0] + '"><span>' + q[1] + '</span>' + q[2] + '</button>').join('') + '</div></div>' +
      box.innerHTML;
  };

  const order = ['home', 'goals', 'diary', 'profile'];
  function go(to) {
    const cls = order.indexOf(to) > order.indexOf(tab) ? 'slide-l' : 'slide-r';
    tab = to;
    render();
    app.classList.remove('slide-l', 'slide-r');
    void app.offsetWidth;
    app.classList.add(cls);
  }
  acts.go = function (el) {
    if (el.dataset.v === 'foco') document.querySelector('#focoCard').scrollIntoView({behavior: 'smooth', block: 'center'});
    else go(el.dataset.v);
  };

  let x = null, y = 0;
  app.addEventListener('touchstart', e => {
    x = null;
    if (tabsEl.hidden || e.target.closest('input,textarea,select,button,#focoCard')) return;
    x = e.touches[0].clientX; y = e.touches[0].clientY;
  }, {passive: true});
  app.addEventListener('touchend', e => {
    if (x === null) return;
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const i = order.indexOf(tab) + (dx < 0 ? 1 : -1);
    if (order[i]) go(order[i]);
  });
  render();
})();
