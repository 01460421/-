"""把 GitHub 上的社群資料整理成本站的遊戲資料 data/game.json。

來源（都固定在某個 commit，重跑結果一樣）：
  - St-Pavlov-Foundation/re1999-data：遊戲的設定表（簡中）。角色檔案、技能、衣著、心相。
  - windbow27/kornblume：台版繁中角色名、材料的繁中名與圖示、洞悉與共鳴的材料表。
  - myssal/Reverse-1999-CN-Asset：只用來確認哪些圖片存在（圖片本身瀏覽時才從 GitHub 載入，不進 repo）。

設定表是簡中，文字用 OpenCC（s2twp）轉成台灣用語；角色名一律用台版官方譯名。
用法：python3 tools/gamedata.py        （下載到 tools/cache/gh/，已有就直接用）
"""
import json, os, re, sys, urllib.request
import opencc

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'tools', 'cache', 'gh')
DATA_SHA = 'b7b9c32da201df9d692c09ce0f6fdbdd34ce7580'      # re1999-data
KB_SHA = '7528d5a96e1cb0ea73f422518b11818ed2053c53'        # kornblume
ART_SHA = '0d58a3479ea7ebe8641bd54d010e6701253da4d0'       # Reverse-1999-CN-Asset
RAW = 'https://raw.githubusercontent.com'
SRC = {
    'character': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/character.json',
    'character_data': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/character_data.json',
    'skin': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/skin.json',
    'skill': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/skill.json',
    'skill_effect': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/skill_effect.json',
    'equip': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/equip.json',
    'equip_skill': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/equip_skill.json',
    'kb_arc': f'{RAW}/windbow27/kornblume/{KB_SHA}/public/data/arcanists.json',
    'kb_items': f'{RAW}/windbow27/kornblume/{KB_SHA}/public/data/items.json',
    'kb_tw': f'{RAW}/windbow27/kornblume/{KB_SHA}/lang/static/arcanists/zh-TW.json',
    'kb_cn': f'{RAW}/windbow27/kornblume/{KB_SHA}/lang/static/arcanists/zh-CN.json',
    'kb_items_tw': f'{RAW}/windbow27/kornblume/{KB_SHA}/lang/static/items/zh-TW.json',
}
cc = opencc.OpenCC('s2twp')
T = lambda s: re.sub(r'[{}]', '', cc.convert(s or '').replace('\\n', '\n')).strip()


def load(k):
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, k + '.json')
    if not os.path.exists(p):
        print('下載', k, file=sys.stderr)
        urllib.request.urlretrieve(SRC[k], p)
    return json.load(open(p, encoding='utf-8'))


def art_files():
    """美術 repo 的檔案清單（用 GitHub API 的 tree；快取起來）。"""
    p = os.path.join(CACHE, 'art_files.txt')
    if not os.path.exists(p):
        url = f'https://api.github.com/repos/myssal/Reverse-1999-CN-Asset/git/trees/{ART_SHA}?recursive=1'
        tree = json.load(urllib.request.urlopen(url, timeout=120))['tree']
        open(p, 'w').write('\n'.join(t['path'] for t in tree))
    return set(open(p).read().split('\n'))


slug = lambda n: re.sub(r'[^a-z0-9é]+', '-', n.lower().replace("'", '').replace('.', '')).strip('-')
AFF = {1: '岩', 2: '星', 3: '木', 4: '獸', 5: '靈', 6: '智'}
ALIAS = {'琺瑯眼': '琺琅眼', '納西瑟斯': '納西索斯', '狩勳女巫紅弩箭': '狩勛女巫紅弩箭'}


def main():
    ours = json.load(open(os.path.join(ROOT, 'data/chars.json'), encoding='utf-8'))
    ours = ours.get('chars', ours) if isinstance(ours, dict) else ours
    our_names = {c['n'] for c in ours}
    files = art_files()
    has = lambda p: p in files

    chars = load('character')
    cdata = load('character_data')
    skins = load('skin')
    skill = {x['id']: x for x in load('skill')}
    seff = {x['id']: x for x in load('skill_effect')}
    equips = load('equip')
    eskill = load('equip_skill')
    kb_list = load('kb_arc')
    kb_arc = {a['Name']: a for a in kb_list}
    kb_id = {a.get('Id'): a for a in kb_list}
    kb_tw, kb_cn = load('kb_tw'), load('kb_cn')
    cn2slug = {v: k for k, v in kb_cn.items()}
    items_tw = load('kb_items_tw')
    kb_items = {i['Name']: i for i in load('kb_items')}

    # 台版名稱：遊戲簡中名 → Kornblume 的 slug → 繁中名；不行就用英文名對 slug
    tw_of = {}
    # 第一優先：本站 artmap（台版名→Kornblume 編號）→ Kornblume 英文名 → 遊戲英文名
    am = json.loads(re.search(r'ART_ID = (\{.*\})', open(os.path.join(ROOT, 'js/lib/artmap.js'), encoding='utf-8').read()).group(1))
    kid2en = {a['Id']: a['Name'] for a in kb_arc.values()}
    en2gid = {}
    for c in chars:
        if c.get('nameEng'): en2gid.setdefault(c['nameEng'], c['id'])
    for tw, kid in am.items():
        g = en2gid.get(kid2en.get(kid))
        if g: tw_of[g] = tw
    for c in chars:
        s = cn2slug.get(c['name']) or slug(c.get('nameEng') or '')
        tw = kb_tw.get(s)
        if not tw:
            continue
        for ours_n, kb_n in ALIAS.items():
            if tw == kb_n: tw = ours_n
        if tw in our_names and c['id'] not in tw_of and tw not in tw_of.values():
            tw_of[c['id']] = tw
    # Kornblume 沒收的角色（聯動等）：用簡轉繁的名字對本站名單
    for c in chars:
        if c['id'] not in tw_of and T(c['name']) in our_names and T(c['name']) not in tw_of.values():
            tw_of[c['id']] = T(c['name'])

    def mat(name, q):
        it = kb_items.get(name)
        s = slug(name)
        return {'n': items_tw.get(s) or {'sharpodonty': '利齒子兒'}.get(s) or name, 'q': q, 'i': it['Id'] if it else None, 'r': it['Rarity'] if it else None}

    def skill_desc(sid):
        s = skill.get(sid)
        if not s:
            return None
        e = seff.get(s['skillEffect']) or {}
        return {'name': T(s['name']), 'desc': T(e.get('desc', '')), 'art': T(s.get('desc_art', ''))}

    heroes = {}
    for c in chars:
        tw = tw_of.get(c['id'])
        if not tw:
            continue
        rows = [r for r in cdata if r['heroId'] == c['id']]
        prof = next((re.sub(r'\n*\\&\n*', '\n', T(r['text'])) for r in rows if r['type'] == 1), '')
        stories = [{'t': T(r['title']).replace('\n', ' '), 'x': T(r['text'])} for r in rows if r['type'] == 3]
        items = {}
        for r in rows:
            if r['type'] == 2:
                items.setdefault(str(r.get('skinId') or 0), []).append({'t': T(r['title']).replace('\n', ' '), 'x': T(r['text'])})
        sks = []
        for grp in (c.get('skill') or '').split('|'):
            ids = [int(x.split(',')[0]) for x in grp.split('#')[1:] if x]
            if ids:
                top, low = skill_desc(ids[-1]), skill_desc(ids[0])
                if top:
                    sks.append({'kind': '技能', 'name': top['name'], 'desc': top['desc'], 'low': low['desc'] if low else '', 'art': top['art']})
        if c.get('exSkill'):
            u = skill_desc(c['exSkill'])
            if u:
                sks.append({'kind': '至終的儀式', 'name': u['name'], 'desc': u['desc'], 'low': '', 'art': u['art']})
        sk = []
        for s in skins:
            if s.get('characterId') == c['id']:
                sk.append({'id': s['id'], 'name': T(s['name']), 'des': T(s.get('des', '')).replace('皮膚', '衣著'),
                           'img': has(f"singlebg/store/skin/{s['id']}.png"), 'bg': has(f"singlebg/characterskin/live2dbg/{s['id']}.png"),
                           'mid': has(f"singlebg/headicon_middle/{s['id']}.png")})
        kb = kb_id.get(am.get(tw)) or kb_arc.get(c.get('nameEng') or '')
        ins = [{'lv': x['Id'], 'm': [mat(n, q) for n, q in zip(x['Material'], x['Quantity'])]} for x in (kb or {}).get('Insight', [])]
        res = [{'lv': x['Id'], 'm': [mat(n, q) for n, q in zip(x['Material'], x['Quantity'])]} for x in (kb or {}).get('Resonance', [])]
        heroes[tw] = {
            'gid': c['id'], 'en': c.get('nameEng', ''), 'aff': AFF.get(c['career'], ''), 'dmg': '現實創傷' if c['dmgType'] == 1 else '精神創傷',
            'gender': {1: '男', 2: '女'}.get(c.get('gender'), ''), 'birthday': c.get('roleBirthday', ''), 'tag': T(c.get('characterTag', '')),
            'sig': has(f"singlebg/signature/{c['signature']}.png") and c['signature'], 'prof': prof, 'stories': stories, 'items': items,
            'skills': sks, 'skins': sk, 'rec': [int(x) for x in (c.get('equipRec') or '').split('#') if x.isdigit()],
            'insight': ins, 'reson': res,
        }

    # 心相：圖鑑裡看得到的、不是經驗素材的
    eq = []
    lv = {}
    for r in eskill:
        if r['id'] not in lv or r['skillLv'] > lv[r['id']]['skillLv']:
            lv[r['id']] = r
    low = {}
    for r in eskill:
        if r['skillLv'] == 1: low[r['id']] = r
    for e in equips:
        top = lv.get(e['id']) or {}
        if e.get('isExpEquip') or e['rare'] < 2 or not top.get('baseDesc') or '增幅' in e.get('useDesc', '') or '經驗' in T(e.get('useDesc', '')):
            continue
        arts = [k for k in range(1, 5) if has(f"singlebg/handbook/equip/{e['icon']}{k}.png")]
        eq.append({'id': e['id'], 'name': T(e['name']), 'en': e.get('name_en', ''), 'rare': e['rare'], 'skill': T(e.get('skillName', '')),
                   'eff': T(top.get('baseDesc', '')), 'eff1': T((low.get(e['id']) or {}).get('baseDesc', '')), 'story': T(e.get('desc', '')),
                   'icon': e['icon'] if has(f"singlebg/equipment/icon/{e['icon']}.png") else None, 'arts': arts})
    eq.sort(key=lambda x: (-x['rare'], x['id']))
    names = {e['id']: e['name'] for e in eq}
    for h in heroes.values():
        h['rec'] = [i for i in h['rec'] if i in names]

    out = {'src': {'data': DATA_SHA, 'kb': KB_SHA, 'art': ART_SHA}, 'heroes': heroes, 'equips': eq}
    p = os.path.join(ROOT, 'data/game.json')
    json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    miss = sorted(our_names - set(heroes))
    print(f'角色 {len(heroes)} 位（缺 {len(miss)}：{"、".join(miss)}），心相 {len(eq)} 個，{os.path.getsize(p) // 1024} KB')


if __name__ == '__main__':
    main()
