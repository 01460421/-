// 角色詳情：仿遊戲角色介面的分頁——總覽、技能、養成、檔案、衣著、卡池。
import { status, fmtSpan, ymd, DAY } from '../lib/time.js';
import { esc, enc, aff, stars, chip, verLink, stTag, evRow, sec, pic, artUrl, affLogo, skinImg, sigImg, itemIcon, eqIcon, rareStars, skillText, tabs, empty } from '../lib/ui.js';
import { charStats } from './chars.js';
import { outfitTable } from './outfits.js';

const fmtN = n => n >= 10000 ? (n / 10000).toFixed(n % 10000 ? 1 : 0) + ' 萬' : String(n);
export const matCell = m => `<${m.g ? `a href="#/i/${m.g}"` : 'span'} class="mat r${m.r}" title="${esc(m.n)} ×${m.q}"><img src="${itemIcon(m.i)}" alt="" loading="lazy" decoding="async"><b>${fmtN(m.q)}</b><i>${esc(m.n)}</i></${m.g ? 'a' : 'span'}>`;
export function sumMats(rows) {
  const t = {};
  rows.forEach(r => r.m.forEach(m => { (t[m.n] = t[m.n] || { ...m, q: 0 }).q += m.q; }));
  return Object.values(t).sort((a, b) => (a.n === '利齒子兒') - (b.n === '利齒子兒') || b.r - a.r || b.q - a.q);
}
const para = s => esc(s).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

function overview(D, c, h, G, now, ctx) {
  const { bs, leads } = ctx.st;
  const newIn = D.vers.find(v => v.new && v.new.chars.some(x => x[1] === c.n));
  const lastLead = leads[leads.length - 1];
  const gaps = leads.map(b => b.sp && b.sp.s).filter(Boolean), gapDays = gaps.slice(1).map((t, i) => Math.round((t - gaps[i]) / DAY));
  const rec = h ? h.rec.map(id => G.EQ[id]).filter(Boolean) : [];
  const prof = h && h.prof ? h.prof.split('\n').map(l => l.split('：')).filter(x => x.length > 1) : [];
  return `<div class="char-ov">
  <div class="card"><dl class="dl">
    ${h ? `<dt>英文名</dt><dd>${esc(h.en)}</dd><dt>創傷類型</dt><dd><span class="dmg ${h.dmg.startsWith('現實') ? 'real' : 'ment'}">${esc(h.dmg)}</span></dd>${h.birthday ? `<dt>生日</dt><dd>${esc(h.birthday)}</dd>` : ''}${h.gender ? `<dt>性別</dt><dd>${esc(h.gender)}</dd>` : ''}${h.tag ? `<dt>定位</dt><dd>${h.tag.split(/[|｜]/).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</dd>` : ''}` : ''}
    <dt>台版登場</dt><dd>${verLink(D, c.first)}　${ymd(D.VER[c.first].date)}<span class="muted small">${c.how === 'launch' ? '（公測就有）' : newIn ? '（維護公告的新增角色）' : '（第一次出現在卡池）'}</span></dd>
    <dt>限時卡池</dt><dd>${bs.length ? `主打 ${leads.length} 次、同池 ${bs.length - leads.length} 次` : '沒有上過限時卡池'}</dd>
    ${lastLead && lastLead.sp ? `<dt>上次主打</dt><dd>${Math.floor((now - lastLead.sp.s) / DAY)} 天前（${esc(lastLead.e.name)}）${gapDays.length ? `<span class="muted small">　歷次間隔 ${gapDays.join('、')} 天</span>` : ''}</dd>` : ''}
  </dl></div>
  ${prof.length ? `<div class="card exhibit"><h3>展品資訊</h3><dl class="dl">${prof.map(([k, ...v]) => `<dt>${esc(k)}</dt><dd>${esc(v.join('：'))}</dd>`).join('')}</dl></div>` : ''}
  </div>
  ${rec.length ? sec('推薦心相', `<div class="eq-row">${rec.map(e => eqCard(e)).join('')}</div>`, '遊戲內的推薦') : ''}
  ${h && h.skills.length ? sec('技能一覽', `<div class="sk-mini">${h.skills.map(s => `<a href="#/c/${enc(c.n)}?tab=skill" class="${s.kind === '至終的儀式' ? 'ult' : ''}"><small>${esc(s.kind)}</small><b>${esc(s.name)}</b></a>`).join('')}</div>`) : ''}`;
}
export const eqCard = e => `<a class="eq r${e.rare}" href="#/p/${e.id}"><img src="${eqIcon(e)}" alt="" loading="lazy" decoding="async"><span><b>${esc(e.name)}</b>${rareStars(e.rare)}<small>${esc(e.skill)}</small></span></a>`;

function skills(h) {
  if (!h || !h.skills.length) return empty('還沒有這位角色的技能資料');
  return `<div class="skills">${h.skills.map((s, i) => `<article class="skill${s.kind === '至終的儀式' ? ' ult' : ''}">
  <header><span class="sk-no" data-n="${s.kind === '至終的儀式' ? '終' : ['Ⅰ', 'Ⅱ', 'Ⅲ'][i] || i + 1}"></span><div><small>${esc(s.kind)}</small><h3>${esc(s.name)}</h3></div></header>
  <p class="sk-d">${skillText(s.desc)}</p>
  ${s.low && s.low !== s.desc ? `<details><summary>一階的效果</summary><p class="sk-d">${skillText(s.low)}</p></details>` : ''}
  ${s.art ? `<p class="sk-art">${esc(s.art)}</p>` : ''}
</article>`).join('')}</div><p class="muted small">技能文字來自遊戲資料，${h.skills.some(s => s.low) ? '主文是三階（最高）效果，展開可看一階。' : ''}用 OpenCC 從簡體轉成繁體，用詞可能和台版不完全一樣。</p>`;
}

function growth(h) {
  if (!h || !h.insight.length) return empty('還沒有這位角色的養成材料資料');
  const ins = h.insight, res = h.reson;
  const tbl = (rows, lbl) => `<div class="mat-tbl">${rows.map(r => `<div class="mat-row"><span class="lv">${lbl}${r.lv}</span><div class="mats">${r.m.map(matCell).join('')}</div></div>`).join('')}</div>`;
  return `${sec('洞悉', tbl(ins, '洞悉 '), '一到三階')}
  <div class="card mat-sum"><h3>洞悉全部完成，總共需要</h3><div class="mats">${sumMats(ins).map(matCell).join('')}</div></div>
  ${res.length ? sec('共鳴', tbl(res, '共鳴 '), `共 ${res.length} 級`) + `<div class="card mat-sum"><h3>共鳴升到 ${res[res.length - 1].lv} 級，總共需要</h3><div class="mats">${sumMats(res).map(matCell).join('')}</div></div>` : ''}
  <p class="muted small">材料資料來自 Kornblume。要一次算多位角色，請用<a href="#/materials">養成規劃</a>。</p>`;
}

const STATS = [['hp', '生命'], ['atk', '攻擊'], ['def', '現實防禦'], ['mdef', '精神防禦'], ['technic', '暴擊技巧'], ['cri', '暴擊率', 1], ['cri_dmg', '暴擊創傷', 1], ['cri_def', '暴擊防禦', 1], ['recri', '抗暴率', 1], ['add_dmg', '創傷加成', 1], ['drop_dmg', '受創減免', 1]];
const INS = ['洞悉 0', '洞悉 I', '洞悉 II', '洞悉 III'];
function stats(h) {
  if (!h || !h.stats || !h.stats.length) return empty('還沒有這位角色的屬性資料');
  const cols = STATS.filter(([k]) => h.stats.some(r => r[k]));
  const top = h.stats[h.stats.length - 1];
  const v = (r, k, pc) => pc ? (r[k] / 10).toFixed(1) + '%' : r[k].toLocaleString();
  return `<div class="stat-top">${cols.map(([k, n, pc]) => `<div><small>${n}</small><b>${v(top, k, pc)}</b></div>`).join('')}</div>
<p class="muted small">上面是${INS[top.ins]}・${top.lv} 級（滿級）的基礎屬性，不含心相、共鳴與狂想。</p>
${sec('各階段的基礎屬性', `<div class="tbl"><table><thead><tr><th>階段</th>${cols.map(([, n]) => `<th class="num">${n}</th>`).join('')}</tr></thead><tbody>${h.stats.map(r => `<tr><td class="nowrap">${INS[r.ins]}・${r.lv} 級</td>${cols.map(([k, , pc]) => `<td class="num">${v(r, k, pc)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)}`;
}
function voice(c, V) {
  const L = (V || {})[c.n] || [];
  if (!L.length) return empty('還沒有這位角色的語音文字');
  const grp = ['互動', '戰鬥', '其他'].filter(g => L.some(x => x.g === g));
  return grp.map(g => sec(g + '語音', `<div class="voice">${L.filter(x => x.g === g).map(x => `<div class="vl"><span class="vt">${esc(x.t)}${x.u ? `<small>信賴 ${x.u}%</small>` : ''}</span><p>${esc(x.x).replace(/\n/g, '<br>')}</p></div>`).join('')}</div>`, L.filter(x => x.g === g).length + ' 句')).join('') + '<p class="muted small">語音文字取自遊戲資料（國服簡中，以 OpenCC 轉成繁體），台版的翻譯可能不同。</p>';
}
function files(h) {
  if (!h) return empty('還沒有這位角色的檔案');
  const items = Object.values(h.items || {}).flat();
  return `${h.stories.length ? sec('角色故事', `<div class="story">${h.stories.map((s, i) => `<details${i ? '' : ' open'}><summary><span class="sn">${String(i + 1).padStart(2, '0')}</span>${esc(s.t)}</summary><div class="prose">${para(s.x)}</div></details>`).join('')}</div>`) : ''}
  ${items.length ? sec('隨身物品', `<div class="items">${items.map(x => `<div class="card it"><h3>${esc(x.t)}</h3><p>${esc(x.x)}</p></div>`).join('')}</div>`) : ''}`;
}

function wardrobe(D, c, h) {
  const ofs = D.outfits.filter(o => o.char === c.n);
  const sk = h ? h.skins.filter(s => s.img) : [];
  return `${sk.length ? `<div class="skins">${sk.map(s => `<figure class="skin${s.bg ? ' has-bg' : ''}">${s.bg ? `<img class="sbg" src="${skinImg(s.id, 'bg')}" alt="" loading="lazy" decoding="async">` : ''}<img class="sfg" src="${skinImg(s.id)}" alt="${esc(c.n)}・${esc(s.name)}" loading="lazy" decoding="async"><figcaption><b>${esc(s.name)}</b><small>${esc(s.des)}</small></figcaption></figure>`).join('')}</div><p class="muted small">卡面與背景來自 GitHub 上的拆包素材庫（Reverse-1999-CN-Asset）。<a href="#/gallery?c=${enc(c.n)}">在美術館看大圖</a></p>` : ''}
  ${ofs.length ? sec('台版上架紀錄', outfitTable(D, ofs)) : ''}
  ${!sk.length && !ofs.length ? empty('還沒有這位角色的衣著資料') : ''}`;
}

function banners(D, c, now, st) {
  const { bs, leads } = st;
  let arts = (leads.length ? leads : bs).filter(b => b.e.img).slice().reverse();
  const evs = D.events.filter(e => !['banner', 'outfit', 'shop'].includes(e.kind) && (e.name.startsWith(c.n + '·') || e.name.startsWith(c.n + '・') || (e.pick || []).includes(c.n) || (e.boost || []).includes(c.n)));
  return `${bs.length ? sec('卡池紀錄', `<ol class="tl">${bs.slice().reverse().map(b => `<li class="${b.lead ? 'lead' : ''}"><a href="#/e/${enc(b.e.id)}"><b>${esc(b.e.name)}</b></a> <span class="tag k-banner">${esc(b.e.btype)}</span> ${stTag(status(b.sp, now))}<div class="when">${verLink(D, b.e.ver)}・${esc(fmtSpan(b.sp && b.sp.raw, true))}</div><div class="chs">${(b.e.chars || []).filter(x => x.n !== c.n).map(x => chip(D, x.n, '', x.r)).join('')}</div></li>`).join('')}</ol>`, '實心圓點＝主打') : empty('沒有上過限時卡池')}
  ${arts.length ? sec('歷次卡池宣傳圖', `<div class="gallery">${arts.map(b => `<a href="#/e/${enc(b.e.id)}">${pic(b.e.img, b.e.name)}<span class="small">${esc(b.e.ver)}・${esc(b.e.name)}</span></a>`).join('')}</div>`, arts.length + ' 張') : ''}
  ${evs.length ? sec('相關活動', `<div class="list">${evs.map(e => evRow(D, e, now)).join('')}</div>`) : ''}`;
}

export default {
  game: true,
  needs: r => r.q.get('tab') === 'voice' ? ['voice'] : [],
  render({ D, G, X, arg, q, now, store }) {
    const c = D.CHR[arg];
    if (!c) return '';
    const h = G.heroes[c.n], st = charStats(D, c), fav = store.isFav('c', c.n);
    const tab = q.get('tab') || 'ov', A = c.a ? c.a[0] : 'x';
    const T = [['ov', '總覽'], ['stat', '屬性'], ['skill', '技能'], ['grow', '養成'], ['file', '檔案'], ['voice', '語音'], ['skin', '衣著', h ? h.skins.length : null], ['pool', '卡池', st.bs.length || null]];
    const body = tab === 'skill' ? skills(h) : tab === 'grow' ? growth(h) : tab === 'file' ? files(h) : tab === 'stat' ? stats(h) : tab === 'voice' ? voice(c, X.voice) : tab === 'skin' ? wardrobe(D, c, h) : tab === 'pool' ? banners(D, c, now, st) : overview(D, c, h, G, now, { st });
    return `<div class="crumb small"><a href="#/chars">角色圖鑑</a></div>
<section class="char-hero a-${A}${tab === 'ov' ? '' : ' compact'}">${h && h.sig ? `<img class="sig" src="${sigImg(h.sig)}" alt="" decoding="async">` : ''}
  ${artUrl(c.n, 'i2') ? `<figure class="lihui"><img src="${artUrl(c.n, 'i2')}" alt="${esc(c.n)}的立繪" decoding="async" fetchpriority="high"></figure>` : '<div class="lihui ph"></div>'}
  <header class="page-h"><div>
    <h1>${esc(c.n)}</h1>${h ? `<p class="en">${esc(h.en)}</p>` : ''}
    <p class="ch-meta">${stars(c.r)}${c.a ? `<span class="ch-aff">${affLogo(c.a) ? `<img src="${affLogo(c.a)}" alt="" decoding="async">` : aff(c.a, true)}${esc(c.a)}靈感</span>` : ''}${h ? `<span class="dmg ${h.dmg.startsWith('現實') ? 'real' : 'ment'}">${esc(h.dmg)}</span>` : ''}</p>
    <p class="meta">${c.ltd ? '<span class="tag ltd">限定</span>' : ''}${c.pool ? '<span class="tag">常駐池</span>' : ''}<button class="star" type="button" data-fav="c:${esc(c.n)}" aria-pressed="${fav}" aria-label="收藏">${fav ? '★' : '☆'}</button></p>
  </div></header>
</section>
${tabs(T, tab)}
<div class="tab-body">${body}</div>`;
  },
};
