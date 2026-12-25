// Runs before the first paint so the page never flashes the wrong theme.
(function () {
  var theme = 'dark';
  try { if (localStorage.getItem('vite-ui-theme') === 'light') theme = 'light'; } catch (e) { /* private browsing */ }
  document.documentElement.classList.add(theme);
})();
