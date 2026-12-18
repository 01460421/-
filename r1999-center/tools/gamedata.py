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
    'character_level': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/character_level.json',
    'character_rank': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/character_rank.json',
    'character_voice': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/character_voice.json',
    'skill_eff_desc': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/skill_eff_desc.json',
    'item': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/item.json',
    'currency': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/currency.json',
    'jump': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/jump.json',
    'episode': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/episode.json',
    'chapter': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/chapter.json',
    'bgm_switch': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/bgm_switch.json',
    'bgm_type': f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/bgm_type.json',
    'kb_arc': f'{RAW}/windbow27/kornblume/{KB_SHA}/public/data/arcanists.json',
    'kb_items': f'{RAW}/windbow27/kornblume/{KB_SHA}/public/data/items.json',
    'kb_tw': f'{RAW}/windbow27/kornblume/{KB_SHA}/lang/static/arcanists/zh-TW.json',
    'kb_cn': f'{RAW}/windbow27/kornblume/{KB_SHA}/lang/static/arcanists/zh-CN.json',
    'kb_items_tw': f'{RAW}/windbow27/kornblume/{KB_SHA}/lang/static/items/zh-TW.json',
}
cc = opencc.OpenCC('s2twp')
T = lambda s: re.sub(r'[{}]', '', cc.convert(s or '').replace('\\n', '\n')).strip()
# OpenCC 會把幾個字轉成台版不用的寫法，轉完再修正
FIX = [('巖', '岩'), ('幹蟬翼', '乾蟬翼'), ('迴音', '回音')]
_T = T
def T(s):
    s = _T(s)
    for a, b in FIX: s = s.replace(a, b)
    return s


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

    # 稀有度與屬性數值（洞悉各階的等級節點）
    gid2tw = {h['gid']: n for n, h in heroes.items()}
    rare = {c['id']: c['rare'] + 1 for c in chars}
    caps = {}
    for r in load('character_rank'):
        m = re.match(r'1#(\d+)', r.get('effect') or '')
        if m: caps.setdefault(r['heroId'], {})[r['rank']] = int(m.group(1))
    KEYS = ['hp', 'atk', 'def', 'mdef', 'technic', 'cri', 'recri', 'cri_dmg', 'cri_def', 'add_dmg', 'drop_dmg']
    for n, h in heroes.items():
        h['r'] = rare.get(h['gid'])
        h['stats'] = []
    for r in load('character_level'):
        n = gid2tw.get(r['heroId'])
        if not n: continue
        cp = sorted(caps.get(r['heroId'], {}).items())
        ins, local, prev = 0, r['level'], 0
        for rank, cap in cp:
            if r['level'] <= cap:
                ins, local = rank - 1, r['level'] - prev
                break
            prev = cap
        heroes[n]['stats'].append({'ins': ins, 'lv': local or 1, **{k: r.get(k, 0) for k in KEYS}})
    for h in heroes.values():
        h['stats'].sort(key=lambda x: (x['ins'], x['lv']))

    # 狀態與術語：技能、心相文字裡出現的【詞】
    used = set()
    for h in heroes.values():
        for k in h['skills']: used |= set(re.findall(r'【([^】]{1,14})】', k['desc'] + k['low']))
    for e in eq: used |= set(re.findall(r'【([^】]{1,14})】', e['eff'] + e['eff1']))
    terms = {}
    for d in load('skill_eff_desc'):
        nm = T(d['name'])
        if nm in used and nm not in terms and d.get('desc'):
            terms[nm] = T(d['desc'])

    # 材料：Kornblume 的材料名對遊戲道具編號
    items = load('item')
    name2id = {}
    for i in items: name2id.setdefault(T(i['name']), i['id'])
    for k, v in list(name2id.items()):
        if '木娑典' in k: name2id.setdefault(k.replace('木娑典', '林娑典'), v)
    name2id['利齒子兒'] = 'c3'
    for h in heroes.values():
        for row in h['insight'] + h['reson']:
            for m in row['m']:
                m['g'] = name2id.get(m['n'])

    # 道具圖鑑：說明、用途、取得的關卡（主線困難等）
    jump = {j['id']: j for j in load('jump')}
    epi = {e['id']: e for e in load('episode')}
    chap = {c['id']: c for c in load('chapter')}
    def src_of(sources):
        out = []
        for tok in (sources or '').split('|'):
            a = tok.split('#')
            if not a[0].isdigit(): continue
            j = jump.get(int(a[0]))
            if not j: continue
            prm = (j.get('param') or '').split('#')
            if prm[0] == '4' and len(prm) > 1 and prm[1].isdigit() and int(prm[1]) in epi:
                e = epi[int(prm[1])]; c = chap.get(e['chapterId']) or {}
                num = re.match(r'\d+', c.get('chapterIndex') or '')
                cost = (e.get('cost') or '').split('#')
                out.append({'t': f"{num.group(0) if num else c.get('chapterIndex', '')}-{e['id'] % 100}{'（困難）' if c.get('type') == 2 else ''}「{T(e['name'])}」",
                            'c': int(cost[-1]) if cost and cost[-1].isdigit() else None, 'd': int(a[1]) if len(a) > 1 and a[1].isdigit() else None})
            else:
                out.append({'t': T(j['name'])})
        return out
    ilist = []
    for i in items:
        if not i.get('isShow'): continue
        icon = f"singlebg/propitem/prop/{i['icon']}.png"
        ilist.append({'id': i['id'], 'n': T(i['name']), 'use': T(i.get('useDesc', '')), 'desc': T(i.get('desc', '')), 'r': i.get('rare', 0), 'st': i.get('subType'),
                      'img': icon if has(icon) else None, 'src': src_of(i.get('sources'))})
    for c in load('currency'):
        icon = f"singlebg/currencyitem/{c['icon']}.png"
        if not c.get('useDesc'): continue
        ilist.append({'id': 'c' + str(c['id']), 'n': T(c['name']), 'use': T(c.get('useDesc', '')), 'desc': T(c.get('desc', '')), 'r': c.get('rare', 0), 'st': 'cur',
                      'img': icon if has(icon) else None, 'src': src_of(c.get('sources'))})
    used_ids = {m['g'] for h in heroes.values() for row in h['insight'] + h['reson'] for m in row['m'] if m.get('g')}
    for it in ilist:
        it['mat'] = it['id'] in used_ids
    json.dump(ilist, open(os.path.join(ROOT, 'data/items.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    # 語音：依角色；同一句在不同衣著重複出現時只留一次
    GRP = {11: '互動', 12: '互動', 13: '互動', 14: '互動', 15: '互動', 16: '互動', 17: '互動', 1: '戰鬥', 2: '戰鬥', 3: '戰鬥', 4: '戰鬥', 5: '戰鬥', 6: '戰鬥', 7: '戰鬥', 8: '戰鬥', 9: '戰鬥', 10: '戰鬥', 18: '戰鬥'}
    voice = {}
    for v in load('character_voice'):
        n = gid2tw.get(v['heroId'])
        if not n: continue
        x = '\n'.join(re.sub(r'#[\d.]*$', '', seg) for seg in (v.get('content') or '').split('|')).strip()
        if not x: continue
        L = voice.setdefault(n, [])
        t = T(v['name'])
        if any(o['t'] == t and o['x'] == T(x) for o in L): continue
        m = re.match(r'1#(\d+)', v.get('unlockCondition') or '')
        L.append({'t': t, 'x': T(x), 'g': GRP.get(v['type'], '其他'), 'u': int(m.group(1)) if m else 0})
    json.dump(voice, open(os.path.join(ROOT, 'data/voice.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'道具 {len(ilist)} 個（材料 {sum(1 for i in ilist if i["mat"])}），語音 {sum(len(v) for v in voice.values())} 句，術語 {len(terms)} 個')

    # 留聲機：遊戲內可以播放的唱片（只有曲目資料與封面，沒有音檔）
    albums = {t['id']: T(t['typename']) for t in load('bgm_type')}
    tracks = []
    for b in sorted(load('bgm_switch'), key=lambda x: (x['audioType'], x['sort'])):
        stem = (b.get('audioBg') or '').rsplit('_', 1)[0]
        cover = f'singlebg/bgmtoggle_singlebg/{stem}_3.png'
        who, _, say = T(b.get('audioEvaluates') or '').partition('#')
        tracks.append({'id': b['id'], 'n': T(b['audioName']), 'en': b.get('audioNameEn', ''), 'a': albums.get(b['audioType'], ''), 'ai': b['audioType'],
                       'intro': T(b.get('audioIntroduce', '')), 'who': who if say else '', 'say': say or who, 'len': round(b.get('audioLength') or 0),
                       'img': cover if has(cover) else None})
    # 串流來源：tools/music_yt.json 是曲目編號對 YouTube 影片的對照表（另外查好的），重建資料時併回去。
    ytp = os.path.join(ROOT, 'tools/music_yt.json')
    if os.path.exists(ytp):
        ym = json.load(open(ytp, encoding='utf-8'))
        for t in tracks:
            y = ym.get(str(t['id']))
            if y: t['yt'], t['ch'] = y['yt'], y['ch']
    json.dump({'albums': [[k, v] for k, v in albums.items() if any(t['ai'] == k for t in tracks)], 'tracks': tracks},
              open(os.path.join(ROOT, 'data/music.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'唱片 {len(tracks)} 首（有封面 {sum(1 for t in tracks if t["img"])}）')

    out = {'src': {'data': DATA_SHA, 'kb': KB_SHA, 'art': ART_SHA}, 'heroes': heroes, 'equips': eq, 'terms': terms}
    p = os.path.join(ROOT, 'data/game.json')
    json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    miss = sorted(our_names - set(heroes))
    print(f'角色 {len(heroes)} 位（缺 {len(miss)}：{"、".join(miss)}），心相 {len(eq)} 個，{os.path.getsize(p) // 1024} KB')


if __name__ == '__main__':
    main()
