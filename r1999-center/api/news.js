// 向台版官網取最新的公告清單，給首頁標出「本站還沒整理進來」的新公告。
// 只回傳標題、日期、類別與網址；結果在 Vercel 的邊緣快取 30 分鐘。
const LIST = 'https://re1999.movergames.com/news.html';

const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const strip = s => unesc(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

function parse(html) {
  const items = [];
  const re = /<a[^>]*class="[^"]*news-item[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
  let m;
  while ((m = re.exec(html)) && items.length < 40) {
    const tag = m[0].slice(0, m[0].indexOf('>') + 1);
    const href = (tag.match(/href="([^"]+)"/) || [])[1] || '';
    const slug = (href.match(/page\/(new_[A-Za-z0-9]+)\.html/) || [])[1];
    if (!slug) continue;
    const title = unesc((tag.match(/title="([^"]*)"/) || [])[1] || '') || strip((m[1].match(/class="[^"]*news-title[^"]*"[^>]*>([\s\S]*?)<\//) || [])[1] || '');
    const kind = strip((m[1].match(/class="[^"]*news-type[^"]*"[^>]*>([\s\S]*?)<\//) || [])[1] || '');
    const date = strip((m[1].match(/class="[^"]*news-time[^"]*"[^>]*>([\s\S]*?)<\//) || [])[1] || '').replace(/[./]/g, '-');
    items.push({ slug, title: title.slice(0, 200), kind: kind.slice(0, 10), date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '' });
  }
  return items;
}

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'method not allowed' });
  }
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(LIST, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; fan-board)' } });
    clearTimeout(t);
    if (!r.ok) throw new Error('upstream ' + r.status);
    const items = parse(await r.text());
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    return res.status(200).json({ fetched: new Date().toISOString(), items });
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=120');
    return res.status(502).json({ error: 'upstream unavailable', items: [] });
  }
};
module.exports.parse = parse;
