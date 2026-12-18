// 健康檢查：官網公告清單連得上嗎、多快、最新幾則是什麼。只接受 GET／HEAD，結果快取 5 分鐘。
const { parse } = require('./news.js');
const VERSION = '0.1.0';
module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.setHeader('Allow', 'GET, HEAD'); return res.status(405).json({ error: 'method not allowed' }); }
  const t0 = Date.now(); let upstream = { ok: false }, latest = [];
  try {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch('https://re1999.movergames.com/news.html', { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; fan-center)' } });
    clearTimeout(tm);
    if (r.ok) { latest = parse(await r.text()); upstream = { ok: true, ms: Date.now() - t0, items: latest.length }; }
    else upstream = { ok: false, status: r.status };
  } catch (e) { upstream = { ok: false, error: 'unreachable' }; }
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  return res.status(200).json({ version: VERSION, time: new Date().toISOString(), upstream, latest: latest.slice(0, 20) });
};
