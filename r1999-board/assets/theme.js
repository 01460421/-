/* 在畫面出現前套用上次選的深淺色（沒選過就跟著系統）。 */
(function () { try { var t = localStorage.getItem('sc-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) {} })();
