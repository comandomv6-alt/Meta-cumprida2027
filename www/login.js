(function () {
  const URL_ = 'https://wghftrtgdltnydycpxac.supabase.co', API = 'sb_publishable_Cu4LRnNSGu4AfOFANtCYjQ_aLkwkPVL', AUTH = 'mc27_sb';
  let user = JSON.parse(localStorage.getItem(AUTH) || 'null'), token = null, until = 0, last = '', busy = false;
  const keep = () => localStorage.setItem(AUTH, JSON.stringify(user));
  const ERRORS = {user_already_exists: 'Esse e-mail já tem conta. Toque em Entrar.', invalid_credentials: 'E-mail ou senha incorretos.', email_not_confirmed: 'Confirme o e-mail que enviamos e depois toque em Entrar.', weak_password: 'A senha precisa ter pelo menos 6 caracteres.', validation_failed: 'Confira o e-mail e a senha.', email_address_invalid: 'E-mail inválido.', over_email_send_rate_limit: 'Muitos cadastros agora. Tente mais tarde.'};

  async function call(path, method, body, auth, extra) {
    const headers = Object.assign({apikey: API, 'Content-Type': 'application/json'}, extra);
    if (auth) headers.Authorization = 'Bearer ' + auth;
    const r = await fetch(URL_ + path, {method, headers, body: body && JSON.stringify(body)});
    const text = await r.text(), j = text ? JSON.parse(text) : {};
    if (!r.ok) throw new Error(j.error_code || j.code || 'ERRO ' + r.status);
    return j;
  }
  function session(j) {
    token = j.access_token; until = Date.now() + (j.expires_in - 60) * 1000;
    user = Object.assign(user || {}, {uid: j.user.id, email: j.user.email, refresh: j.refresh_token}); keep();
  }
  let renewing = null;
  async function idToken() {
    if (token && Date.now() < until) return token;
    renewing = renewing || call('/auth/v1/token?grant_type=refresh_token', 'POST', {refresh_token: user.refresh}).then(session).finally(() => { renewing = null; });
    await renewing;
    return token;
  }
  async function download() {
    const rows = await call('/rest/v1/backups?select=data', 'GET', null, await idToken());
    return rows[0] && rows[0].data;
  }
  async function upload() {
    const data = localStorage.getItem(KEY);
    if (!data || !JSON.parse(data).answers.goal) return false;
    await call('/rest/v1/backups', 'POST', {user_id: user.uid, data, updated_at: new Date().toISOString()}, await idToken(), {Prefer: 'resolution=merge-duplicates'});
    last = data; user.when = new Date().toLocaleString('pt-BR'); keep();
    return true;
  }
  // Na primeira vez depois do login, decide entre o celular e a nuvem antes de enviar qualquer coisa
  async function sync() {
    if (!user || busy) return;
    busy = true;
    try {
      if (!user.linked) {
        const data = await download();
        const local = localStorage.getItem(KEY);
        const restore = data && data !== local && (!S.answers.goal || confirm('Encontramos um backup na nuvem. OK: restaurar o backup. Cancelar: manter os dados deste celular e substituir o backup.'));
        user.linked = true; keep();
        if (restore) {
          localStorage.setItem(KEY + '_antes', local || '{}');
          localStorage.setItem(KEY, data);
          location.reload();
          return;
        }
      }
      if (localStorage.getItem(KEY) !== last) await upload();
    } catch (e) {
    } finally { busy = false; }
  }

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:90;background:var(--bg);overflow:auto;padding:70px 24px;text-align:center';
  function showLogin() {
    box.innerHTML = '<div style="max-width:420px;margin:0 auto"><div class="hero">🦉</div><h1>Entre na sua conta</h1><p>Com a conta, seu backup fica salvo na nuvem.</p>' +
      '<input id="lmail" type="email" placeholder="E-mail" autocomplete="email"><input id="lpass" type="password" placeholder="Senha (mínimo 6)" style="margin-top:10px">' +
      '<button class="btn" data-l="signInWithPassword">Entrar</button><button class="btn ghost" data-l="signUp">Criar conta</button>' +
      '<p class="small">Esqueceu a senha? Escreva para nagha.company@gmail.com</p><button class="link" data-l="skip">Entrar sem conta</button>' +
      '<p class="small">Ao criar a conta, seu e-mail e seus dados do app são guardados no Supabase. Veja a Política de Privacidade no Perfil.</p></div>';
    document.body.appendChild(box);
  }
  box.addEventListener('click', async e => {
    const a = e.target.dataset.l;
    if (!a) return;
    if (a === 'skip') { localStorage.setItem(AUTH + '_skip', '1'); box.remove(); return; }
    const email = box.querySelector('#lmail').value.trim(), password = box.querySelector('#lpass').value;
    if (!email) return toast('Digite o e-mail.');
    try {
      const j = await call(a === 'signUp' ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', 'POST', {email, password});
      if (!j.access_token) return toast('Conta criada! Confirme o e-mail que enviamos e depois toque em Entrar.');
      user = null; session(j);
      box.remove(); render(); toast('Conta conectada!'); sync();
    } catch (err) { toast(ERRORS[err.message] || 'Não deu certo. Verifique a internet. (' + err.message + ')'); }
  });
  box.style.zIndex = 40;

  const profile = views.profile;
  views.profile = function () {
    const html = profile();
    if (!html.includes('Configurações')) return html;
    return html + '<h2>Conta</h2><div class="card">' + (user
      ? '<p>' + esc(user.email) + '<br><span class="small">Último envio: ' + esc(user.when || 'ainda não enviado') + '</span></p><button class="btn" data-act="cloudNow">Salvar na nuvem agora</button><button class="btn ghost" data-act="logout">Sair da conta</button><button class="link" data-act="delAccount">Excluir conta e backup na nuvem</button>'
      : '<p>Entre para guardar o backup na nuvem.</p><button class="btn" data-act="login">Entrar ou criar conta</button>') + '</div>';
  };
  acts.login = showLogin;
  acts.cloudNow = async () => {
    try {
      if (!user.linked) await sync();
      toast(user.linked && await upload() ? 'Backup salvo na nuvem!' : 'Não foi possível salvar. Verifique a internet.');
      render();
    } catch (e) { toast('Não foi possível salvar (' + e.message + ').'); }
  };
  const forget = () => { user = null; token = null; last = ''; localStorage.removeItem(AUTH); render(); };
  acts.logout = async () => { await sync(); forget(); toast('Você saiu da conta.'); };
  acts.delAccount = async () => {
    if (!confirm('Excluir sua conta e o backup na nuvem? Os dados deste celular continuam.')) return;
    busy = true;
    try {
      await call('/rest/v1/rpc/delete_my_account', 'POST', {}, await idToken());
      forget(); toast('Conta excluída.');
    } catch (e) { toast(ERRORS[e.message] || 'Não foi possível excluir. Tente sair, entrar e repetir.'); }
    busy = false;
  };

  if (!user && !localStorage.getItem(AUTH + '_skip')) showLogin();
  sync();
  setInterval(sync, 30000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sync(); });
})();
