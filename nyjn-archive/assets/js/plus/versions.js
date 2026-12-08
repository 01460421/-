'use strict';
/* ---------- 版本紀錄（#versions）：台版從 1.0 到現在的每一個版本 ----------
   每一個版本一列：版本號、台版的版本名稱、在台版上線的日子、帶來的主線章節（連到那一章的展間）。
   最上面一條時間軸，把各版本的日子排在同一條線上；下一個版本（還沒上線的）放在最後，標出還有幾天。
   名稱與日期取自台版官網（re1999.movergames.com）的版本公告；推定的日期會標出來。
   這一頁不寫劇情，所以不會劇透。 */
(function () {
  const A = window.__A, K = A.K, { $, CH } = A;

  /* v：版本號；name：台版官網的版本名稱；date：台版上線的日子（台北時間）；
     ch：帶來的主線章節號（對到 CH 的 c0…c13）；sp：特別篇、間章；guess：日期是推定的；src：官網公告 */
  const VERS = window.__VERS || [];

  const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const md = d => { const [y, m, dd] = d.split('-'); return y + '.' + m + '.' + dd; };
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const series = v => v.split('.')[0];

  let built = false, box = null;
  function build() {
    built = true;
    box = K.h('div.vs', { id: 'versions-box' });
    const no = String(A.ROOMS.findIndex(r => r[0] === 'versions') + 1).padStart(2, '0');
    $('main').append(K.h('section.room', { id: 'r-versions', hidden: true }, K.h('div.wrap',
      K.h('div.room-head', K.h('div', K.h('h2', { 'data-en': 'Versions', text: '版本紀錄' }),
        K.h('p.sub', { text: '台版從開服到現在的每一個版本：叫什麼名字、哪一天上線、帶來了哪一章主線。這一頁不寫劇情。' })), K.h('div.no', { text: no })),
      box)));
  }

  function chLink(n) {
    const c = CH[n];
    if (!c) return K.h('span', { text: '第' + n + '章' });
    return K.h('a.vs-ch', { href: '#' + c.id, text: c.no + '〈' + c.zh + '〉' });
  }

  function axis(list, now) {
    // 時間軸：從第一個版本到最後一個（含下一個），每一個版本一根刻度，有主線章節的畫長一點
    const W = 1000, H = 92, pad = 24;
    const t0 = Date.parse(list[0].date), t1 = Date.parse(list[list.length - 1].date), span = Math.max(1, t1 - t0);
    const x = d => pad + (Date.parse(d) - t0) / span * (W - pad * 2);
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'vs-axis');
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', '版本的時間軸：' + list.length + ' 個版本，從 ' + md(list[0].date) + ' 到 ' + md(list[list.length - 1].date));
    const add = (tag, at) => { const e = document.createElementNS(ns, tag); for (const k in at) e.setAttribute(k, at[k]); svg.append(e); return e; };
    add('line', { x1: pad, x2: W - pad, y1: 56, y2: 56, class: 'base' });
    let year = '';
    list.forEach(v => {
      const y = v.date.slice(0, 4);
      if (y !== year) { year = y; const tx = add('text', { x: x(y + '-01-01') < pad ? pad : x(y + '-01-01'), y: 86, class: 'yr' }); tx.textContent = y; }
      const up = v.date > now;
      add('line', { x1: x(v.date), x2: x(v.date), y1: v.ch != null ? 22 : 40, y2: 56, class: 'tk' + (v.ch != null ? ' ch' : '') + (up ? ' up' : '') });
      if (v.ch != null) { const tx = add('text', { x: x(v.date), y: 16, class: 'chn' + (up ? ' up' : '') }); tx.textContent = v.ch === 0 ? '序' : String(v.ch); }
    });
    const tn = Date.parse(now);
    if (tn >= t0 && tn <= t1) add('circle', { cx: x(now), cy: 56, r: 5, class: 'now' });
    return svg;
  }

  function paint() {
    if (!box) return;
    box.textContent = '';
    if (!VERS.length) { box.append(K.h('p.sub', { text: '版本的資料還在整理。' })); return; }
    const now = today(), list = VERS.slice().sort((a, b) => a.date.localeCompare(b.date));
    const live = list.filter(v => v.date <= now), next = list.find(v => v.date > now);
    const first = list[0];
    // 摘要
    box.append(K.h('div.vs-sum',
      K.h('div', K.h('span.lab', { text: '台版開服' }), K.h('b.mono', { text: md(first.date) })),
      K.h('div', K.h('span.lab', { text: '已上線的版本' }), K.h('b.mono', { text: String(live.length) })),
      K.h('div', K.h('span.lab', { text: '開服至今' }), K.h('b.mono', { text: days(first.date, now) + ' 天' })),
      next ? K.h('div.nx', K.h('span.lab', { text: '下一個版本' }), K.h('b', { text: next.v + '「' + next.name + '」' }), K.h('span.mono', { text: md(next.date) + '　還有 ' + days(now, next.date) + ' 天' })) : null));
    box.append(K.h('figure.vs-fig', axis(list, now), K.h('figcaption.lab', { text: '長刻度：帶來主線章節的版本　·　圓點：今天' })));
    // 依系列分段
    let cur = '';
    let tbl = null;
    list.forEach(v => {
      const s = series(v.v);
      if (s !== cur) {
        cur = s;
        box.append(K.h('h3.vs-h', K.h('span.mono', { text: s + '.x' }), K.h('span', { text: '系列' })));
        tbl = K.h('ol.vs-list'); box.append(tbl);
      }
      const up = v.date > now;
      const row = K.h('li.vs-row' + (up ? '.up' : '') + (v.ch != null ? '.has-ch' : ''),
        K.h('span.vs-v.mono', { text: v.v }),
        K.h('span.vs-n', { text: '「' + v.name + '」' }),
        K.h('span.vs-d.mono', { text: md(v.date) + (v.guess ? '*' : '') + (up ? '　還有 ' + days(now, v.date) + ' 天' : '') }),
        K.h('span.vs-c', v.ch != null ? chLink(v.ch) : null, v.sp ? K.h('span.vs-sp', { text: v.sp }) : null, up && v.ch != null ? K.h('span.vs-sp', { text: '尚未抵達，本館不劇透' }) : null));
      tbl.append(row);
    });
    box.append(K.h('p.vs-note', { text: '名稱與日期取自台版官網的版本公告；標 * 的日期是從公告推定的。章節連到本館的展間；還沒上線的章節只留名字。' }));
  }

  if (A.Game) A.Game.room('versions', '版本紀錄', '台版從開服到現在的每一個版本與它帶來的主線章節。');
  else A.ROOMS.splice(Math.max(0, A.ROOMS.length - 1), 0, ['versions', '版本紀錄', '台版從開服到現在的每一個版本與它帶來的主線章節。']);
  A.addRoom('versions', 'r-versions', () => { if (!built) build(); paint(); });
  A.on('ready', () => { if (!built) build(); });
  A.on('status', o => { if (o.id === 'versions' && VERS.length) { const n = VERS.filter(v => v.date <= today()).length; o.s = n + ' 個版本'; } });
  /* 大廳：今日底片下面一條，告訴人下一章什麼時候到（和值勤台那一條同樣的樣子） */
  let band = null;
  A.on('hall', () => {
    const t = document.querySelector('#r-hall .today'); if (!t || typeof NEXT_CH === 'undefined') return;
    if (!band) { band = K.h('a.g-band.vs-band', { href: '#versions' }); t.after(band); }
    band.textContent = '';
    band.append(K.h('span.kick', { text: 'Next — 下一章' }), K.h('b', { text: A.nextCh('tick') }), K.h('span.d', { text: A.nextCh('sub') }), K.h('span.go', { text: '版本紀錄 ›' }));
  });
  A.Versions = { list: () => VERS.slice() };
})();
