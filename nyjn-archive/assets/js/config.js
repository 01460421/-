'use strict';
/* ---------- 可以自己改的設定 ---------- */

/* 共用後端的網址（接龍、展牆、共鳴、投票、雲端同步）。
   留空：先找同網域的 /api，找不到就只存在這台裝置。
   網站和後端不在同一個網域時，填後端的網址，例如 'https://你的專案.vercel.app'
   （同時要把這個網址加進 vercel.json 的 Content-Security-Policy connect-src）。 */
const API_URL='';

/* 原版紀錄片的網址。本館已經內建放映廳，這裡留空即可；
   填了之後，放映廳會多一個「另開原版」的連結。 */
const FILM_URL='';

/* 放映廳配樂的音檔。整部片一條音軌，時間和影片對齊；換成別的檔案時，長度與章節的位置要一致。
   留空就用 assets/audio/score.mp4。載不到時會改用即時合成的環境音。 */
const SCORE_URL='';

/* 原創字體頁：本館用的「逆雨」（NiYu）字型的樣張與下載。 */
const FONT_PAGE='https://01460421.github.io/niyu/';
const BOOK_PAGE='book/';   // 館刊《量雨的人》的閱讀與下載頁，是一張獨立的靜態頁

/* 下一章。date 是台版開放的日期（台北時間）；還沒公布就留空，館裡會寫「台版還沒有公布」。
   公布之後填上 zh（章名）、ver（版本）和 date：到了那一天，字樣會自動換成「已在台版開放，本館整理中」。 */
const NEXT_CH={no:'十五',n:15,zh:'',ver:'',date:''};
/* 某個日期在台北時間是「還沒到」（soon）、「就是今天」（today）還是「已經過了」（open）。
   「下一章」的各種說法用它來換。 */
const dayState=d=>{const t=new Date(Date.now()+8*3600e3).toISOString().slice(0,10);return t<d?'soon':t===d?'today':'open'};

/* 版本：改了檔案之後把它往上加，瀏覽器和離線快取才會換新。 */
const SITE_VERSION='2.4.0';
