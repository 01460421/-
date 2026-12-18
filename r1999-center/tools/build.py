#!/usr/bin/env python3
"""把 tools/cache/posts.json（fetch.py 抓的官網公告）整理成網站用的資料：data/*.json。

整理出來的是「事實」：標題、日期、時間、條件、獎勵清單、角色與靈感、價格；
說明文字只留第一句當摘要，全文請看官網原公告（每一筆都附連結）。
只用標準函式庫：python3 tools/build.py
"""
import json, os, re, sys, html as H, datetime as DT
from collections import OrderedDict, defaultdict

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('OUT_DIR') or os.path.join(os.path.dirname(ROOT), 'data')
SITE = 'https://re1999.movergames.com/page/'
AFF = '星木岩獸靈智'
TW = DT.timezone(DT.timedelta(hours=8))
ALIAS = {'伊索德': '伊索爾德'}  # 公告裡的錯字


# ---------- 文字 ----------
def lines(html):
    c = re.sub(r'<(br|/p|/li|/tr|/h\d|/div)[^>]*>', '\n', html)
    c = re.sub(r'<img[^>]*?src="([^"]+)"[^>]*>', lambda m: '\n[圖]' + m.group(1).replace('http://', 'https://') + '\n', c)
    c = re.sub(r'<img[^>]*>', '\n[圖]\n', c)
    c = re.sub(r'<td[^>]*>', ' ', c)
    c = re.sub(r'<[^>]+>', '', c)
    c = H.unescape(c).replace('\xa0', ' ').replace('　', ' ')
    return [re.sub(r'\s+', ' ', l).strip() for l in c.split('\n') if l.strip()]


def first_sentence(s, n=64):
    s = re.sub(r'^[※\s]+', '', s or '').strip()
    depth, cut = 0, None
    for i, ch in enumerate(s):  # 引號裡的「！」不算句尾
        if ch in '「『《（(': depth += 1
        elif ch in '」』》）)': depth = max(0, depth - 1)
        elif ch in '。！？' and depth == 0: cut = i + 1; break
    s = s[:cut] if cut else s
    return s if len(s) <= n else s[:n - 1] + '…'


def split_list(s):
    s = re.sub(r'等。?$', '', (s or '').strip().rstrip('。'))
    return [x.strip() for x in re.split(r'[、，,]|(?<!\d)\s(?=\S)', s) if x.strip()] if s else []


# ---------- 版本 ----------
def ver_of(title):
    if '原子之心' in title: return 'S02'
    if '刺客教條' in title or re.search(r'(?<![A-Za-z0-9])S01(?!\d)', title): return 'S01'
    if re.search(r'(?<![A-Za-z0-9])S02(?!\d)', title): return 'S02'
    if '公測' in title: return '1.0'
    for rx in (r'(?<![\d.])(\d\.\d)\s*(?:版本)?\s*[「【]', r'(?<![\d.])(\d\.\d)\s*(?:版本|製作組|制作组)', r'(?<![\d.])(\d\.\d)(?![\d.]|週年)'):
        m = re.search(rx, title)
        if m: return m.group(1)
    return None


def ver_name(title):
    m = re.search(r'\d\.\d(?:版本)?[「【]([^」】]+)[」】]', title)
    if m: return m.group(1).strip('《》')
    if '原子之心' in title: return '×《原子之心》'
    if '刺客教條' in title: return '×《刺客教條》'
    if '公測' in title: return '公測'
    return None


def post_cat(t):
    if '一覽' in t: return 'roundup'
    if '維護公告' in t: return 'maint'
    if '製作組播報' in t or '制作组播报' in t: return 'devnote'
    if re.search(r'異常|問題說明|發貨失敗|已修復', t): return 'issue'
    if re.search(r'QA|指南|教程|規範|配備|外掛|代儲|帳號設定', t): return 'guide'
    if re.search(r'公測上映|預下載', t): return 'launch'
    return 'event'


# ---------- 時間 ----------
class Clock:
    """把「12/17 版本更新後 - 1/28 4:59」換成有年份的時間；年份以版本的開始日期為準。"""

    def __init__(self, base):
        self.base = base  # datetime.date

    def day(self, m, d, y=None):
        if y: return DT.date(int(y), int(m), int(d))
        y = self.base.year
        dt = DT.date(y, int(m), int(d))
        if (self.base - dt).days > 45: dt = DT.date(y + 1, int(m), int(d))
        elif (dt - self.base).days > 320: dt = DT.date(y - 1, int(m), int(d))
        return dt

    PT = re.compile(r'(?:(\d{4})[/.年-])?(\d{1,2})[/月](\d{1,2})日?\s*(?:(\d{1,2})[:：點](\d{2})|(\d{1,2})點|(版本更新後|維護後|更新後))?')

    def point(self, s):
        m = self.PT.search(s)
        if not m: return None
        y, mo, d, hh, mm, h2, after = m.groups()
        dt = self.day(mo, d, y)
        if after: return {'d': dt.isoformat(), 'after': True}
        if hh is not None: return {'d': dt.isoformat(), 't': f'{int(hh):02d}:{mm}'}
        if h2 is not None: return {'d': dt.isoformat(), 't': f'{int(h2):02d}:00'}
        return {'d': dt.isoformat()}

    def span(self, s):
        parts = re.split(r'\s*(?:[-~～—–]|至)\s*(?=(?:\d{4}[/.年-])?\d{1,2}[/月]\d)', s, maxsplit=1)
        a = self.point(parts[0])
        b = self.point(parts[1]) if len(parts) > 1 else None
        if not a: return None
        return {'s': a, 'e': b}


# ---------- 角色 ----------
CHR = re.compile(r'「([^」（(]{1,16})\s*[（(]\s*([' + AFF + r'](?:\s*[&＆/／、]\s*[' + AFF + r'])?)\s*[)）]」')


def chars_in(s):
    """「6星角色「X（星）」以及5星角色「A（星）」、「B（木）」」→ [(星級, 名字, 靈感)]"""
    out = []
    for m in re.finditer(r'(\d)\s*(?:星|☆|★)\s*(?:角色|神秘學家)?\s*((?:「[^」]+」\s*[、，,和及與]?\s*)+)', s):
        r = int(m.group(1))
        for n, a in CHR.findall(m.group(2)):
            out.append((r, n.strip(), re.sub(r'[^' + AFF + ']', '', a)))
    return out


# ---------- 公告切段 ----------
FIELD = re.compile(r'^【([^】]{1,10})】\s*(.*)$')


def is_title(L, i):
    l = L[i]
    if not l.startswith('「') or len(l) > 46: return False
    rest = l.split('」', 1)[-1]
    if re.search(r'(活動介紹|新品上架|上新|返場|徵集|玩法|重映|拓新|活動正篇|角色領悟|簽到活動)\s*$', rest) and len(rest) <= 16: return True
    if re.search(r'[：:，。、；]', rest) or len(rest) > 16 or re.match(r'^\s*[-－—]', rest): return False
    nxt = L[i + 1] if i + 1 < len(L) else ''
    return nxt.startswith('【') or (nxt.startswith('「') and is_title(L, i + 1)) or nxt.startswith('[圖]') is False and bool(FIELD.match(nxt))


def sections(L):
    secs, cur, pend = [], None, None
    for i, l in enumerate(L):
        if l.startswith('[圖]'):
            pend = l[3:] or None
            if cur is not None and pend: cur['imgs'].append(pend)
            continue
        if is_title(L, i):
            if cur and not cur['body'] and not cur['fields']:
                cur['title'] += ' ' + l  # 兩行標題（主線＋特別篇）
                continue
            if cur and pend and cur['imgs'] and cur['imgs'][-1] == pend: cur['imgs'].pop()  # 這張屬於下一段
            cur = {'title': l, 'fields': OrderedDict(), 'body': [], 'raw': [], 'last': None, 'img': pend, 'imgs': []}
            pend = None
            secs.append(cur)
            continue
        if not cur:
            continue
        pend = None
        cur['raw'].append(l)
        m = FIELD.match(l)
        if m and m.group(1) not in ('', ):
            k = m.group(1).strip()
            if k in cur['fields']: k = k + '·' + str(len(cur['fields']))
            cur['fields'][k] = m.group(2).strip()
            cur['last'] = k
        else:
            cur['body'].append(l)
            if cur['last'] and not cur['fields'][cur['last']]:
                cur['fields'][cur['last']] = l
            elif cur['last'] in ('活動時間', '自選範圍', '可邀請角色', '可選角色'):
                cur['fields'][cur['last']] += ' ' + l
    return secs


def kind_of(t, f, text):
    if '櫃員機' in t: return 'shop'
    if '徵集' in t and not re.search(r'十全調|登入|贈|特惠|禮包|追加|十五抽', t): return 'banner'
    if '主線' in t and ('篇章' in t or '特別篇' in t): return 'story'
    if '衣著' in t and ('上新' in t or '上架' in t or '返場' in t or '風尚' in t): return 'outfit'
    if '荒原' in t and ('主題' in t or '構想' in t or '套裝' in t): return 'outfit'
    if '點唱機' in t: return 'pass'
    if re.search(r'簽到', t + text) and re.search(r'上篇|下篇|簽到', t): return 'login'
    if re.search(r'登入|贈|送|福利|追贈|十連|惠選|迷思之繭', t): return 'gift'
    if '系統說明' in f or '功能說明' in f or re.search(r'系統|功能介紹|教學', t): return 'system'
    if re.search(r'鬃毛郵報|焦點閃回|雙重解析|深眠域|雨中懸想|週期挑戰|角色領悟|狂想與解構', t): return 'cycle'
    if '活動正篇' in t or '說明' in t and re.search(r'商店|兌換|任務', ''.join(f.values())): return 'main'
    if re.search(r'重映|返場|復刻', t): return 'rerun'
    return 'event'


BTYPE = ['巡遊限定復刻徵集', '限定復刻自選徵集', '巡遊限定徵集', '週年限定復刻徵集', '週年限定徵集', '度朔限定復刻徵集', '度朔節限定徵集',
         '度朔限定徵集', '聯動徵集', '輪換徵集', '新手徵集', '常駐徵集', '限時徵集', '活動徵集']


def btype(t, text):
    for b in BTYPE:
        if b in t: return b
    m = re.search(r'屬於「([^」]*徵集)」', text)
    return m.group(1) if m else '活動徵集'


# ---------- 櫃員機禮包 ----------
def packs(body, clock):
    out, cur = [], None
    for l in body:
        m = re.match(r'^【([^】]+)】$', l)
        if m:
            cur = {'name': m.group(1)}
            out.append(cur)
            continue
        if not cur: continue
        m = re.match(r'^(上架時間|禮包售價|禮包內容)[：:]\s*(.*)$', l)
        if m:
            k, v = m.groups()
            if k == '上架時間': cur['span'] = clock.span(v)
            elif k == '禮包售價':
                p = re.search(r'US\$\s*([\d.]+)', v)
                cur['usd'] = float(p.group(1)) if p else None
                if not p: cur['price'] = v
            else: cur['items'] = v
        elif re.search(r'購買(一|兩|二|三|四|五|\d)次|限購', l):
            cur['limit'] = l.rstrip('。')
        elif 'items' in cur and l.startswith('※'):
            cur['items'] += ' ' + l
    return [p for p in out if p.get('items') or p.get('usd')]


# ---------- 衣著 ----------
def outfits(body):
    out = []
    for l in body:
        m = re.search(r'(?:[「【《]([^」】》]+)[」】》]\s*系列[：:])?\s*(.+)$', l)
        if not m: continue
        series, rest = m.group(1), m.group(2)
        a = re.match(r'^「([^」]+)」\s*[-－—]\s*(.+?)$', rest)
        b = re.match(r'^(.+?)\s*[-－—]\s*「([^」]+)」$', rest)
        if a: out.append({'series': series, 'name': a.group(1), 'char': a.group(2).strip('。 ')})
        elif b: out.append({'series': series, 'name': b.group(2), 'char': b.group(1).strip()})
    for l in body:
        p = re.match(r'^「([^」]+)」\s*售價[：:]\s*US\$\s*([\d.]+)', l)
        if p:
            for o in out:
                if o['name'] == p.group(1): o['usd'] = float(p.group(2))
    return out


# ---------- 主程式 ----------
def main():
    posts = json.load(open(os.path.join(ROOT, 'cache', 'posts.json'), encoding='utf-8'))
    # 官網偶爾把上一版的維護公告留在同一頁的前面（4.0 那則就是）：一則公告裡出現兩次開頭語時，只留最後一份。
    for p in posts:
        h = p.get('html') or ''
        if h.count('親愛的司辰') > 1:
            i = h.rfind('親愛的司辰'); j = h.rfind('<p', 0, i)
            p['html'] = h[j if j >= 0 else i:]
    for p in posts:
        p['cat'] = post_cat(p['title'])
        p['ver'] = ver_of(p['title']) if p['cat'] in ('roundup', 'maint', 'devnote') or 'QA' in p['title'] else None
        p['L'] = lines(p['html'])

    # 版本：名稱、開始日（維護日）、維護時間、新增內容
    V = {}
    for p in sorted(posts, key=lambda x: x['date']):
        v = p['ver']
        if not v: continue
        o = V.setdefault(v, {'id': v, 'name': None, 'posts': {}, 'tag': None})
        o['posts'].setdefault(p['cat'], p['slug'])
        if p['cat'] in ('roundup', 'maint') and not o['name']:
            o['name'] = ver_name(p['title'])
        m = re.match(r'^(.+?特別版本)·', p['title'])
        if m: o['tag'] = m.group(1)
    for v, o in V.items():
        if v == 'S01': o['name'] = '《重返未來：1999》×《刺客教條》聯動版本'
        if v == 'S02': o['name'] = '《重返未來：1999》×《原子之心》聯動版本'
        if v == '1.0': o['name'] = '公測版本'; o['date'] = '2023-10-26'; o['launch'] = True
    for p in posts:
        if p['cat'] != 'maint' or not p['ver']: continue
        o = V[p['ver']]; L = p['L']; txt = '\n'.join(L)
        m = re.search(r'【維護時間】\s*\n?\s*(\d{4})/(\d{1,2})/(\d{1,2})\s*(\d{1,2}):(\d{2})\s*[-~～]\s*(?:(\d{4})/(\d{1,2})/(\d{1,2})\s*)?(\d{1,2}):(\d{2})', txt)
        if m:
            y, mo, d, h1, m1, y2, mo2, d2, h2, m2 = m.groups()
            o['date'] = f'{int(y):04d}-{int(mo):02d}-{int(d):02d}'
            o['maint'] = {'s': f'{int(h1):02d}:{m1}', 'e': f'{int(h2):02d}:{m2}',
                          'ed': f'{int(y2 or y):04d}-{int(mo2 or mo):02d}-{int(d2 or d):02d}'}
        comp = re.findall(r'^(.{0,12}補償)[：:]\s*(.+)$', txt, re.M)
        o['comp'] = [{'k': k.strip(), 'v': v.strip()} for k, v in comp][:4]
        new = {'chars': [], 'psy': [], 'outfit': [], 'dream': []}
        sec = None
        for l in L:
            if re.match(r'^\d+\s*[.、]\s*', l):
                h = re.sub(r'^\d+\s*[.、]\s*', '', l)
                sec = 'chars' if '角色' in h else 'psy' if '心相' in h else 'outfit' if '衣著' in h else 'dream' if '深眠域' in h else None
                rest = h.split('角色', 1)[-1] if sec == 'chars' else ''
                if sec == 'chars' and rest: new['chars'] += chars_in(h)
                continue
            if l.startswith('【'): sec = None; continue
            if sec == 'chars': new['chars'] += chars_in(l)
            elif sec == 'psy': new['psy'] += [(int(r), n) for r, n in re.findall(r'(\d)星心相\s*[-－「]?\s*「?([^」，、]+)」?', l)]
            elif sec == 'outfit' and not l.startswith('※'): new['outfit'].append(l)
            elif sec == 'dream':
                dm = re.match(r'^(\d{1,2})月(\d{1,2})日.*?靈感[：:]\s*(.+)$', l)
                if dm: new['dream'].append({'d': Clock(DT.date.fromisoformat(o.get('date', p['date']))).day(dm.group(1), dm.group(2)).isoformat(), 'aff': [a for a in dm.group(3) if a in AFF]})
        o['new'] = new

    # 版本活動一覽 → 活動、卡池、禮包、衣著
    EV, PK, OF = [], [], []
    for p in posts:
        if p['cat'] != 'roundup': continue
        v = p['ver']; o = V[v]
        if not o.get('date'):
            m = re.search(r'(\d{1,2})/(\d{1,2})\s*版本更新後', '\n'.join(p['L']))
            pd = DT.date.fromisoformat(p['date'])
            o['date'] = Clock(pd).day(m.group(1), m.group(2)).isoformat() if m else p['date']
            o['guess'] = True
        clock = Clock(DT.date.fromisoformat(o['date']))
        for n, s in enumerate(sections(p['L'])):
            t = s['title']; f = s['fields']; body = s['body']
            text = t + '\n' + '\n'.join(f'【{k}】{v}' for k, v in f.items()) + '\n' + '\n'.join(body)
            k = kind_of(t, f, text)
            name = re.findall(r'「([^」]+)」', t)
            rest = re.sub(r'^「[^」]*」', '', t).strip()
            rest = '' if re.fullmatch(r'(活動介紹|說明|活動說明|功能介紹|玩法介紹|\s*新品上架|活動正篇)?', rest) else rest
            e = {'id': f'{v}-{n + 1:02d}', 'ver': v, 'name': name[0] if name else t, 'kind': k, 'src': p['slug']}
            if rest: e['sub'] = rest
            if s.get('img'): e['img'] = s['img']
            if s.get('imgs'): e['imgs'] = s['imgs'][:8]
            spans = []
            for fk, fv in f.items():
                base = fk.split('·')[0]
                tv = re.match(r'^(?:開放|開啟|活動|上架|兌換)時間[：:]\s*(.+)$', fv)
                if tv and not re.search(r'時間', base):
                    sp = clock.span(tv.group(1))
                    if sp: spans.append({'k': base, **sp})
                    continue
                if re.search(r'時間', base):
                    for seg in re.split(r'\s+(?=[^\s：:]{2,6}[：:]\s*\d)', fv) if '：' in fv else [fv]:
                        lab = re.match(r'^([^\s：:]{2,6})[：:]\s*(.+)$', seg)
                        sp = clock.span(lab.group(2) if lab else seg)
                        if sp: spans.append({'k': (lab.group(1) if lab else base), **sp})
            for l in body:
                bt = re.match(r'^【([^】]+)】\s*(?:開放|開啟|活動)時間[：:]\s*(.+)$', l)
                if bt and k != 'shop':
                    sp = clock.span(bt.group(2))
                    if sp: spans.append({'k': bt.group(1), **sp})
                lab = re.match(r'^(活動\d+)[：:]\s*「?([^」]+)」?$', l)
                if lab: e.setdefault('subs', []).append({'name': lab.group(2)})
                tm = re.match(r'^(活動時間|開啟時間)[：:]\s*(.+)$', l)
                if tm and e.get('subs'):
                    sp = clock.span(tm.group(2))
                    if sp: e['subs'][-1]['span'] = sp
            if not spans and e.get('subs'):
                ss = [x['span'] for x in e['subs'] if x.get('span')]
                if ss:
                    st = min(ss, key=lambda x: x['s']['d'])['s']
                    en = [x['e'] for x in ss if x.get('e')]
                    spans.append({'k': '活動時間', 's': st, 'e': max(en, key=lambda x: x['d'] + x.get('t', '')) if en else None})
            e['spans'] = spans
            cond = f.get('開啟條件') or f.get('參與條件')
            if cond: e['cond'] = cond
            desc = f.get('活動說明') or f.get('系統說明') or f.get('功能說明') or f.get('徵集說明') or f.get('兌換說明') or f.get('活動新增說明') or ''
            if k not in ('banner', 'shop'): e['desc'] = first_sentence(desc or (body[0] if body else ''))
            rw = f.get('主要獎勵') or f.get('活動獎勵') or f.get('熱門推薦') or f.get('獎勵')
            if rw: e['rewards'] = split_list(rw)
            if k == 'banner':
                e['btype'] = btype(t, text)
                seen_c = OrderedDict()
                for r, nm, a in chars_in(text): seen_c.setdefault(nm, {'r': r, 'n': nm, 'a': a})
                e['chars'] = list(seen_c.values())
                ch = f.get('自選範圍') or f.get('可選角色')
                if ch: e['choose'] = split_list(ch)
                m4 = re.findall(r'新增\s*4\s*星角色「([^」]+)」', text)
                if m4: e['new4'] = m4
            if k == 'story':
                e['desc'] = ''
            if k == 'shop':
                for pk in packs(s['raw'], clock):
                    PK.append({'ver': v, 'src': p['slug'], **pk})
            if k == 'outfit':
                for of in outfits(s['raw']):
                    OF.append({'ver': v, 'src': p['slug'], 'span': spans[0] if spans else None, 'kind': '返場' if '返場' in t else '上新', **({'img': s['img']} if s.get('img') else {}), **of})
                if '返場' in t:
                    e['desc'] = first_sentence(' '.join(body[-1:]), 90)
            if '可邀請角色' in f: e['pick'] = split_list(f['可邀請角色'])
            if '本次增幅角色' in f: e['boost'] = split_list(f['本次增幅角色'])
            EV.append(e)

    # 角色：維護公告的「新增角色」＋卡池＋自選範圍
    AFFMAP = {}
    for p in posts:
        for n, a in re.findall(r'([^\s、，,「」()（）【】:：。&＆]{1,10})\s*[（(]\s*([' + AFF + r'](?:\s*[&＆/]\s*[' + AFF + r'])?)\s*[)）]', '\n'.join(p['L'])):
            AFFMAP.setdefault(n.strip(), re.sub(r'[^' + AFF + ']', '', a))
    C = {}
    def add(n, r, a, v, how):
        c = C.setdefault(n, {'n': n, 'r': r, 'a': a, 'first': None, 'how': None, 'banners': []})
        if r and not c['r']: c['r'] = r
        if a and not c['a']: c['a'] = a
        d = V[v]['date']
        if not c['first'] or d < V[c['first']]['date']: c['first'], c['how'] = v, how
    for v, o in V.items():
        for r, n, a in (o.get('new') or {}).get('chars', []):
            add(n, r, a, v, 'new')
    for e in EV:
        if e['kind'] != 'banner': continue
        for ch in e.get('chars', []):
            add(ch['n'], ch['r'], ch['a'], e['ver'], 'banner')
            C[ch['n']]['banners'].append({'id': e['id'], 'r': ch['r'], 'lead': ch['r'] == max(x['r'] for x in e['chars'])})
        for n in e.get('new4', []):
            add(n, 4, None, e['ver'], 'banner')
    pool = set()
    for e in EV:
        if e['kind'] == 'banner' and e.get('choose') and len(e['choose']) > 1:
            if re.search(r'應許|啟示', e['name']): pool.update(ALIAS.get(n, n) for n in e['choose'])
            for n in e['choose']:
                n = ALIAS.get(n, n)
                if n in C: continue
                C[n] = {'n': n, 'r': 6, 'a': AFFMAP.get(n), 'first': '1.0', 'how': 'launch', 'banners': []}
    for c in C.values():
        if not c['a'] and AFFMAP.get(c['n']): c['a'] = AFFMAP[c['n']]
        c['pool'] = c['n'] in pool
        c['ltd'] = any(re.search(r'限定', next(x for x in EV if x['id'] == b['id'])['btype']) and b['lead'] for b in c['banners'])

    # 公告列表
    P = []
    for p in posts:
        body = [l for l in p['L'] if l != '[圖]' and not l.startswith('親愛的司辰')]
        P.append({'slug': p['slug'], 'title': p['title'], 'kind': p['kind'], 'date': p['date'], 'cat': p['cat'], 'ver': p['ver'],
                  'ex': first_sentence(body[0] if body else '', 70), 'len': sum(len(l) for l in body)})

    vers = sorted(V.values(), key=lambda o: o['date'])
    meta = {'built': DT.datetime.now(TW).strftime('%Y-%m-%d %H:%M'), 'posts': len(P), 'newest': P[0]['date'] if P else None, 'site': SITE}
    os.makedirs(OUT, exist_ok=True)
    def dump(name, obj):
        s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
        open(os.path.join(OUT, name + '.json'), 'w', encoding='utf-8').write(s + '\n')
        return len(s)
    sizes = {n: dump(n, o) for n, o in [('meta', meta), ('posts', P), ('vers', vers), ('events', EV), ('packs', PK), ('outfits', OF), ('chars', sorted(C.values(), key=lambda c: (V[c['first']]['date'], -c['r'] if c['r'] else 0)))]}
    print('版本', len(vers), '活動', len(EV), '卡池', sum(1 for e in EV if e['kind'] == 'banner'), '禮包', len(PK), '衣著', len(OF), '角色', len(C), sizes)


if __name__ == '__main__':
    sys.exit(main())
