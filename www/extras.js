S.xp = S.xp || 0; S.xpLog = S.xpLog || {}; S.chest = S.chest || {}; S.mood2 = S.mood2 || {}; S.steps = S.steps || []; S.focus = S.focus || 0;
if (!S.theme) S.theme = (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
const NAMES = ['Iniciante','Persistente','Focado','Imparável','Mestre'];
const lvl = () => Math.floor(S.xp / 100) + 1;

/* ===== SONS (Web Audio - funciona offline) ===== */
let audioCtx;
function ensureAudio(){
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function beep(freq, dur, type, vol){
  try{
    ensureAudio();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.value = vol || 0.12;
    o.connect(g); g.connect(audioCtx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.stop(audioCtx.currentTime + dur);
  }catch(e){}
}
function sfx(kind){
  if (kind === 'ok'){ beep(520,.08,'sine',.1); setTimeout(()=>beep(780,.12,'sine',.12),70); }
  else if (kind === 'chest'){ beep(360,.1,'triangle',.12); setTimeout(()=>beep(520,.1,'triangle',.12),90); setTimeout(()=>beep(720,.18,'sine',.14),180); }
  else if (kind === 'level'){ beep(440,.1,'sine',.1); setTimeout(()=>beep(554,.1,'sine',.11),100); setTimeout(()=>beep(659,.2,'sine',.13),200); }
  else if (kind === 'win'){ beep(600,.1,'sine',.1); setTimeout(()=>beep(900,.15,'sine',.12),80); }
  else if (kind === 'click'){ beep(400,.04,'sine',.06); }
}

/* ===== TEMA ===== */
const tb = document.createElement('button');
tb.className = 'theme';
document.body.appendChild(tb);
function applyTheme(){
  document.documentElement.setAttribute('data-theme', S.theme);
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = S.theme === 'dark' ? '#0b0e1a' : '#f0f4ff';
  tb.textContent = S.theme === 'dark' ? '☀️' : '🌙';
}
tb.onclick = () => { sfx('click'); S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); };

/* ===== CAPA ===== */
const cv = document.createElement('div');
cv.className = 'cover';
cv.style.backgroundImage = 'url(capa.png),linear-gradient(155deg,#4f6ef7 0%,#7c5cff 45%,#ec4899 100%)';
cv.innerHTML = '<div style="font-size:72px">🎯</div><h1>Meta Cumprida 2027</h1><p>Seu ano começa agora</p>';
document.body.appendChild(cv);
setTimeout(() => cv.classList.add('off'), 1800);
setTimeout(() => cv.remove(), 2600);

/* ===== EFEITOS VISUAIS ===== */
function confetti(){
  const box = document.createElement('div');
  box.className = 'confetti';
  const cols = ['#4f6ef7','#22c55e','#f59e0b','#ec4899','#06b6d4','#a78bfa'];
  for (let i = 0; i < 55; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.background = cols[i % cols.length];
    p.style.animationDelay = Math.random() * .5 + 's';
    p.style.width = (6 + Math.random()*8) + 'px';
    p.style.height = (8 + Math.random()*10) + 'px';
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2800);
}
function burst(emoji){
  const b = document.createElement('div');
  b.className = 'reward-burst';
  b.innerHTML = '<span>' + emoji + '</span>';
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 1000);
}
function floatXP(n){
  const el = document.createElement('div');
  el.className = 'xp-float';
  el.textContent = '+' + n + ' XP';
  el.style.left = (40 + Math.random()*20) + '%';
  el.style.top = '45%';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}
function addXP(n){
  const before = lvl();
  S.xp += n; save();
  floatXP(n);
  return lvl() > before;
}
function fmt(s){ return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

BADGES.push(
  {id:'lv5', e:'⭐', n:'Nível 5', ok:() => S.xp >= 400},
  {id:'f5', e:'⏱️', n:'5 focos feitos', ok:() => S.focus >= 5},
  {id:'chest', e:'🎁', n:'Primeiro baú', ok:() => Object.keys(S.chest).length >= 1}
);

/* ===== AÇÕES COM SOM + RECOMPENSA ===== */
acts.mission = function(){
  const k = dk();
  S.log[k] = !S.log[k];
  let msg = '';
  if (S.log[k] && !S.xpLog['m' + k]) {
    S.xpLog['m' + k] = 1;
    const up = addXP(20);
    msg = up ? 'Subiu para o nível ' + lvl() + '! 🚀' : 'Missão cumprida! +20 XP 🔥';
    confetti();
    burst('🔥');
    sfx(up ? 'level' : 'ok');
  } else {
    sfx('click');
  }
  save(); checkBadges(); render();
  if (msg) toast(msg);
};
const oWin = acts.addWin;
acts.addWin = function(a){
  const n = S.wins.length;
  oWin(a);
  if (S.wins.length > n) {
    addXP(10);
    sfx('win');
    burst('🎉');
  }
};
const oGoal = acts.toggleGoal;
acts.toggleGoal = function(el){
  const g = S.goals.find(x => x.id == el.dataset.id);
  const was = g.done;
  oGoal(el);
  if (!was && g.done && !S.xpLog['g' + g.id]) {
    S.xpLog['g' + g.id] = 1;
    addXP(50); confetti(); burst('🚀'); sfx('level'); render();
    toast('Meta concluída! +50 XP 🚀');
  }
};
acts.chest = function(){
  const k = dk();
  if (S.chest[k] || !S.log[k]) return;
  const r = [['+10 XP',10],['+15 XP',15],['+25 XP',25],['+40 XP, que sorte!',40]][Math.floor(Math.random() * 4)];
  S.chest[k] = r[0];
  addXP(r[1]); confetti(); burst('🎁'); sfx('chest'); checkBadges(); render();
  toast('Baú aberto: ' + r[0] + ' 🎁');
};
acts.moodDay = function(el){
  const v = +el.dataset.v;
  S.mood2[dk()] = v; save(); render();
  sfx('click');
  toast(['Dia pesado. Faça só o plano B e já vale.','Tudo bem. Um passo pequeno resolve.','Dia normal também constrói resultado.','Que bom! Aproveite o embalo.','Uau! Dia de bater meta!'][v - 1]);
};

let ft = null;
function tickF(){
  if (!ft) return;
  const left = Math.max(0, Math.round((ft.end - Date.now()) / 1000));
  const e = document.querySelector('#ftime');
  if (e) e.textContent = fmt(left);
  if (left <= 0) {
    clearInterval(ft.id); ft = null;
    S.focus++; addXP(15); confetti(); burst('💪'); sfx('ok'); checkBadges(); render();
    toast('Foco concluído! +15 XP 💪');
  }
}
acts.focus = function(el){
  if (ft) return;
  sfx('click');
  const min = +el.dataset.m;
  ft = {end: Date.now() + min * 60000, min};
  ft.id = setInterval(tickF, 1000);
  render();
};
acts.stopFocus = function(){ if (ft) { clearInterval(ft.id); ft = null; sfx('click'); render(); } };

acts.addStep = function(){
  const el = document.querySelector('#stepInp');
  const v = el ? el.value.trim() : '';
  if (!v) return;
  S.steps.push({id: Date.now(), t: v, done: false});
  sfx('click'); save(); render();
};
acts.toggleStep = function(el){
  const s = S.steps.find(x => x.id == el.dataset.id);
  if (!s) return;
  s.done = !s.done;
  if (s.done && !S.xpLog['s' + s.id]) {
    S.xpLog['s' + s.id] = 1;
    addXP(10); sfx('ok'); toast('Passo feito! +10 XP ✅');
  } else sfx('click');
  save(); render();
};
acts.delStep = function(el){
  S.steps = S.steps.filter(x => x.id != el.dataset.id);
  sfx('click'); save(); render();
};

/* ===== TELAS ===== */
const oHome = views.home;
views.home = function(){
  const today = dk();
  const xpIn = S.xp % 100;
  const level = '<div class="card"><div class="row"><div class="big">⭐ ' + lvl() + '</div><div class="grow"><b>' + NAMES[Math.min(lvl() - 1, 4)] + '</b><p class="small" style="margin:0">' + xpIn + ' / 100 XP para o próximo nível</p></div></div><div class="bar" style="margin-top:12px"><b style="width:' + xpIn + '%"></b></div></div>';
  let week = '<div class="card"><b>Sua semana</b><div class="row center" style="gap:10px;margin-top:12px">';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const on = !!S.log[dk(d)];
    week += '<div><div class="small">' + 'DSTQQSS'[d.getDay()] + '</div><div style="width:32px;height:32px;border-radius:50%;margin-top:4px;display:flex;align-items:center;justify-content:center;color:#fff;background:' + (on ? 'var(--grn)' : 'var(--line)') + '">' + (on ? '✓' : '') + '</div></div>';
  }
  week += '</div></div>';
  let chest;
  if (S.chest[today]) chest = '<div class="card amber"><b>🎁 Baú de hoje: ' + esc(S.chest[today]) + '</b></div>';
  else if (S.log[today]) chest = '<div class="card amber"><b>Você ganhou um baú surpresa!</b><button class="btn" data-act="chest">Abrir baú 🎁</button></div>';
  else chest = '<div class="card"><p style="margin:0">Cumpra a missão de hoje para abrir um baú surpresa 🎁</p></div>';
  let mood = '<div class="card"><b>Como você está hoje?</b><div class="row center" style="margin-top:12px;gap:8px">';
  ['😞','😕','😐','🙂','🤩'].forEach((e, i) => {
    mood += '<button class="btn ghost" style="margin:0;padding:12px;' + (S.mood2[today] === i + 1 ? 'outline:2px solid var(--pri)' : '') + '" data-act="moodDay" data-v="' + (i + 1) + '">' + e + '</button>';
  });
  mood += '</div></div>';
  let focus = '<div class="card"><b>Modo foco</b>';
  if (ft) focus += '<div class="big" id="ftime" style="margin:12px 0">' + fmt(Math.max(0, Math.round((ft.end - Date.now()) / 1000))) + '</div><p class="small">Deixe o celular de lado e faça sua meta.</p><button class="link" data-act="stopFocus">Cancelar</button>';
  else focus += '<p class="small">Escolha um tempo e foque na meta. Ganhe 15 XP ao terminar.</p><div class="row center" style="gap:8px">' + [5, 10, 25].map(m => '<button class="btn ghost" style="margin:0" data-act="focus" data-m="' + m + '">' + m + ' min</button>').join('') + '</div>';
  focus += '</div>';
  return oHome() + level + week + chest + mood + focus;
};

const oGoals = views.goals;
views.goals = function(){
  const list = S.steps.length ? S.steps.map(s => '<div class="row" style="margin-bottom:12px"><button class="check ' + (s.done ? 'on' : '') + '" data-act="toggleStep" data-id="' + s.id + '">' + (s.done ? '✓' : '') + '</button><div class="grow ' + (s.done ? 'done' : '') + '">' + esc(s.t) + '</div><button class="link" data-act="delStep" data-id="' + s.id + '">Apagar</button></div>').join('') : '<p>Quebre sua meta em passos pequenos. Cada passo feito dá 10 XP.</p>';
  return oGoals() + '<h2>Passos pequenos</h2><div class="card">' + list + '<input id="stepInp" placeholder="Novo passo"><button class="btn" data-act="addStep">Adicionar passo</button></div>';
};

applyTheme();
render();
checkBadges();
