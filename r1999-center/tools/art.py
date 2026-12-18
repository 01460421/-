"""從 GitHub 上的社群工具站 Kornblume（windbow27/kornblume）取角色圖的編號對照。

只存「台版角色名 → 遊戲角色編號」這張表（js/lib/artmap.js），圖片本身不進 repo，
瀏覽時從 Kornblume 的 GitHub Pages 站（windbow27.github.io/kornblume）載入。用法：python3 tools/art.py [commit]
"""
import json, re, sys, urllib.request, os

SHA = sys.argv[1] if len(sys.argv) > 1 else '7528d5a96e1cb0ea73f422518b11818ed2053c53'
BASE = f'https://raw.githubusercontent.com/windbow27/kornblume/{SHA}'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
get = lambda p: json.load(urllib.request.urlopen(BASE + p, timeout=60))

arcs = get('/public/data/arcanists.json')
tw = get('/lang/static/arcanists/zh-TW.json')
slug = lambda n: re.sub(r'[^a-z0-9é]+', '-', n.lower().replace("'", '').replace('.', '')).strip('-')
by_slug = {slug(a['Name']): a['Id'] for a in arcs}
by_name = {a['Name']: a['Id'] for a in arcs}
inv = {v: k for k, v in tw.items()}
# 台版官方譯名和 Kornblume 的繁中寫法不同、或 Kornblume 沒收繁中名的角色
ALIAS = {'琺瑯眼': 'coppélia', '納西瑟斯': 'Narcissus', '狩勳女巫紅弩箭': 'Huntsworn Lilya', '埃齊歐': 'Ezio Auditore',
         '烏爾里希': 'Ulrich', '亞歷克西歐斯': 'Alexios', '格林杜爾': 'Glyndŵr'}

chars = json.load(open(os.path.join(ROOT, 'data/chars.json'), encoding='utf-8'))
chars = chars.get('chars', chars) if isinstance(chars, dict) else chars
out, miss = {}, []
for c in chars:
    n = c['n']
    k = ALIAS.get(n) or inv.get(n)
    i = by_name.get(k) or by_slug.get(k) if k else None
    if i: out[n] = i
    else: miss.append(n)
js = ('// 由 tools/art.py 產生：台版角色名 → 遊戲角色編號（圖片來自 GitHub windbow27/kornblume 的 GitHub Pages 站）\n'
      f"export const ART_SHA = '{SHA}';\nexport const ART_ID = {json.dumps(out, ensure_ascii=False, sort_keys=True)};\n")
open(os.path.join(ROOT, 'js/lib/artmap.js'), 'w', encoding='utf-8').write(js)
print(f'{len(out)} 位有圖，{len(miss)} 位沒有：', '、'.join(miss))
