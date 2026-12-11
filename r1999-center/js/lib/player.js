// 留聲機的播放器：用 YouTube 的嵌入播放器串流，停靠在畫面角落，換頁不會中斷。
// 本站不存音檔，也不代理音訊；聲音與畫面都由 YouTube 直接送到瀏覽器。
const S = { q: [], i: -1, yt: null, ready: null, playing: false, dock: null, wd: 0 };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const emit = () => document.dispatchEvent(new CustomEvent('phono', { detail: state() }));
export const state = () => ({ id: S.q[S.i] ? S.q[S.i].id : null, playing: S.playing, open: !!S.dock });

const ICON = {
  prev: '<path d="M7 6v12M19 6l-9 6 9 6z"/>', next: '<path d="M17 6v12M5 6l9 6-9 6z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  fold: '<path d="M6 15l6-6 6 6"/>',
};
const svg = k => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

function api() {
  if (S.ready) return S.ready;
  S.ready = new Promise((res, rej) => {
    if (window.YT && window.YT.Player) return res(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(window.YT); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { S.ready = null; rej(new Error('yt')); };
    document.head.appendChild(s);
  });
  return S.ready;
}

function build() {
  if (S.dock) return S.dock;
  const d = document.createElement('aside');
  d.id = 'phono-dock'; d.setAttribute('aria-label', '留聲機播放器');
  d.innerHTML = `<div class="pd-screen"><div id="pd-yt"></div></div>
<div class="pd-meta"><small class="pd-al"></small><b class="pd-n"></b><span class="pd-ch"></span><p class="pd-msg" role="status"></p><a class="pd-open" target="_blank" rel="noopener">在 YouTube 開啟</a></div>
<div class="pd-ctl"><button type="button" data-a="prev" aria-label="上一首">${svg('prev')}</button><button type="button" data-a="toggle" class="pd-main" aria-label="播放或暫停">${svg('play')}</button><button type="button" data-a="next" aria-label="下一首">${svg('next')}</button><button type="button" data-a="fold" aria-label="收起或展開畫面">${svg('fold')}</button><button type="button" data-a="close" aria-label="關閉播放器">${svg('close')}</button></div>`;
  d.addEventListener('click', e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    ({ prev: () => step(-1), next: () => step(1), toggle, close, fold: () => d.classList.toggle('folded') })[b.dataset.a]();
  });
  document.body.appendChild(d); document.body.classList.add('has-dock');
  return (S.dock = d);
}

function paint(msg = '') {
  const d = S.dock, t = S.q[S.i]; if (!d || !t) return;
  d.querySelector('.pd-al').textContent = t.a || '';
  d.querySelector('.pd-n').textContent = t.n;
  d.querySelector('.pd-ch').innerHTML = t.ch ? `YouTube・${esc(t.ch)}` : '';
  d.querySelector('.pd-msg').textContent = msg;
  d.querySelector('.pd-open').href = `https://www.youtube.com/watch?v=${t.yt}`;
  d.querySelector('.pd-main').innerHTML = svg(S.playing ? 'pause' : 'play');
  d.classList.toggle('playing', S.playing);
}

async function load() {
  const t = S.q[S.i]; if (!t) return;
  build(); S.playing = false; paint('載入中'); emit();
  clearTimeout(S.wd); S.wd = setTimeout(() => { if (S.q[S.i] === t && !S.playing) paint('還沒開始播。按一下畫面，或改到 YouTube 開啟。'); }, 12000);
  let YT;
  try { YT = await api(); } catch { return paint('連不上 YouTube，請檢查網路或擋廣告外掛。'); }
  if (S.q[S.i] !== t) return;
  if (S.yt && S.yt.loadVideoById) { S.yt.loadVideoById(t.yt); return; }
  S.yt = new YT.Player('pd-yt', {
    host: 'https://www.youtube-nocookie.com', videoId: t.yt, width: 256, height: 144,
    playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, origin: location.origin },
    events: {
      onReady: e => e.target.playVideo(),
      onStateChange: e => {
        if (e.data === 0) return step(1, true);
        const was = S.playing; S.playing = e.data === 1 || e.data === 3;
        if (was !== S.playing || e.data === 1) { paint(); emit(); }
      },
      onError: () => { paint('這一首在 YouTube 上不能嵌入播放，換下一首。'); setTimeout(() => step(1, true), 1400); },
    },
  });
}

/** 播放一首；queue 是之後接著播的清單（只留有影片的）。 */
export function play(track, queue = [track]) {
  S.q = queue.filter(x => x.yt); S.i = S.q.findIndex(x => x.id === track.id);
  if (S.i < 0) return false;
  load(); return true;
}
export function toggle() {
  if (!S.yt || !S.yt.getPlayerState) return;
  S.yt.getPlayerState() === 1 ? S.yt.pauseVideo() : S.yt.playVideo();
}
export function step(n, auto = false) {
  if (!S.q.length) return;
  const j = S.i + n;
  if (j < 0 || j >= S.q.length) { if (auto) { S.playing = false; paint('清單播完了。'); emit(); } return; }
  S.i = j; load();
}
export function close() {
  clearTimeout(S.wd);
  try { S.yt && S.yt.destroy && S.yt.destroy(); } catch { /* 播放器已經不在 */ }
  S.yt = null; S.q = []; S.i = -1; S.playing = false;
  if (S.dock) S.dock.remove(); S.dock = null; document.body.classList.remove('has-dock'); emit();
}
