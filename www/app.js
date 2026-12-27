const $ = s => document.querySelector(s);
const app = $('#app'), tabsEl = $('#tabs');
const KEY = 'mc27';
let S = Object.assign({answers:{}, goals:[], log:{}, wins:[], moods:{}, badges:[], started:null}, JSON.parse(localStorage.getItem(KEY) || '{}'));
let tab = 'home', step = 0, draft = {}, showB = false;
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dk = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const dayNum = () => Math.floor(new Date().setHours(0,0,0,0) / 864e5);
function toast(t){ const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2800); }

function stats(){
  const days = Object.keys(S.log).filter(k => S.log[k]).sort();
  let best = 0, run = 0, prev = null;
  days.forEach(k => { const t = new Date(k + 'T00:00:00').getTime(); run = (prev !== null && Math.round((t - prev) / 864e5) === 1) ? run + 1 : 1; prev = t; best = Math.max(best, run); });
  let cur = 0, d = new Date();
  if (!S.log[dk(d)]) d.setDate(d.getDate() - 1);
  while (S.log[dk(d)]) { cur++; d.setDate(d.getDate() - 1); }
  return {total: days.length, best, cur, wins: S.wins.length, goalsDone: S.goals.filter(g => g.done).length};
}
function checkBadges(){
  const st = stats();
  BADGES.forEach(b => { if (b.ok(st) && !S.badges.includes(b.id)) { S.badges.push(b.id); toast('Conquista desbloqueada: ' + b.e + ' ' + b.n); } });
  save();
}
function progress(){
  const st = stats();
  if (S.answers.deadline && S.started) {
    const total = Math.max(1, Math.round((new Date(S.answers.deadline + 'T00:00:00') - new Date(S.started + 'T00:00:00')) / 864e5));
    return Math.min(100, Math.round(st.total / total * 100));
  }
  return S.goals.length ? Math.round(st.goalsDone / S.goals.length * 100) : 0;
}

async function schedule(){
  const LN = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications;
  if (!LN) return;
  try {
    const p = await LN.requestPermissions();
    if (p.display !== 'granted') return;
    const pend = await LN.getPending();
    if (pend.notifications.length) await LN.cancel({notifications: pend.notifications});
    const hm = (S.answers.hour || '09:00').split(':').map(Number);
    const list = [];
    for (let i = 0; i < 30; i++) {
      const at = new Date(); at.setDate(at.getDate() + i); at.setHours(hm[0], hm[1], 0, 0);
      if (at <= new Date()) continue;
      list.push({id: i + 1, title: 'Meta Cumprida 2027', body: MESSAGES[(dayNum() + i) % MESSAGES.length], schedule: {at, allowWhileIdle: true}});
    }
    if (list.length) await LN.schedule({notifications: list});
  } catch (e) {}
}

function onboarding(){
  tabsEl.hidden = true;
  if (step === 0) {
    app.innerHTML = '<div class="hero">🎯</div><h1>Vamos fazer 2027 ser diferente</h1><p>Eu vou te fazer algumas perguntas sobre a sua meta. Leva 3 minutos e muda o jeito como você vai levar o ano.</p><button class="btn" data-act="start">Começar</button>';
    return;
  }
  const q = QUESTIONS[step - 1];
  const v = esc(draft[q.k] || '');
  let field = '';
  if (q.type === 'text') field = '<input id="inp" value="' + v + '" placeholder="' + esc(q.h) + '">';
  if (q.type === 'area') field = '<textarea id="inp" placeholder="' + esc(q.h) + '">' + v + '</textarea>';
  if (q.type === 'date') field = '<input id="inp" type="date" value="' + v + '">';
  if (q.type === 'time') field = '<input id="inp" type="time" value="' + (v || '09:00') + '">';
  if (q.type === 'select') field = '<select id="inp">' + q.opts.map(o => '<option' + (draft[q.k] === o ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>';
  app.innerHTML = '<div class="steps">' + QUESTIONS.map((_, i) => '<i class="' + (i < step ? 'on' : '') + '"></i>').join('') + '</div><h1>' + esc(q.t) + '</h1>' + (q.h && q.type !== 'text' && q.type !== 'area' ? '<p>' + esc(q.h) + '</p>' : '') + field + '<button class="btn" data-act="next">' + (step === QUESTIONS.length ? 'Concluir' : 'Próxima') + '</button>' + '<button class="link" data-act="back">Voltar</button>';
}
function next(){
  const q = QUESTIONS[step - 1], el = $('#inp');
  const val = el ? el.value.trim() : '';
  if (!val && q.k !== 'deadline') { toast('Responda para continuar'); return; }
  draft[q.k] = val;
  if (step < QUESTIONS.length) { step++; render(); return; }
  S.answers = draft;
  if (!S.goals.some(g => g.title === draft.goal)) S.goals.push({id: Date.now(), title: draft.goal, done: false});
  if (!S.started) S.started = dk();
  save(); schedule(); step = 0; tab = 'home'; render();
  toast('Tudo pronto! Sua jornada começou.');
}
const views = {
  home(){
    const st = stats(), today = dk(), done = !!S.log[today], pct = progress();
    const h = new Date().getHours(), hi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    const mission = MISSIONS[dayNum() % MISSIONS.length];
    let weekly = '';
    if (new Date().getDay() === 0 && !S.moods[today]) weekly = '<div class="card"><b>Check-in da semana</b><p>Como foi a sua semana com a meta?</p><div class="row">' + [1,2,3,4,5].map(n => '<button class="btn ghost" style="margin:0" data-act="mood" data-v="' + n + '">' + ['😞','😕','😐','🙂','🤩'][n-1] + '</button>').join('') + '</div></div>';
    return '<p class="small">' + hi + '</p><h1>Sua meta: ' + esc(S.answers.goal) + '</h1>' +
      '<div class="card blue"><p class="small" style="margin:0 0 6px">Mensagem do dia</p><b>' + esc(MESSAGES[dayNum() % MESSAGES.length]) + '</b></div>' + weekly +
      '<div class="card ' + (done ? 'green' : '') + '"><div class="row"><button class="check ' + (done ? 'on' : '') + '" data-act="mission">' + (done ? '✓' : '') + '</button><div class="grow"><p class="small" style="margin:0">Missão de hoje</p><b class="' + (done ? 'done' : '') + '">' + esc(mission) + '</b></div></div>' +
      (done ? '<p class="small" style="margin:10px 0 0">Missão cumprida! Volte amanhã para manter a sequência.</p>' : '<button class="link" data-act="planb">Hoje está difícil?</button>') +
      (showB && !done ? '<p style="margin:8px 0 0"><b>Plano B:</b> faça só 1 minuto. Abra o material da meta, olhe e feche. Já conta como vitória.</p>' : '') + '</div>' +
      '<div class="card"><div class="row"><div class="streak">🔥 ' + st.cur + '</div><div class="grow"><b>dias seguidos</b><p class="small" style="margin:0">Seu recorde: ' + st.best + '</p></div></div></div>' +
      '<div class="card"><div class="row"><b class="grow">Progresso da meta</b><b>' + pct + '%</b></div><div class="bar" style="margin-top:10px"><b style="width:' + pct + '%"></b></div></div>';
  },
  goals(){
    const a = S.answers;
    return '<h1>Suas metas</h1>' + S.goals.map(g => '<div class="card"><div class="row"><button class="check ' + (g.done ? 'on' : '') + '" data-act="toggleGoal" data-id="' + g.id + '">' + (g.done ? '✓' : '') + '</button><div class="grow ' + (g.done ? 'done' : '') + '">' + esc(g.title) + '</div><button class="link" data-act="delGoal" data-id="' + g.id + '">Apagar</button></div></div>').join('') +
      '<div class="card"><input id="inp" placeholder="Nova meta"><button class="btn" data-act="addGoal">Adicionar meta</button></div>' +
      '<h2>Seu plano</h2><div class="card"><p class="small">Por que importa</p><p>' + esc(a.why) + '</p><p class="small">O que falta</p><p>' + esc(a.missing) + '</p><p class="small">O que atrapalha</p><p style="margin:0">' + esc(a.block) + '</p></div>' +
      '<button class="btn ghost" data-act="redo">Refazer a entrevista</button>';
  },
  diary(){
    return '<h1>Diário de vitórias</h1><p>Anote o que você conseguiu hoje, por menor que seja.</p><textarea id="inp" placeholder="Hoje eu consegui..."></textarea><button class="btn" data-act="addWin">Salvar vitória</button><h2>Suas vitórias</h2>' +
      (S.wins.length ? S.wins.slice().reverse().map(w => '<div class="card"><p class="small" style="margin:0 0 4px">' + esc(w.d) + '</p>' + esc(w.t) + '</div>').join('') : '<p>Nada por aqui ainda. Sua primeira vitória vai aparecer aqui.</p>');
  },
  profile(){
    const st = stats();
    return '<h1>Conquistas</h1><div class="card"><div class="row"><div class="grow"><b>' + st.cur + '</b><p class="small" style="margin:0">dias seguidos</p></div><div class="grow"><b>' + st.best + '</b><p class="small" style="margin:0">recorde</p></div><div class="grow"><b>' + st.total + '</b><p class="small" style="margin:0">missões</p></div></div></div>' +
      '<div class="badges">' + BADGES.map(b => '<div class="badge ' + (S.badges.includes(b.id) ? 'on' : '') + '"><span>' + b.e + '</span>' + b.n + '</div>').join('') + '</div>' +
      '<h2>Lembrete diário</h2><div class="card"><input id="inp" type="time" value="' + esc(S.answers.hour || '09:00') + '"><button class="btn" data-act="saveHour">Salvar horário</button></div>' +
      '<button class="link" data-act="reset">Apagar todos os meus dados</button>';
  }
};

function render(){
  if (!S.answers.goal || step > 0) return onboarding();
  tabsEl.hidden = false;
  tabsEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  app.innerHTML = views[tab]();
  window.scrollTo(0, 0);
}

const acts = {
  start(){ step = 1; render(); },
  next,
  back(){ step--; render(); },
  mission(){ const k = dk(); S.log[k] = !S.log[k]; save(); checkBadges(); render(); if (S.log[k]) toast('Boa! Mais um dia cumprido. 🔥'); },
  planb(){ showB = !showB; render(); },
  mood(el){ S.moods[dk()] = +el.dataset.v; save(); render(); toast('Obrigado por contar como foi.'); },
  toggleGoal(el){ const g = S.goals.find(x => x.id == el.dataset.id); g.done = !g.done; save(); checkBadges(); render(); },
  delGoal(el){ if (confirm('Apagar esta meta?')) { S.goals = S.goals.filter(x => x.id != el.dataset.id); save(); render(); } },
  addGoal(){ const v = $('#inp').value.trim(); if (!v) return; S.goals.push({id: Date.now(), title: v, done: false}); save(); render(); },
  addWin(){ const v = $('#inp').value.trim(); if (!v) return; S.wins.push({d: new Date().toLocaleDateString('pt-BR'), t: v}); save(); checkBadges(); render(); toast('Vitória registrada! 🎉'); },
  redo(){ draft = Object.assign({}, S.answers); step = 1; render(); },
  saveHour(){ const v = $('#inp').value; if (!v) return; S.answers.hour = v; save(); schedule(); toast('Lembrete salvo para ' + v); },
  reset(){ if (confirm('Isso apaga tudo e não dá para desfazer. Continuar?')) { localStorage.removeItem(KEY); location.reload(); } }
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]');
  if (t) { tab = t.dataset.tab; render(); return; }
  const a = e.target.closest('[data-act]');
  if (a && acts[a.dataset.act]) acts[a.dataset.act](a);
});

render();
checkBadges();
if (S.answers.goal) schedule();
