"""主線關卡與敵人檔案：從 re1999-data（國服設定表）整理出 data/story.json。

每一章的每一關：編號、名稱、年份、介紹、活性消耗、出場敵人（等級、靈感、是否首領）、掉落。
敵人檔案：主線出現過的敵人，名字、靈感、說明文字、出現在哪些關。
用法：python3 tools/story.py（表格快取在 tools/cache/gh，沒有就下載）
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gamedata import ROOT, SRC, RAW, DATA_SHA, T, load, AFF

for t in ['battle', 'monster', 'monster_group', 'monster_skill_template']:
    SRC.setdefault(t, f'{RAW}/St-Pavlov-Foundation/re1999-data/{DATA_SHA}/data/json/{t}.json')


def rows(k):
    d = load(k)
    return d[1] if isinstance(d, list) and len(d) == 2 and isinstance(d[1], list) else d


def main():
    chap = [c for c in rows('chapter') if c['type'] == 1]
    eps = rows('episode')
    battle = {b['id']: b for b in rows('battle')}
    group = {g['id']: g for g in rows('monster_group')}
    mon = {m['id']: m for m in rows('monster')}
    tpl = {s['id']: s for s in rows('monster_skill_template')}
    items = {i['id']: T(i['name']) for i in rows('item')}
    cur = {c['id']: T(c['name']) for c in rows('currency')}

    def drop(s):
        out = []
        for tok in (s or '').split('|'):
            a = tok.split('#')
            if len(a) < 2 or not a[1].isdigit(): continue
            k, i = int(a[0]), int(a[1])
            if k == 1 and i in items: out.append({'id': i, 'n': items[i]})
            elif k == 2 and i in cur: out.append({'id': 'c' + str(i), 'n': cur[i]})
        return out

    bestiary = {}

    def enemies(bid, label, cid, sid):
        b = battle.get(bid)
        if not b: return []
        boss = set()
        out, seen = [], set()
        for gid in str(b.get('monsterGroupIds') or '').split('#'):
            if not gid.isdigit() or int(gid) not in group: continue
            g = group[int(gid)]
            boss |= {int(x) for x in str(g.get('bossId') or '').split('#') if x.isdigit()}
            ids = '#'.join(str(g.get(k) or '') for k in ('monster', 'spMonster', 'sp2Monster'))
            for mid in ids.split('#'):
                if not mid.isdigit() or int(mid) not in mon: continue
                m = mon[int(mid)]
                s = tpl.get(m['skillTemplate'])
                if not s: continue
                n = T(s['name'])
                if not n or set(n) <= set('？?'): continue
                key = (n, m['level'])
                if key in seen: continue
                seen.add(key)
                e = {'n': n, 'lv': m['level'], 'a': AFF.get(s.get('career'), ''), 'b': int(mid) in boss}
                out.append(e)
                x = bestiary.setdefault(n, {'n': n, 'a': e['a'], 'en': s.get('nameEng', ''), 'd': T(s.get('des', '')), 'at': [], 'boss': False})
                if all(a[1] != sid for a in x['at']): x['at'].append([cid, sid, label])
                x['boss'] = x['boss'] or e['b']
                if not x['d'] and s.get('des'): x['d'] = T(s['des'])
        return out

    chapters = []
    for c in sorted(chap, key=lambda c: (int(re.match(r'\d+', c['chapterIndex']).group(0)) if re.match(r'\d+', c['chapterIndex'] or '') else 99, c['id'])):
        num = re.match(r'\d+', c['chapterIndex'] or '')
        cn = num.group(0) if num else c['chapterIndex']
        mine = [e for e in eps if e['chapterId'] == c['id']]
        # 依前置關卡排出遊戲裡的順序
        by_pre = {}
        for e in mine: by_pre.setdefault(e.get('preEpisode') or 0, []).append(e)
        ids = {e['id'] for e in mine}
        order, q = [], sorted([e for e in mine if (e.get('preEpisode') or 0) not in ids], key=lambda e: e['id'])
        while q:
            e = q.pop(0)
            if e in order: continue
            order.append(e)
            q = sorted(by_pre.get(e['id'], []), key=lambda e: e['id']) + q
        order += [e for e in sorted(mine, key=lambda e: e['id']) if e not in order]
        stages = []
        for e in order:
            label = f"{cn}-{e['id'] % 100}"
            cost = (e.get('cost') or '').split('#')
            st = {'id': e['id'], 'no': label, 'n': T(e['name']), 'd': T(e.get('desc', '')), 'y': e.get('year') or None,
                  'k': 'battle' if e.get('battleId') else 'story',
                  'c': int(cost[-1]) if cost and cost[-1].isdigit() and int(cost[-1]) > 0 else None,
                  'e': enemies(e.get('battleId'), f"{label}「{T(e['name'])}」", c['id'], e['id']), 'dr': drop(e.get('rewardDisplayList'))}
            stages.append(st)
        if not stages: continue
        chapters.append({'id': c['id'], 'no': c['chapterIndex'], 'n': T(c['name']), 'en': c.get('name_En', ''), 'y': c.get('year') or '', 's': stages})

    best = sorted(bestiary.values(), key=lambda x: (not x['boss'], x['n']))
    out = {'src': DATA_SHA, 'chapters': chapters, 'enemies': best}
    p = os.path.join(ROOT, 'data/story.json')
    json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'主線 {len(chapters)} 章、{sum(len(c["s"]) for c in chapters)} 關，敵人 {len(best)} 種（首領 {sum(1 for b in best if b["boss"])}），{os.path.getsize(p) // 1024} KB')


if __name__ == '__main__':
    main()
