(function () {
  const sound = sfx;
  sfx = function (t) { if (!S.mute) sound(t); };
  const tick = tickF;
  tickF = function () {
    const n = S.focus, m = ft && ft.min;
    tick();
    if (S.focus > n) { S.focusMin = (S.focusMin || 0) + m; save(); }
  };
  const css = document.createElement('style');
  css.textContent = '.calm *,.calm *::before{animation:none!important;transition:none!important}.calm .confetti,.calm .reward-burst{display:none}.face{width:92px;height:92px;border-radius:50%;background:var(--pri-soft) center/cover;display:flex;align-items:center;justify-content:center;font-size:44px;margin:0 auto 12px}';
  document.head.appendChild(css);
  const calm = () => document.documentElement.classList.toggle('calm', !!S.calm);
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const auto = () => { if (S.themeAuto) { S.theme = dark.matches ? 'dark' : 'light'; applyTheme(); } };
  dark.addEventListener('change', auto);
  tb.addEventListener('click', () => { S.themeAuto = false; save(); if (tab === 'profile') render(); });

  const awards = views.profile;
  views.profile = function () {
    const since = S.started ? new Date(S.started + 'T00:00:00').toLocaleDateString('pt-BR') : 'hoje';
    const theme = S.themeAuto ? 'auto' : S.theme;
    const opt = (act, v, label, on) => '<button class="btn' + (on ? '' : ' ghost') + '" style="margin:0;padding:12px 4px" data-act="' + act + '" data-v="' + v + '">' + label + '</button>';
    return '<div class="card">' +
      '<div class="face"' + (S.photo ? ' style="background-image:url(' + esc(S.photo) + ')"' : '') + '>' + (S.photo ? '' : '🙂') + '</div>' +
      '<label class="link">Trocar foto<input id="foto" type="file" accept="image/*" hidden></label>' +
      '<input id="nome" maxlength="30" placeholder="Seu nome" value="' + esc(S.name || '') + '" style="text-align:center">' +
      '<button class="btn ghost" data-act="saveName">Salvar nome</button>' +
      '<p class="small" style="margin:12px 0 0">No app desde ' + since + '<br>Metas concluídas: ' + stats().goalsDone + ' · Foco acumulado: ' + (S.focusMin || 0) + ' min</p></div>' +
      awards() +
      '<h2>Configurações</h2><div class="card"><b>Tema</b><div class="row" style="margin:10px 0 16px">' +
      opt('setTheme', 'light', 'Claro', theme === 'light') + opt('setTheme', 'dark', 'Escuro', theme === 'dark') + opt('setTheme', 'auto', 'Auto', theme === 'auto') +
      '</div><div class="row">' + opt('flip', 'mute', S.mute ? 'Sons: não' : 'Sons: sim', !S.mute) + opt('flip', 'calm', S.calm ? 'Animações: não' : 'Animações: sim', !S.calm) +
      '</div><p class="small" style="margin:14px 0 0">Meta Cumprida 2027 · versão 1.3</p></div>';
  };
  acts.saveName = function () { S.name = document.querySelector('#nome').value.trim(); save(); toast('Nome salvo!'); };
  acts.setTheme = function (el) {
    S.themeAuto = el.dataset.v === 'auto';
    if (!S.themeAuto) S.theme = el.dataset.v;
    auto(); applyTheme(); save(); render();
  };
  acts.flip = function (el) { const k = el.dataset.v; S[k] = !S[k]; save(); calm(); render(); };

  document.addEventListener('change', e => {
    if (e.target.id !== 'foto' || !e.target.files[0]) return;
    const img = new Image(), url = URL.createObjectURL(e.target.files[0]);
    img.onload = () => {
      const c = document.createElement('canvas'), s = Math.min(img.width, img.height);
      c.width = c.height = 240;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 240, 240);
      S.photo = c.toDataURL('image/jpeg', .8);
      URL.revokeObjectURL(url);
      save(); render();
    };
    img.src = url;
  });

  const home = views.home;
  views.home = function () {
    return S.name ? home().replace('</p>', ', ' + esc(S.name) + '</p>') : home();
  };
  tabsEl.querySelector('[data-tab=profile]').innerHTML = '<span>👤</span>Perfil';
  calm(); auto(); render();
})();
