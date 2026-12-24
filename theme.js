/* Light or dark, picked by the visitor and remembered on their device. Starts light. Loaded in <head> so the page never flashes. */
(function () {
  var root = document.documentElement, KEY = 'def-theme';
  function set(dark) { if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme; }
  try { set(localStorage.getItem(KEY) === 'dark'); } catch (e) { /* storage blocked: light */ }
  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.querySelector('header.site .hbar'); if (!bar) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mode';
    function label() { var d = root.dataset.theme === 'dark'; b.textContent = d ? 'Light' : 'Dark'; b.setAttribute('aria-label', 'Switch to the ' + (d ? 'light' : 'dark') + ' version'); }
    b.onclick = function () { var d = root.dataset.theme !== 'dark'; set(d); label(); try { localStorage.setItem(KEY, d ? 'dark' : 'light'); } catch (e) { /* not remembered */ } };
    window.addEventListener('storage', function (e) { if (e.key === KEY) { set(e.newValue === 'dark'); label(); } });
    label(); bar.insertBefore(b, bar.children[1] || null);
  });
})();
