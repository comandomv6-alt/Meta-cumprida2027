(function () {
  const profile = views.profile;
  views.profile = function () {
    return profile() +
      '<h2>Backup</h2><div class="card">' +
      '<p>Copie o texto do backup e guarde em um lugar seguro, como uma conversa só sua no WhatsApp.</p>' +
      '<button class="btn" data-act="backup">Gerar backup</button>' +
      '<textarea id="bkp" placeholder="Para restaurar, cole aqui o texto do backup" style="margin-top:14px"></textarea>' +
      '<button class="btn ghost" data-act="restore">Restaurar backup</button></div>';
  };

  acts.backup = function () {
    const box = document.querySelector('#bkp');
    box.value = JSON.stringify({app: 'meta-cumprida', v: 1, data: S});
    box.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    toast(ok ? 'Backup copiado!' : 'Segure no texto, selecione tudo e copie.');
  };

  acts.restore = function () {
    let file;
    try { file = JSON.parse(document.querySelector('#bkp').value.trim()); } catch (e) {}
    const d = file && file.app === 'meta-cumprida' && file.data;
    if (!d || typeof d.answers !== 'object' || !Array.isArray(d.goals) || !Array.isArray(d.wins) || !Array.isArray(d.badges) || typeof d.log !== 'object') {
      toast('Esse texto não é um backup válido.');
      return;
    }
    if (!confirm('Trocar os dados atuais pelos do backup?')) return;
    localStorage.setItem(KEY + '_antes', localStorage.getItem(KEY) || '{}');
    localStorage.setItem(KEY, JSON.stringify(d));
    location.reload();
  };
})();
