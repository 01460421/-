'use strict';
/* ---------- 版本紀錄（#versions）：台版從 1.0 到現在的每一個版本 ----------
   每一個版本一列：版本號、台版的版本名稱、在台版上線的日子、帶來的主線章節（連到那一章的展間）。
   最上面一條時間軸，把各版本的日子排在同一條線上；下一個版本（還沒上線的）放在最後，標出還有幾天。
   名稱與日期取自台版官網（re1999.movergames.com）的版本公告；推定的日期會標出來。
   這一頁不寫劇情，所以不會劇透。 */
(function () {
  const A = window.__A, K = A.K, { $, CH } = A;

  /* v：版本號；name：台版官網的版本名稱；date：台版上線的日子（台北時間）；
     ch：帶來的主線章節（對到 CH 的 c0…c14）；sp：特別篇、聯動劇情；tag：週年等標記；collab：聯動版本；
     bare：名稱不加「」；guess：日期是推定的（4.0 的公告只寫「12/17 版本更新後」）。
     日期是官網更新公告裡【維護時間】那一天（05:00–10:00）。台版沒有 2.9 的公告：2.7 之後是聯動版本 S01，接著是 2.8 和 3.0。 */
  const VERS = [
    { v: '1.0', name: '公測版本', bare: true, date: '2023-10-26', ch: [0, 1, 2, 3, 4], tag: '台版開服' },
    { v: '1.1', name: '雷米金盃失竊案', date: '2023-11-09' },
    { v: '1.2', name: '綠湖噩夢', date: '2023-12-07' },
    { v: '1.3', name: '行至摩盧旁卡', date: '2024-01-18' },
    { v: '1.4', name: '洞穴的囚徒', date: '2024-02-29', ch: [5], sp: '特別篇〈星〉' },
    { v: '1.5', name: '復興！烏盧魯運動會', date: '2024-04-18' },
    { v: '1.6', name: '朔日手記', date: '2024-05-30', tag: '半週年' },
    { v: '1.7', name: '今夜星光燦爛', date: '2024-07-11', ch: [6] },
    { v: '1.8', name: '再見，來亞什基', date: '2024-08-15' },
    { v: '1.9', name: '孤獨之歌', date: '2024-09-19', ch: [7], tag: '一週年', note: '主線 1.0 系列的終章' },
    { v: '2.0', name: '飛馳！明日之城', date: '2024-10-31' },
    { v: '2.1', name: '77號往事', date: '2024-12-05' },
    { v: '2.2', name: '憂鬱的熱帶', date: '2025-01-09', ch: [8] },
    { v: '2.3', name: '聖火紀行：東區黎明', date: '2025-02-20' },
    { v: '2.4', name: '地球上最後的夜晚', date: '2025-03-27' },
    { v: '2.5', name: '唐人街影話', date: '2025-04-24', tag: '1.5 週年' },
    { v: '2.6', name: '瘋癲與文明', date: '2025-05-29', ch: [9] },
    { v: '2.7', name: '1987宇宙組曲', date: '2025-07-03' },
    { v: 'S01', name: '《重返未來：1999》×《刺客教條》聯動版本', bare: true, date: '2025-08-07', collab: true, sp: '聯動劇情〈翡冷翠之春〉〈入雅典記〉' },
    { v: '2.8', name: '復樂園', date: '2025-09-19', ch: [10], tag: '二週年' },
    { v: '3.0', name: '行於漫漫長路上', date: '2025-10-30', ch: [11] },
    { v: '3.1', name: '長夜鳴笛', date: '2025-12-11' },
    { v: '3.2', name: '遷流的盛宴', date: '2026-01-20' },
    { v: '3.3', name: '遠征記', date: '2026-03-05', ch: [12] },
    { v: '3.4', name: '不老春', date: '2026-04-16', tag: '2.5 週年' },
    { v: '3.5', name: '《綠松石蛇俱樂部》', date: '2026-05-28' },
    { v: '3.6', name: '人們向何處去', date: '2026-07-02' },
    { v: 'S02', name: '《重返未來：1999》×《原子之心》聯動版本', bare: true, date: '2026-07-23', collab: true, sp: '聯動劇情〈聚合浪潮〉' },
    { v: '3.7', name: '他者的悲哀', date: '2026-08-13', ch: [13], tag: '三週年' },
    { v: '3.8', name: '世紀末尺度', date: '2026-09-24' },
    { v: '3.9', name: '重燃！流金之海', date: '2026-11-05' },
    { v: '4.0', name: '應門者', date: '2026-12-17', ch: [14], sp: '特別篇〈船喻〉' },
  ];

  const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const md = d => { const [y, m, dd] = d.split('-'); return y + '.' + m + '.' + dd; };
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const series = (v, prev) => /^S/.test(v) ? prev : v.split('.')[0];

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
    if (!c) return K.h('span.vs-ch-soon', { text: typeof NEXT_CH !== 'undefined' && n === NEXT_CH.n && NEXT_CH.zh ? '第' + NEXT_CH.no + '章〈' + NEXT_CH.zh + '〉' : '第 ' + n + ' 章' });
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
      add('line', { x1: x(v.date), x2: x(v.date), y1: v.ch ? 22 : v.collab ? 46 : 40, y2: 56, class: 'tk' + (v.ch ? ' ch' : '') + (v.collab ? ' co' : '') + (up ? ' up' : '') });
      if (v.ch) { const tx = add('text', { x: x(v.date), y: 16, class: 'chn' + (up ? ' up' : '') }); tx.textContent = v.ch.length > 1 ? '序–' + v.ch[v.ch.length - 1] : String(v.ch[0]); }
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
      K.h('div', K.h('span.lab', { text: '已上線的版本' }), K.h('b.mono', { text: String(live.length) }), K.h('span.vs-sp', { text: '其中 ' + live.filter(v => v.collab).length + ' 個是聯動版本' })),
      K.h('div', K.h('span.lab', { text: '開服至今' }), K.h('b.mono', { text: days(first.date, now) + ' 天' })),
      next ? K.h('div.nx', K.h('span.lab', { text: '下一個版本' }), K.h('b', { text: next.v + '「' + next.name + '」' }), K.h('span.mono', { text: md(next.date) + '　還有 ' + days(now, next.date) + ' 天' })) : null));
    const fig = K.h('figure.vs-fig', axis(list, now), K.h('figcaption.lab', { text: '長刻度：帶來主線章節的版本　·　圓點：今天' }));
    box.append(fig);
    requestAnimationFrame(() => { fig.scrollLeft = fig.scrollWidth; });   // 手機上時間軸可以左右捲，先停在最新的那一端
    // 依系列分段
    let cur = '';
    let tbl = null;
    list.forEach(v => {
      const s = series(v.v, cur);
      if (s !== cur) {
        cur = s;
        box.append(K.h('h3.vs-h', K.h('span.mono', { text: s + '.x' }), K.h('span', { text: '系列' })));
        tbl = K.h('ol.vs-list'); box.append(tbl);
      }
      const up = v.date > now;
      const row = K.h('li.vs-row' + (up ? '.up' : '') + (v.ch ? '.has-ch' : '') + (v.collab ? '.co' : ''),
        K.h('span.vs-v.mono', { text: v.v }),
        K.h('span.vs-n', K.h('span', { text: v.bare ? v.name : '「' + v.name + '」' }), v.tag ? K.h('i.vs-tag', { text: v.tag }) : null, v.collab ? K.h('i.vs-tag', { text: '聯動' }) : null),
        K.h('span.vs-d.mono', { text: md(v.date) + (v.guess ? '*' : '') + (up ? '　還有 ' + days(now, v.date) + ' 天' : '') }),
        K.h('span.vs-c', ...(v.ch || []).map(chLink), v.sp ? K.h('span.vs-sp', { text: v.sp }) : null, v.note ? K.h('span.vs-sp', { text: v.note }) : null, up && v.ch ? K.h('span.vs-sp', { text: '尚未抵達，本館不劇透' }) : null));
      tbl.append(row);
    });
    box.append(K.h('p.vs-note', { text: '名稱與日期取自台版官網（re1999.movergames.com）的版本公告，日期是更新維護的那一天；標 * 的日期是從公告推定的。台版沒有 2.9 的公告：2.7 之後是聯動版本 S01，接著是 2.8 和 3.0。章節連到本館的展間；還沒上線的章節只留名字。' }));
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
