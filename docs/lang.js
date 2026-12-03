// Turkish for Turkish browsers, English otherwise; ?lang=tr|en overrides
(function () {
  const q = new URLSearchParams(location.search).get('lang');
  const l = q || ((navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en');
  document.body.classList.add(l === 'tr' ? 'tr' : 'en');
  document.querySelectorAll('[data-l]').forEach((a) => a.classList.toggle('on', a.dataset.l === l));
})();
