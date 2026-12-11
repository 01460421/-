// 留聲機：遊戲內可以播放的唱片。曲目資料與封面在這裡，聲音用 YouTube 的嵌入播放器串流（js/lib/player.js）。
import { esc, enc, head, empty, filterChip, artUrl, CN } from '../lib/ui.js';
import * as player from '../lib/player.js';

let view = { L: [], t: null }, off = null;

const img = t => t.img ? `${CN.replace(/\/singlebg$/, '')}/${t.img}` : '';
const mmss = s => s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '';
const disc = (t, big) => `<span class="disc${big ? ' big' : ''}">${img(t) ? `<img src="${img(t)}" alt="" loading="lazy" decoding="async">` : `<i>${esc(t.a.slice(0, 2))}</i>`}</span>`;
const q2 = t => enc(`Reverse: 1999 ${t.en.replace(/\s+/g, ' ')}`);
export default {
  needs: ['music'],
  render({ D, X, q }) {
    const M = X.music, al = q.get('a') || '', s = (q.get('q') || '').trim(), cur = q.get('t');
    const L = M.tracks.filter(t => (!al || String(t.ai) === al) && (!s || (t.n + t.en + t.intro + t.say + t.who).includes(s)));
    const t = M.tracks.find(x => String(x.id) === cur) || L[0];
    const tot = M.tracks.reduce((a, x) => a + x.len, 0);
    view = { L, t };
    return `${head('留聲機', `<span class="lede">唱針落下，舊年代便從溝紋裡慢慢轉了回來。</span>遊戲裡「留聲機」收錄的 ${M.tracks.length} 張唱片，共 ${M.albums.length} 張專輯、約 ${Math.round(tot / 60)} 分鐘。每一張附上遊戲內的介紹與角色的評語。`)}
${t ? `<section class="phono">
  <div class="phono-deck">${disc(t, true)}<span class="arm" aria-hidden="true"></span></div>
  <div class="phono-info"><small>${esc(t.a)}</small><h2>${esc(t.n)}</h2><p class="en">${esc(t.en)}${t.len ? `<span>　${mmss(t.len)}</span>` : ''}</p>
    ${t.intro ? `<p class="intro">${esc(t.intro)}</p>` : ''}
    ${t.say ? `<blockquote class="say">${t.who && artUrl(t.who, 'icon') ? `<img src="${artUrl(t.who, 'icon')}" alt="">` : ''}<div>${t.who ? `<b>${D.CHR[t.who] ? `<a href="#/c/${enc(t.who)}">${esc(t.who)}</a>` : esc(t.who)}</b>` : ''}<p>${esc(t.say)}</p></div></blockquote>` : ''}
    <div class="listen">${t.yt ? `<button class="btn primary" type="button" data-play="${t.id}">播放這一首</button><button class="btn" type="button" data-playall="1">從這裡連續播放</button>` : `<span class="muted small">這一首還沒有可播的來源。</span>`}</div>
    <div class="listen ext"><span class="muted small">其他平台：</span><a class="btn ghost" href="https://www.youtube.com/results?search_query=${q2(t)}" target="_blank" rel="noopener">YouTube</a><a class="btn ghost" href="https://open.spotify.com/search/${q2(t)}" target="_blank" rel="noopener">Spotify</a><a class="btn ghost" href="https://music.apple.com/tw/search?term=${q2(t)}" target="_blank" rel="noopener">Apple Music</a></div>
  </div></section>` : ''}
<div class="filters">${filterChip('a', '', '全部專輯', al, M.tracks.length)}${M.albums.map(([id, n]) => filterChip('a', String(id), esc(n), al, M.tracks.filter(x => x.ai === id).length)).join('')}</div>
<div class="filters"><input class="field" type="search" data-q="q" value="${esc(s)}" placeholder="搜尋曲名、介紹或角色" aria-label="搜尋唱片"><span class="count">${L.length} 首</span></div>
${L.length ? `<ol class="tracks">${L.map((x, i) => `<li data-tid="${x.id}"${t && x.id === t.id ? ' class="on"' : ''}><button type="button" data-k="t" data-v="${x.id}" data-sticky="1" aria-pressed="${t && x.id === t.id}">${disc(x)}<span class="tn"><b>${esc(x.n)}</b><small>${esc(x.en)}</small></span><span class="ta">${esc(x.a)}</span><span class="tl">${mmss(x.len)}</span></button></li>`).join('')}</ol>` : empty('沒有符合的唱片')}
<p class="muted small">聲音來自 YouTube，頻道標在播放器上。換頁不會中斷。</p>`;
  },
  mount(ctx, el) {
    el.querySelectorAll('[data-k="t"]').forEach(b => b.addEventListener('click', () => setTimeout(() => { const p = document.querySelector('.phono'); if (p && p.getBoundingClientRect().top < 0) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60)));
    const { L, t } = view;
    el.querySelector('[data-play]')?.addEventListener('click', () => player.play(t, [t]));
    el.querySelector('[data-playall]')?.addEventListener('click', () => player.play(t, L.slice(L.indexOf(t)).concat(L.slice(0, L.indexOf(t)))));
    const sync = () => {
      const st = player.state();
      el.querySelector('.phono')?.classList.toggle('playing', st.playing && t && st.id === t.id);
      el.querySelectorAll('.tracks li').forEach(li => li.classList.toggle('now', st.playing && li.dataset.tid === String(st.id)));
    };
    if (off) document.removeEventListener('phono', off);
    off = sync; document.addEventListener('phono', off); sync();
  },
};
