import { MODEL, expectedPerSix } from '../lib/gacha.js';
import { INCOME } from '../lib/plan.js';
import { esc, head, sec, pct } from '../lib/ui.js';

export default {
  render({ D }) {
    const unknown = D.chars.filter(c => !c.a).map(c => esc(c.n)).join('、');
    return `${head('關於與資料來源', '一個非官方的《重返未來：1999》台版資源中心。下面寫明每一種資料從哪裡來、怎麼算，以及還不確定的地方。')}
<div class="grid g2">
<div class="card"><h3>公告與遊戲資料</h3><p>全部來自台版官網（re1999.movergames.com）的公開公告，共 ${D.posts.length} 則。整理程式把「版本活動一覽」拆成活動、卡池、衣著與禮包，從「更新維護公告」取出維護時間、新角色、新心相與補償。首頁、公告與系統狀態會再向官網查一次最新清單，還沒整理進來的新公告標成「新」。</p></div>
<div class="card"><h3>圖片從哪裡來</h3><p>卡池、活動、衣著的圖取自官網公告的官方圖床。角色的頭像、直式卡面、立繪與靈感旗幟圖示取自 GitHub 上的社群工具站 <a href="https://github.com/windbow27/kornblume" target="_blank" rel="noopener">Kornblume</a>，從它的 GitHub Pages 站載入；台版譯名和角色編號的對照由本站的 tools/art.py 產生，108 位裡 107 位有圖。兩種圖本站都不另外存放，權利屬於遊戲官方。</p></div>
<div class="card"><h3>遊戲資料從哪裡來</h3><p>角色的技能、檔案、故事、衣著名稱與心相取自 GitHub 上的 <a href="https://github.com/St-Pavlov-Foundation/re1999-data" target="_blank" rel="noopener">re1999-data</a>（國服的遊戲設定表），用 OpenCC 從簡體轉成繁體，所以名詞可能和台版的譯名不完全一樣；洞悉與共鳴的材料表取自 Kornblume；衣著卡面、Live2D 背景、簽名與心相插畫取自 <a href="https://github.com/myssal/Reverse-1999-CN-Asset" target="_blank" rel="noopener">Reverse-1999-CN-Asset</a>。資料以固定版本（commit）讀取，由 tools/gamedata.py 產生 data/game.json；圖片只在瀏覽時載入，本站不存檔。國服的數值可能和台版不同步，請以遊戲內為準。道具、掉落關卡、術語、語音文字與留聲機的曲目資料也取自 re1999-data。留聲機只收錄曲目資料與封面，不存放也不串流任何音檔，聆聽請到官方的原聲發行平台。</p></div>
<div class="card"><h3>手提箱、編隊與兌換碼</h3><p>「我的手提箱」「編隊室」「箱子診斷」的資料只存在你的瀏覽器；分享網址把資料壓縮放在網址本身，伺服器不會收到。這組工具的功能構想參考了社群的開源工具 <a href="https://github.com/UnderLotus/r1999-roster" target="_blank" rel="noopener">r1999-roster</a> 與 <a href="https://github.com/UnderLotus/r1999-timekeeper-fleet" target="_blank" rel="noopener">r1999-timekeeper-fleet</a>（MIT 授權），介面與程式為本站自行設計撰寫。估算數值只含洞悉與等級的基礎數值；技能定位由技能說明的關鍵字自動判斷，僅供參考。兌換碼取自<a href="https://forum.gamer.com.tw/C.php?bsn=75028&amp;snA=2034" target="_blank" rel="noopener">巴哈姆特兌換碼集中串</a>，由本站伺服器每小時讀取一次，構想參考 <a href="https://github.com/UnderLotus/reverse1999-code-bot" target="_blank" rel="noopener">reverse1999-code-bot</a>；以原串與遊戲內為準。</p></div>
<div class="card"><h3>時間怎麼算</h3><p>一律用台北時間（UTC+8）。公告只寫月日，年份依版本開始日推算。「版本更新後」以那一版維護公告的結束時間計算；維護公告還沒出來的版本暫以 10:00 估算。結束時間是公告寫的那一分鐘（例如 4:59）。</p></div>
<div class="card"><h3>徵集機率</h3><p>六星 ${pct(MODEL.base6, 1)}、五星 ${pct(MODEL.base5, 1)}、四星 ${pct(MODEL.base4)}、三星 ${pct(MODEL.base3)}、二星 ${pct(MODEL.base2)}。連續 ${MODEL.softStart} 抽沒有六星，第 ${MODEL.softStart + 1} 抽起是 4%，之後每抽加 ${pct(MODEL.softStep, 1)}，第 ${MODEL.hard} 抽必出。平均 ${expectedPerSix().toFixed(2)} 抽一個六星，和社群公認的綜合機率 2.36% 一致。單 UP 限定池 50%，歪了下一個必定 UP；雙 UP 與自選池 70%（台版公告原文）。前 10 抽必出五星以上。</p>
<p class="small muted">來源：官方在 Steam 的英文公告、台版版本活動一覽的卡池說明、中文 wiki 與攻略站（3DM、九遊、18183）。有爭議的地方：早期有說保底是 80 抽，但 2.36% 只有 70 抽才算得出來；同類限時池共用墊抽（官方原文 shares the same guarantee），歪了的大保底是否跨池沒有找到明文。</p></div>
<div class="card"><h3>收入的預設值</h3><p>每日任務 ${INCOME.daily}、每週 ${INCOME.weekly}（每週任務 100，人工夢遊每月兩次各 700 與深眠域每月 700 折算）、每版本 ${INCOME.perVersion}（活動、主線、簽到、補償）、每版本 ${INCOME.ticketsPerVersion} 張獨一律；月卡折算每天 ${INCOME.monthCard}。合起來一個 42 天的版本約 65 抽，社群統計的範圍是 60 到 100 抽（週年版本多）。都可以在存雨滴規劃裡改。</p></div>
<div class="card"><h3>版本與卡池預測</h3><p>每一期只用它之前的資料，從四條規則裡挑到那時為止最準的一條預測下一版的開始日，再和實際比對；聯動版本長度不規則，不計分。卡池檔期用過去最常見的換池日切成前後兩段。官方公布以後一律以公告為準。</p></div>
<div class="card"><h3>已知的限制</h3><ul style="margin:0;padding-left:18px"><li>角色只收錄公告提到的人；公測就有的六星是從常駐池自選範圍推定的。</li><li>${unknown || '—'} 的靈感在公告裡找不到，標成「?」。</li><li>早期公告沒有逐項列出禮包與衣著價格。</li><li>拆解是程式做的，寫法特殊的段落可能分錯類；每一筆都附原公告連結。</li><li>收入與機率是公開資料的整理，實際以遊戲內公示為準。</li></ul></div>
<div class="card"><h3>權利聲明</h3><p>《重返未來：1999》的名稱、角色與遊戲內容的權利屬於深藍互動（Bluepoch），台版由魔塊遊戲（Mover Games）代理營運。本站與官方無關，只摘錄公告的事實與每段的第一句，不提供遊戲檔案或圖像，也不收集訪客資料；收藏與規劃只存在你的瀏覽器。</p></div>
</div>`;
  },
};
