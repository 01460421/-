// 手提箱的「明信片」：把隊伍、持有角色與心相畫成一張 PNG。
// 圖片從 GitHub 熱連結（都有 CORS），畫之前先等字型與所有圖片載入；某張圖載不到時畫成花紋方塊，不會讓整張失敗。
import { skinImg, eqIcon, artUrl } from './ui.js';
import { maxIns, capOf, maxRes } from './box.js';

const W = 1480, PAD = 48;
const C = { bg: '#f3eee2', paper: '#fbf8f0', ink: '#1b2422', mute: '#6c7672', line: '#d9cfb8', gold: '#a8721f', side: '#10201c', sideInk: '#e8e2d2' };
const AFC = { 星: '#5b6fd6', 木: '#3f8f4a', 岩: '#a46a2a', 獸: '#c2413b', 靈: '#8a5cc4', 智: '#2f8fa0' };
const SERIF = '"Noto Serif TC", "Songti TC", serif', SANS = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

function loadImg(src) {
  return new Promise(res => {
    if (!src) return res(null);
    const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
    const t = setTimeout(() => res(null), 12000);
    im.onload = () => { clearTimeout(t); res(im); }; im.onerror = () => { clearTimeout(t); res(null); };
    im.src = src;
  });
}
const headSrc = (h, c) => { const sk = h.skins[c ? c.s : 0] || h.skins[0]; return sk && sk.mid ? skinImg(sk.id, 'mid') : artUrl(h.n || '', 'icon'); };

function frame(g, x, y, w, h, color = C.line) {
  g.strokeStyle = color; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w - 1, h - 1);
  g.fillStyle = C.gold; const d = 5;
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { g.beginPath(); g.moveTo(cx, cy - d); g.lineTo(cx + d, cy); g.lineTo(cx, cy + d); g.lineTo(cx - d, cy); g.fill(); }
}
function drawImg(g, im, x, y, w, h, aff) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#e6dcc6'; g.fillRect(x, y, w, h);
  if (im) { const s = Math.max(w / im.width, h / im.height); g.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2, im.width * s, im.height * s); }
  else { g.strokeStyle = '#cdbf9f'; for (let k = -h; k < w; k += 10) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + h, y); g.stroke(); } }
  g.restore();
  if (aff) { g.fillStyle = AFC[aff] || C.mute; g.fillRect(x, y + h - 4, w, 4); }
}
function pill(g, x, y, text, bg, fg = '#fff') {
  g.font = `600 15px ${SANS}`; const w = g.measureText(text).width + 14;
  g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, 22, 11) : g.rect(x, y, w, 22); g.fill();
  g.fillStyle = fg; g.textBaseline = 'middle'; g.fillText(text, x + 7, y + 11.5); g.textBaseline = 'alphabetic';
  return w;
}
function fit(g, text, max) { if (g.measureText(text).width <= max) return text; let t = text; while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }

/**
 * scope: 'teams' | 'pool' | 'both'。回傳 Blob。
 * 只畫有角色的隊伍；Pool 畫持有角色與心相。
 */
export async function drawCard({ G, R, p, scope, now = Date.now() }) {
  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) { /* 無 */ } }
  const teams = scope !== 'pool' ? p.teams.filter(t => t.m.some(m => m.c)) : [];
  const chars = scope !== 'teams' ? R.filter(x => p.ch[x.n]) : [];
  const eqs = scope !== 'teams' ? Object.keys(p.eq).map(id => G.EQ[id]).filter(Boolean).sort((a, b) => b.rare - a.rare || a.id - b.id) : [];
  // 預先載入所有圖
  const need = new Map();
  teams.forEach(t => t.m.forEach(m => { if (m.c) { const h = G.heroes[m.c]; need.set('h:' + m.c, headSrc({ ...h, n: m.c }, p.ch[m.c])); } [m.e, m.e2].forEach(e => { if (e && G.EQ[e]) need.set('e:' + e, eqIcon(G.EQ[e])); }); }));
  chars.forEach(x => need.set('h:' + x.n, headSrc({ ...x.h, n: x.n }, p.ch[x.n])));
  eqs.forEach(e => need.set('e:' + e.id, eqIcon(e)));
  const imgs = {}; await Promise.all([...need].map(async ([k, src]) => { imgs[k] = await loadImg(src); }));

  // 版面高度
  const HEAD = 150, FOOT = 70, GAP = 36;
  const teamH = 250, cell = 124, cols = Math.floor((W - PAD * 2 + 12) / (cell + 12));
  const charRows = Math.ceil(chars.length / cols), eqCell = 92, eqCols = Math.floor((W - PAD * 2 + 10) / (eqCell + 10)), eqRows = Math.ceil(eqs.length / eqCols);
  let H = HEAD + GAP;
  if (teams.length) H += 40 + teams.length * (teamH + 18) + GAP;
  if (chars.length) H += 40 + charRows * (cell + 62) + GAP;
  if (eqs.length) H += 40 + eqRows * (eqCell + 20) + GAP;
  const emptyAll = !teams.length && !chars.length && !eqs.length;
  if (emptyAll) H += 260;
  H += FOOT;

  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  // 頁首：深綠底、金色雙線、標題與 ID
  g.fillStyle = C.side; g.fillRect(0, 0, W, HEAD);
  g.strokeStyle = C.gold; g.lineWidth = 1; g.strokeRect(14.5, 14.5, W - 29, HEAD - 29); g.strokeRect(20.5, 20.5, W - 41, HEAD - 41);
  g.fillStyle = C.gold; g.font = `600 18px ${SERIF}`; g.textBaseline = 'middle';
  g.fillText('REVERSE : 1999', PAD, 62);
  g.fillStyle = C.sideInk; g.font = `700 34px ${SERIF}`; g.fillText('司辰的手提箱', PAD, 100);
  if (p.id) { g.font = `700 30px ${SERIF}`; g.textAlign = 'center'; g.fillStyle = '#f0d9a0'; g.fillText(p.id, W / 2, 82); g.textAlign = 'left'; }
  g.textAlign = 'right'; g.fillStyle = C.sideInk; g.font = `500 17px ${SANS}`;
  const d = new Date(now + 8 * 3600e3);
  g.fillText(`${d.getUTCFullYear()}/${d.getUTCMonth() + 1}/${d.getUTCDate()}`, W - PAD, 62);
  g.fillText(`角色 ${Object.keys(p.ch).length}・心相 ${Object.keys(p.eq).length}`, W - PAD, 100);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let y = HEAD + GAP;
  const title = t => { g.fillStyle = C.gold; g.font = `700 22px ${SERIF}`; g.fillText('◆ ' + t, PAD, y + 22); g.fillStyle = C.line; g.fillRect(PAD + g.measureText('◆ ' + t).width + 16, y + 14, W - PAD * 2 - g.measureText('◆ ' + t).width - 16, 1); y += 40; };

  if (teams.length) {
    title('編隊');
    for (const t of teams) {
      g.fillStyle = C.paper; g.fillRect(PAD, y, W - PAD * 2, teamH); frame(g, PAD, y, W - PAD * 2, teamH);
      g.fillStyle = C.ink; g.font = `700 22px ${SERIF}`; g.fillText(t.n || '隊伍', PAD + 20, y + 36);
      const sw = (W - PAD * 2 - 40) / 4;
      t.m.forEach((m, k) => {
        const x = PAD + 20 + k * sw, yy = y + 70;
        g.fillStyle = C.mute; g.font = `500 14px ${SANS}`; g.fillText(k < 3 ? `位置 ${k + 1}` : '替補', x, yy - 4);
        if (!m.c) { g.strokeStyle = C.line; g.setLineDash([5, 5]); g.strokeRect(x + .5, yy + 6.5, 120, 120); g.setLineDash([]); return; }
        const h = G.heroes[m.c], c = p.ch[m.c];
        drawImg(g, imgs['h:' + m.c], x, yy + 6, 120, 120, h.aff);
        if (c && c.p) { pill(g, x + 4, yy + 10, '塑' + c.p, 'rgba(16,32,28,.82)'); }
        g.fillStyle = C.ink; g.font = `700 20px ${SERIF}`; g.fillText(fit(g, m.c, sw - 140), x + 132, yy + 30);
        g.font = `500 15px ${SANS}`; g.fillStyle = C.mute;
        if (c) { g.fillText(`Lv.${c.lv}　洞悉 ${c.i}`, x + 132, yy + 56); g.fillText(`共鳴 ${c.r}`, x + 132, yy + 78); }
        else g.fillText('未持有', x + 132, yy + 56);
        const es = [m.e, m.e2].filter(e => e && G.EQ[e]);
        es.forEach((e, j) => { drawImg(g, imgs['e:' + e], x + 132 + j * 52, yy + 90, 46, 46); });
        if (es.length === 1) { g.fillStyle = C.ink; g.font = `500 14px ${SANS}`; g.fillText(fit(g, G.EQ[es[0]].name + (p.eq[es[0]] > 1 ? ` ${p.eq[es[0]]}階` : ''), sw - 190), x + 184, yy + 118); }
      });
      y += teamH + 18;
    }
    y += GAP - 18;
  }
  if (chars.length) {
    title(`持有角色`);
    chars.forEach((x, k) => {
      const cx = PAD + (k % cols) * (cell + 12), cy = y + Math.floor(k / cols) * (cell + 62);
      const c = p.ch[x.n];
      drawImg(g, imgs['h:' + x.n], cx, cy, cell, cell, x.a);
      if (c.p) pill(g, cx + 4, cy + 4, '塑' + c.p, 'rgba(16,32,28,.82)');
      if (c.i === maxIns(x.h) && c.lv === capOf(x.h, c.i) && c.r === maxRes(x.h)) pill(g, cx + cell - 34, cy + 4, '滿', C.gold);
      g.fillStyle = C.ink; g.font = `600 16px ${SANS}`; g.fillText(fit(g, x.n, cell), cx, cy + cell + 22);
      g.fillStyle = C.mute; g.font = `500 13px ${SANS}`; g.fillText(`Lv.${c.lv}・洞${c.i}・鳴${c.r}`, cx, cy + cell + 42);
    });
    y += charRows * (cell + 62) + GAP;
  }
  if (eqs.length) {
    title('持有心相');
    eqs.forEach((e, k) => {
      const cx = PAD + (k % eqCols) * (eqCell + 10), cy = y + Math.floor(k / eqCols) * (eqCell + 20);
      drawImg(g, imgs['e:' + e.id], cx, cy, eqCell, eqCell);
      if (p.eq[e.id] > 1) { g.fillStyle = 'rgba(16,32,28,.82)'; g.fillRect(cx + eqCell - 26, cy + eqCell - 26, 26, 26); g.fillStyle = '#f0d9a0'; g.font = `700 17px ${SANS}`; g.textAlign = 'center'; g.fillText(String(p.eq[e.id]), cx + eqCell - 13, cy + eqCell - 7); g.textAlign = 'left'; }
    });
    y += eqRows * (eqCell + 20) + GAP;
  }
  if (emptyAll) {
    g.fillStyle = C.mute; g.textAlign = 'center'; g.font = `700 26px ${SERIF}`; g.fillText('手提箱還是空的', W / 2, y + 110);
    g.font = `500 17px ${SANS}`; g.fillText('先到「我的手提箱」點選持有的角色與心相，或在「編隊室」排一支隊伍。', W / 2, y + 150); g.textAlign = 'left';
    y += 260;
  }
  // 頁尾
  g.fillStyle = C.line; g.fillRect(PAD, H - FOOT + 10, W - PAD * 2, 1);
  g.fillStyle = C.mute; g.font = `500 14px ${SANS}`;
  g.fillText('r1999-vertin-center.vercel.app　非官方玩家工具；遊戲素材版權屬於深藍互動（Bluepoch）', PAD, H - FOOT + 40);
  return await new Promise((res, rej) => { try { cv.toBlob(b => b ? res(b) : rej(new Error('畫布無法輸出（圖片來源沒有允許跨網域）')), 'image/png'); } catch (e) { rej(e); } });
}
