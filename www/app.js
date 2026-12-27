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
