// 在第一次繪製前套上顯示版本與深淺色，避免閃一下原版。
(function () {
  try {
    var s = JSON.parse(localStorage.getItem('r1999c-v1') || '{}'), r = document.documentElement;
    // 沒有自己選過外觀的人，一律用預設的文青版
    var k = s.skinPicked && s.skin ? s.skin : 'literary';
    if (k !== 'classic') r.dataset.skin = k;
    if (s.theme === 'dark' || s.theme === 'light') r.dataset.theme = s.theme;
  } catch (e) { document.documentElement.dataset.skin = 'literary'; }
})();
