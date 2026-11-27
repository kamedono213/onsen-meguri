# ひなはる温泉巡り

札幌から出発して、日本の有名な温泉39か所を日本地図の上でめぐるゲーム(PWA)。
温泉地ごとに「ご当地クイズ」と「ミニゲーム」をクリアすると温泉に入れて、旅のアルバムにページがふえる。

- 公開: https://kamedono213.github.io/onsen-meguri/
- 温泉地: 定山渓 → 登別 → 酸ヶ湯 → 乳頭 → 銀山 → 草津 → 野沢 → 箱根 → 下呂 → 有馬 → 城崎 → 白浜 → 玉造 → 道後 → 別府 → 黒川 → 指宿(前の温泉に入ると次が開く)
- ミニゲーム9種: たからさがし / ゆけむりアクション(自動で走る横スクロール、ジャンプだけ) / しんけいすいじゃく / おけキャッチ / 湯もみリズム / スキー / たまごゆで / 外湯めぐり(迷路) / 砂むし
- じっせき16こ。記録はその端末のブラウザ(localStorage)だけに保存
- ふりがな・効果音・「もどる」確認は onze.ltd/reference の共通部品

## 作り方
- `src/`(data・core・games1〜3・screens)→ `node tools/assemble.js` で `app/app.js`
- 地図: `node tools/build-map.js`(ChiriPuzzle の research/jp-prefs.geojson = Natural Earth から作る)
- ふりがな: `node D:\onze.ltd\tools\furigana\make-furi.js .`(読みの直しは furi-fix.json)。点検は `node tools/furicheck.js`
- 公開用: `node tools/build-pages.js` で `docs/`
- 確認: `node serve.js` → `node tools/shots.js [webkit]`(3つの画面サイズ)、`node tools/taptest.js`(iPhone のタップ)、`node tools/actbot2.js`(アクションが クリアできるか)
- クイズの出典は SOURCES.md


## 2026-11-28 追加
- 温泉を17→39か所に(全部の地方)。ゲームのテーマ(マリモ・川・樹氷・石段・黒部峡谷 など)と、9つの外湯の渋温泉
- アルバム・入浴の絵を、本物の温泉地の写真(Wikimedia Commons)に。作者とライセンスはタイトルの「📷 しゃしん」
- ID で記録を ネットに保存(onsenSaves/<ID>、ひなはるコレクトと同じ方式)と「🔄 こうしん」。確認は tools/cloudtest.js
- 前の温泉に入ると次が開く。入った温泉はいつでも行ける(途中に温泉を足しても進みが消えない)
