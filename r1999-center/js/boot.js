// 在第一次繪製前套上顯示版本與深淺色，避免閃一下原版。
(function () {
  try {
    var s = JSON.parse(localStorage.getItem('r1999c-v1') || '{}'), r = document.documentElement;
    if (s.skin && s.skin !== 'classic') r.dataset.skin = s.skin;
    if (s.theme === 'dark' || s.theme === 'light') r.dataset.theme = s.theme;
  } catch (e) { /* 私密模式 */ }
})();
