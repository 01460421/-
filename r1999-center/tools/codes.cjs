// 兌換碼快照：直接讀巴哈姆特兌換碼集中串，寫成 data/codes.json。
// 線上的 /api/codes 讀不到來源時（例如來源擋雲端主機），就改回傳這份快照。用法：node tools/codes.cjs
const fs = require('fs'), path = require('path');
const { parse, THREAD } = require('../api/codes.js');
(async () => {
  const r = await fetch(THREAD, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; fan-site)', 'accept-language': 'zh-TW' } });
  if (!r.ok) throw new Error('upstream ' + r.status);
  const d = parse(await r.text());
  if (!Object.keys(d.servers).length) throw new Error('沒有解析到任何表格');
  const out = { fetched: new Date().toISOString(), source: THREAD, snapshot: true, ...d };
  fs.writeFileSync(path.join(__dirname, '..', 'data', 'codes.json'), JSON.stringify(out));
  console.log('codes.json', Object.entries(d.servers).map(([k, v]) => k + ':' + v.length).join(' '), d.updated);
})().catch(e => { console.error(e.message); process.exit(1); });
