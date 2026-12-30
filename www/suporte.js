(function () {
  const EMAIL = 'nagha.company@gmail.com', EMPRESA = 'Nagha Company', VERSAO = '1.6';
  const PAGES = {
    ajuda: ['Perguntas frequentes', [
      ['Como faço backup?', 'Em Perfil, toque em Gerar backup e guarde o texto. Para restaurar, cole o texto e toque em Restaurar backup.'],
      ['Não recebo lembretes.', 'Verifique se as notificações do app estão permitidas no Android e se a economia de bateria não está bloqueando o app.'],
      ['A carteira guarda dinheiro de verdade?', 'Não. Ela apenas anota os valores que você informa.'],
      ['Troquei de celular. E agora?', 'Gere o backup no celular antigo e restaure no novo.']]],
    termos: ['Termos de Uso', [
      ['O que é o app', 'O Meta Cumprida 2027, da ' + EMPRESA + ', é uma ferramenta de organização de metas. Não garante resultados e não substitui orientação profissional, financeira ou de saúde.'],
      ['Uso', 'O uso é pessoal. Você é responsável pelas informações que registra e por guardar seus backups.'],
      ['Carteira', 'Não é conta bancária e não realiza transações. Os cálculos são estimativas com base no que você informa.'],
      ['Contato', EMAIL]]],
    privacidade: ['Política de Privacidade', [
      ['Quem é responsável', EMPRESA + ', ' + EMAIL],
      ['Dados que você informa', 'Nome, foto, metas, diário, valores e lembretes ficam salvos no seu aparelho. Se você criar uma conta, seu e-mail e uma cópia desses dados são guardados no Supabase, em servidor no Brasil, para backup. Sem conta, nada é enviado. Você pode excluir a conta e o backup em Perfil ou pedindo por e-mail.'],
      ['Seus direitos (LGPD)', 'Você pode pedir confirmação, acesso, correção ou exclusão de dados, informação sobre compartilhamento e revogar consentimento, pelo e-mail ' + EMAIL + '. Os dados do aparelho podem ser apagados em Perfil ou ao desinstalar o app.']]]
  };
  let open = null;
  const profile = views.profile;
  views.profile = function () {
    if (open) {
      const p = PAGES[open];
      return '<h1>' + p[0] + '</h1>' + p[1].map(s => '<div class="card" style="text-align:left"><b>' + s[0] + '</b><p style="margin:8px 0 0">' + s[1] + '</p></div>').join('') + '<button class="btn" data-act="page" data-v="">Voltar</button>';
    }
    const mail = (subject, label) => '<a class="btn ghost" style="text-decoration:none" href="mailto:' + EMAIL + '?subject=' + encodeURIComponent('Meta Cumprida ' + VERSAO + ': ' + subject) + '">' + label + '</a>';
    return profile().replace('versão 1.3', 'versão ' + VERSAO) + '<h2>Ajuda e informações</h2><div class="card">' +
      Object.keys(PAGES).map(k => '<button class="btn ghost" data-act="page" data-v="' + k + '">' + PAGES[k][0] + '</button>').join('') +
      mail('Contato', 'Falar com o suporte') + mail('Problema', 'Reportar um problema') + mail('Sugestão', 'Enviar sugestão') +
      '<p class="small" style="margin:14px 0 0">' + EMPRESA + ' · ' + EMAIL + '</p></div>';
  };
  acts.page = el => { open = el.dataset.v || null; render(); };
  tabsEl.addEventListener('click', () => { open = null; }, true);
})();
