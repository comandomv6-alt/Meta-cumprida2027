
(function () {
  const COUNT_KEY = 'mc27_startio_focus_count';
  let count = Number(localStorage.getItem(COUNT_KEY) || 0);
  let pendingAd = false;

  function requestAd() {
    if (!pendingAd) return;

    if (
      window.StartIoNative &&
      typeof window.StartIoNative.showInterstitial === 'function'
    ) {
      pendingAd = false;
      window.StartIoNative.showInterstitial();
    }
  }

  const originalFocus = acts.focus;

  acts.focus = function (el) {
    const wasActive = !!ft;

    originalFocus(el);

    if (wasActive || !ft) return;

    count++;
    localStorage.setItem(COUNT_KEY, String(count));

    if (count >= 1) {
      count = 0;
      localStorage.setItem(COUNT_KEY, '0');
      pendingAd = true;
    }

    if (!window.StartIoNative) toast('Anúncio: a ponte com o Android não carregou.');
    requestAd();
  };

  const originalProfile = views.profile;

  views.profile = function () {
    return originalProfile() +
      '<h2>Remover anúncios</h2>' +
      '<div class="card">' +
      '<p>Quer usar o aplicativo sem anúncios?</p>' +
      '<button class="btn" data-act="subscriptionSoon">' +
      'Assinatura em breve — Remover anúncios' +
      '</button>' +
      '</div>';
  };

  acts.subscriptionSoon = function () {
    toast('A assinatura para remover anúncios estará disponível em breve.');
  };

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) requestAd();
  });

  console.log('Controle de anúncios carregado.');
})();

