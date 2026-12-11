// 兌換碼：讀巴哈姆特《重返未來：1999》板的兌換碼集中串第一樓，拆出台服、日服、國際服三張表。
// 只回傳碼、更新日、期限說明與出處；結果在 Vercel 的邊緣快取 1 小時，不會頻繁打擾來源。
const THREAD = 'https://forum.gamer.com.tw/C.php?bsn=75028&snA=2034';

const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const text = s => unesc(s.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);

const SERVER = [[/台/, 'tw'], [/日/, 'jp'], [/國際|国际|global/i, 'gl']];

function parse(html) {
  const i = html.indexOf('c-article__content');
  if (i < 0) return { servers: {}, tested: '', updated: '' };
  const body = html.slice(i, i + 80000);
  const end = body.indexOf('</article>');
  const post = end > 0 ? body.slice(0, end) : body;
  const out = {};
  const tables = post.match(/<table[\s\S]*?<\/table>/gi) || [];
  for (const t of tables) {
    const rows = (t.match(/<tr[\s\S]*?<\/tr>/gi) || []).map(r => (r.match(/<td[\s\S]*?<\/td>/gi) || []).map(text));
    if (!rows.length) continue;
    const title = (rows[0][0] || []).join('');
    const hit = SERVER.find(([re]) => re.test(title));
    if (!hit) continue;
    const list = [];
    for (const cells of rows.slice(1)) {
      const code = (cells[0] || []).join(' ').trim();
      if (!code || code === '' || /^(更新日|兌換期限)$/.test(code) || code.length > 40) continue;
      const date = (cells[1] || []).join(' ').trim();
      const lim = (cells[2] || []).join(' ').trim();
      list.push({ code, date: /^\d{1,2}\/\d{1,2}$/.test(date) ? date : '', note: lim.slice(0, 80) });
    }
    out[hit[1]] = list.slice(0, 60);
  }
  const plain = text(post).join('\n');
  const tested = (plain.match(/最終測試日[：:]\s*(\d{1,2}\/\d{1,2})/) || [])[1] || '';
  const updated = (unesc(html).match(/兌換碼集中串\(更新日：([^)]{1,40})\)/) || [])[1] || '';
  return { servers: out, tested, updated };
}

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'method not allowed' });
  }
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 9000);
    const r = await fetch(THREAD, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; fan-site)', 'accept-language': 'zh-TW' } });
    clearTimeout(t);
    if (!r.ok) throw new Error('upstream ' + r.status);
    const data = parse(await r.text());
    if (!Object.keys(data.servers).length) throw new Error('no tables');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ fetched: new Date().toISOString(), source: THREAD, ...data });
  } catch (e) {
    // 讀不到來源：回傳建置時存下的快照（data/codes.json），並標明是快照。
    try {
      const snap = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'codes.json'), 'utf8'));
      res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=86400');
      return res.status(200).json({ ...snap, snapshot: true });
    } catch (e2) {
      res.setHeader('Cache-Control', 'public, s-maxage=300');
      return res.status(502).json({ error: 'upstream unavailable', source: THREAD, servers: {} });
    }
  }
};
module.exports.parse = parse;
module.exports.THREAD = THREAD;
