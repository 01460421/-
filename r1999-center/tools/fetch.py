#!/usr/bin/env python3
"""抓台版官網的全部公告，存進 tools/cache/（不進 repo）。

官網的新聞頁 news.html 列出每一則公告（標題、類別、日期、網址）；
內文先用官網自己用的 getNewsList 介面拿，介面漏掉的再直接讀那一則的網頁。
只用標準函式庫：python3 tools/fetch.py
"""
import json, os, re, sys, time, html as H, urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(ROOT, 'cache')
SITE = 'https://re1999.movergames.com'
API = 'https://efe-activity.movergames.com/common/news/getNewsList?gameCode=twcfwl&currentPage={p}&pageSize={n}'
UA = {'User-Agent': 'Mozilla/5.0 (compatible; r1999-board fan site updater)'}


def get(url, tries=4):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read().decode('utf-8')
        except Exception as e:  # 網路不穩就等一下再試
            if i == tries - 1:
                raise
            time.sleep(2 ** i)


def index():
    """新聞頁上的清單：一則公告會在「最新」和它自己的分頁各出現一次。"""
    h = get(SITE + '/news.html')
    rx = re.compile(r'<a class="news-item" href="\./page/(new_[^"?]+)\.html\?type=(\d)" title="([^"]*)">\s*'
                    r'<span class="news-type">\s*([^<]*?)\s*</span>.*?<span class="news-time">([^<]*)</span>', re.S)
    out = {}
    for slug, _, title, kind, date in rx.findall(h):
        out.setdefault(slug, {'slug': slug, 'title': H.unescape(title), 'kind': kind, 'date': date})
    return list(out.values())


def api_all():
    """getNewsList 的排序在分頁之間不穩定，換幾種每頁筆數多抓幾輪再合併。"""
    seen = {}
    for n in (20, 7, 13, 30):
        for p in range(1, 60):
            L = json.loads(get(API.format(p=p, n=n)))['data'].get('newsList') or []
            for x in L:
                seen[x['htmlpathurl'].replace('.html', '')] = x
            if not L:
                break
    return seen


def page_content(slug):
    h = get(f'{SITE}/page/{slug}.html')
    i = h.find('class="news-content"')
    i = h.find('>', i) + 1
    j = h.find('返回列表', i)
    return h[i:j if j > 0 else len(h)]


def main():
    os.makedirs(CACHE, exist_ok=True)
    idx = index()
    api = api_all()
    old = {}
    p = os.path.join(CACHE, 'posts.json')
    if os.path.exists(p):
        old = {x['slug']: x for x in json.load(open(p, encoding='utf-8'))}
    posts = []
    for v in idx:
        if v['slug'] in api:
            html = api[v['slug']]['content']
        elif v['slug'] in old and old[v['slug']].get('html'):
            html = old[v['slug']]['html']
        else:
            html = page_content(v['slug'])
            time.sleep(0.5)
        posts.append({**v, 'html': html})
    posts.sort(key=lambda x: (x['date'], x['slug']), reverse=True)
    json.dump(posts, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
    print(f'{len(posts)} 則公告（介面 {sum(1 for v in idx if v["slug"] in api)} 則，網頁 {sum(1 for v in idx if v["slug"] not in api)} 則）→ {p}')


if __name__ == '__main__':
    sys.exit(main())
