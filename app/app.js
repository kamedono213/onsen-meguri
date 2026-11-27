'use strict';
// 勉強アプリ共通: 「もどる」確認スニペット。app.js の 'use strict' 直後に貼り、ROUTED をアプリに合わせる
// 「もどる」「やめる」を押したら、本当にもどるか確かめる(スマホの「戻る」操作も)。
// 画面のボタンは id="back" / id="quit"。もともと確認があるボタンは data-noconfirm をつけて除く
(() => {
  let bypass = false, ignorePop = false;
  const pass = fn => { bypass = true; fn(); setTimeout(() => { bypass = false; }, 500); };
  const ask = onYes => {
    if (document.getElementById('leave-confirm')) return;
    const d = document.createElement('div');
    d.id = 'leave-confirm'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px';
    d.innerHTML = '<div style="background:#fff;color:#222;border-radius:16px;padding:20px 18px;max-width:320px;width:100%;display:grid;gap:14px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.25)">'
      + '<b style="font-size:18px">本当にもどりますか？</b><span style="font-size:14px;color:#555">いまの続きは消えることがあります。</span>'
      + '<div style="display:flex;gap:10px"><button type="button" data-a="no" style="flex:1;padding:12px;border-radius:12px;border:1px solid #ccc;background:#fff;color:#222;font:inherit;font-weight:700">つづける</button>'
      + '<button type="button" data-a="yes" style="flex:1;padding:12px;border-radius:12px;border:0;background:#2f6fd0;color:#fff;font:inherit;font-weight:700">もどる</button></div></div>';
    d.addEventListener('click', e => {
      const a = e.target.closest('[data-a]');
      if (!a && e.target !== d) return;
      d.remove();
      if (a && a.dataset.a === 'yes') onYes();
    });
    document.body.appendChild(d);
    d.querySelector('[data-a="no"]').focus();
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('#back, #quit');
    if (!b || bypass || b.hasAttribute('data-noconfirm')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    ask(() => pass(() => b.click()));
  }, true);
  // ROUTED: このアプリが画面ごとに履歴を積むか。積まないアプリは、戻る操作を受け止める「しおり」を1つ積んでおく
  const ROUTED = false; // 画面ごとに history.pushState するアプリは true
  const guard = () => history.pushState({ leaveGuard: 1 }, '');
  if (!ROUTED) guard();
  window.addEventListener('popstate', e => {
    if (ignorePop) { ignorePop = false; e.stopImmediatePropagation(); return; }
    if (bypass) return;
    e.stopImmediatePropagation();
    if (!ROUTED) {
      const b = document.querySelector('#back, #quit');
      if (!b) { history.back(); return; }                 // メニュー画面ではそのままアプリを閉じる
      guard();
      if (b.hasAttribute('data-noconfirm')) { b.click(); return; }
      ask(() => pass(() => b.click()));
      return;
    }
    ignorePop = true; history.go(1); // いったん元の画面にとどまる
    ask(() => pass(() => history.back()));
  }, true);
})();

// ---------- ふりがな(ちりパズルと同じく、漢字の上に小さく読みを出す)
// 辞書 window.FURI は furi.js(onze.ltd/tools/furigana/make-furi.js が自動生成)。
// 画面に出た文字を自動で包むので、各画面のコードは変えなくてよい。答え合わせに使う textContent は変わらない(読みは CSS で表示)。
// 切りかえボタンは、data-furi-slot を付けた場所に自動で入る。設定はアプリごとに保存
(() => {
  const D = window.FURI || {};
  // 先頭の1文字ごとに、長い順に並べておく(文まるごと → 単語の順に当てはめる)
  const byHead = {};
  Object.keys(D).sort((a, b) => b.length - a.length).forEach(k => (byHead[k[0]] = byHead[k[0]] || []).push(k));
  const KEY = 'furi:' + location.pathname;
  let on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* 保存できなくても動く */ }
  const css = document.createElement('style');
  // アプリ側の「span に〜」という指定が効かないように、ルビの span は !important で固める
  css.textContent = '.rbw,.rb{margin:0!important;border:0!important;background:none!important;min-width:0!important;font:inherit!important;color:inherit!important;letter-spacing:inherit!important;text-indent:0!important}'
    + '.rbw{display:inline!important;padding:0!important}'
    + '.rb{display:inline-block!important;position:relative!important;padding:0!important}'
    // ふりがなありの時は行の高さを広げ、読みは行間(漢字の上のすき間)に置く。行ごとに高さがばらつかない
    + 'html.furi body{line-height:2.2}'
    + 'html.furi .rb{line-height:max(2.2em, 1em + 17px)!important}'
    + 'html.furi .rb::before{content:attr(data-rt);position:absolute;bottom:calc(50% + 1.02em);left:50%;transform:translateX(-50%);font-size:max(.5em,7.5px);font-weight:700;line-height:1.1;white-space:nowrap;letter-spacing:0;pointer-events:none}'
    + '.furi-tools{display:inline-flex;flex-wrap:wrap;gap:6px;justify-self:start;align-self:center;width:auto;flex:none;line-height:1.4}'
    + '.furi-toggle{width:auto;flex:none;line-height:1.4;border:1.5px solid rgba(127,127,127,.4);background:transparent;color:inherit;border-radius:999px;padding:4px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}'
    + '.furi-toggle[aria-pressed="true"]{border-color:currentColor}';
  document.head.appendChild(css);
  const apply = () => document.documentElement.classList.toggle('furi', on);
  apply();
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'TITLE']);
  const ok = el => {
    for (let e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (e.namespaceURI === 'http://www.w3.org/2000/svg') return false;
      if (e.classList.contains('rb') || e.classList.contains('rbw') || e.hasAttribute('data-nofuri')) return false;
      if (e.lang && !/^ja/i.test(e.lang)) return false; // 外国語の文字(中国語の漢字など)には付けない
      if (SKIP.has(e.tagName)) return false;
    }
    return true;
  };
  function wrapText(node) {
    const t = node.nodeValue;
    if (!/[一-鿿々]/.test(t)) return;
    const frag = document.createDocumentFragment();
    let last = 0, hit = false;
    for (let i = 0; i < t.length;) {
      const k = (byHead[t[i]] || []).find(x => t.startsWith(x, i));
      if (!k) { i++; continue; }
      hit = true;
      if (i > last) frag.appendChild(document.createTextNode(t.slice(last, i)));
      for (const seg of D[k]) {
        if (typeof seg === 'string') { frag.appendChild(document.createTextNode(seg)); continue; }
        const s = document.createElement('span'); s.className = 'rb'; s.dataset.rt = seg[1]; s.textContent = seg[0];
        frag.appendChild(s);
      }
      i = last = i + k.length;
    }
    if (!hit) return;
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    // 1つの span にまとめて入れる(flex や grid の中で、ルビごとに改行されないように)
    const w = document.createElement('span'); w.className = 'rbw'; w.appendChild(frag);
    node.replaceWith(w);
  }
  // 切りかえボタンを入れる箱(効果音ボタンもここに入る)
  function tools(slot) {
    let box = slot.querySelector(':scope > .furi-tools');
    if (!box) { box = document.createElement('span'); box.className = 'furi-tools'; box.setAttribute('data-nofuri', ''); slot.appendChild(box); }
    return box;
  }
  function toggleHtml() { return `<button type="button" class="furi-toggle" data-furi-toggle aria-pressed="${on}">ふりがな ${on ? 'あり' : 'なし'}</button>`; }
  function scan(root) {
    if (root.nodeType === 3) { if (ok(root.parentNode)) wrapText(root); return; }
    if (root.nodeType !== 1 || !ok(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    let n; while ((n = w.nextNode())) if (ok(n.parentNode)) list.push(n);
    list.forEach(wrapText);
    const slots = root.querySelectorAll ? [...root.querySelectorAll('[data-furi-slot]')] : [];
    if (root.hasAttribute && root.hasAttribute('data-furi-slot')) slots.push(root);
    slots.forEach(s => { if (!s.querySelector('[data-furi-toggle]')) tools(s).insertAdjacentHTML('afterbegin', toggleHtml()); });
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) scan(n); })
    .observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-furi-toggle]'); if (!b) return;
    on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (err) { /* 保存できなくても切りかわる */ }
    apply();
    document.querySelectorAll('[data-furi-toggle]').forEach(x => { x.setAttribute('aria-pressed', on); x.textContent = 'ふりがな ' + (on ? 'あり' : 'なし'); });
  });
  window.furiTools = tools;
  if (document.body) scan(document.body);
})();

// ---------- 効果音(Web Audio で合成。音声ファイルは使わない)
// SE.play('ok') のように呼ぶ。音の名前: start / select / ok / ng / star / result / perfect / land / clear / over
// SE.chain(n) は連鎖の n 段目(段ごとに高くなる)。
// 「音あり/なし」ボタンは data-furi-slot の場所に自動で入る(ふりがなボタンのとなり)。設定はアプリごとに保存
const SE = (() => {
  const KEY = 'se-muted:' + location.pathname;
  let muted = false, ctx = null;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* 保存できなくても動く */ }
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // 1音: 周波数・開始(秒)・長さ・波形・音量・(最後の周波数)
  function tone(freq, at, dur, type = 'sine', vol = 0.18, slideTo = null) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SOUNDS = {
    start: () => { tone(523, 0, 0.09, 'triangle'); tone(784, 0.08, 0.14, 'triangle'); },
    select: () => tone(660, 0, 0.06, 'triangle', 0.12),
    ok: () => { tone(880, 0, 0.12, 'sine', 0.2); tone(1319, 0.1, 0.28, 'sine', 0.2); },
    ng: () => tone(220, 0, 0.32, 'square', 0.07, 150),
    star: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.22, 'sine', 0.14)),
    result: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.11, 0.18, 'triangle')),
    perfect: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.16, 'triangle')); [1047, 1319, 1568].forEach(f => tone(f, 0.42, 0.6, 'sine', 0.1)); },
    land: () => tone(180, 0, 0.08, 'triangle', 0.16, 110),
    clear: () => { [659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.14, 'triangle')); tone(1319, 0.3, 0.45, 'sine', 0.12); },
    over: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.26, 'triangle', 0.14)),
  };
  function play(name) { if (muted || !SOUNDS[name]) return; try { SOUNDS[name](); } catch (e) { /* 音が出せない環境でも遊べる */ } }
  function chain(n) {
    if (muted) return;
    try { const f = 440 * Math.pow(2, Math.min(n - 1, 9) * 2 / 12); tone(f, 0, 0.1, 'triangle', 0.16); tone(f * 1.5, 0.07, 0.18, 'sine', 0.12); } catch (e) { /* 同上 */ }
  }
  const btn = () => `<button type="button" class="furi-toggle" data-se-toggle aria-pressed="${!muted}">${muted ? '🔇 音なし' : '🔊 音あり'}</button>`;
  function addButtons(root) {
    if (!root.querySelectorAll) return;
    const slots = [...root.querySelectorAll('[data-furi-slot]')];
    if (root.hasAttribute && root.hasAttribute('data-furi-slot')) slots.push(root);
    slots.forEach(s => { if (!s.querySelector('[data-se-toggle]')) (window.furiTools ? window.furiTools(s) : s).insertAdjacentHTML('beforeend', btn()); });
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) addButtons(n); })
    .observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-se-toggle]'); if (!b) return;
    muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (err) { /* 保存できなくても切りかわる */ }
    document.querySelectorAll('[data-se-toggle]').forEach(x => { x.setAttribute('aria-pressed', !muted); x.textContent = muted ? '🔇 音なし' : '🔊 音あり'; });
    play('select');
  });
  if (document.body) addButtons(document.body);
  return { play, chain, get muted() { return muted; } };
})();

// ---------- 温泉地のデータ(出典は SOURCES.md)
// quiz: [問題, 正解, まちがい1, まちがい2, まちがい3, 答えのあとの ひとこと]
// game: その温泉地で遊ぶゲーム。lv はむずかしさ(1〜5)
const START = { name: '札幌', yomi: 'さっぽろ', lat: 43.062, lon: 141.354 };
const ONSEN = [
  {
    id: 'jozankei', name: '定山渓温泉', yomi: 'じょうざんけい', pref: '北海道', lat: 42.968, lon: 141.165,
    water: '#9fd8e8', sky: '#bfe3ff', mark: '🍁', game: { type: 'treasure', lv: 1 },
    intro: '札幌の まちから バスで行ける、山の中の温泉。かっぱの像が あちこちに あるよ。',
    memo: 'お坊さんの 美泉定山が ひらいた温泉。名前も この人から ついた。',
    quiz: [
      ['定山渓温泉の「定山」は、だれの名前から ついた？', 'お坊さん', 'おさむらい', 'お殿さま', 'りょうしさん', '1866年、お坊さんの 美泉定山が 温泉の宿を つくったのが はじまり。'],
      ['定山渓温泉が ある まちは？', '札幌市', '函館市', '旭川市', '小樽市', '札幌市南区に ある。札幌の まん中から 車で1時間くらい。'],
      ['定山渓の まちで、あちこちに 像が ある いきものは？', 'かっぱ', 'たぬき', 'きつね', 'うさぎ', 'かっぱの像や 石碑が たくさん。バスの 名前も「かっぱライナー号」。'],
    ],
  },
  {
    id: 'akan', name: '阿寒湖温泉', yomi: 'あかんこ', pref: '北海道', lat: 43.433, lon: 144.096,
    water: '#cfe8e4', sky: '#cfe6ff', mark: '🟢', game: { type: 'memory', lv: 1, set: 'akan' },
    intro: '森に かこまれた 阿寒湖の ほとりの 温泉。湖には まんまるの マリモが いるよ。',
    memo: '阿寒湖の まんまるの マリモは、国の 特別天然記念物。',
    quiz: [
      ['阿寒湖に すんでいる、まんまるの 緑の ものは？', 'マリモ', 'ウニ', 'コケだま', 'まりも虫', 'マリモは 水草(藻)の なかま。大きくて まんまるなのが めずらしい。'],
      ['阿寒湖の マリモは、1952年に 何に えらばれた？', '特別天然記念物', '国宝', '世界遺産', '県の 花', 'それより前の 1921年に、天然記念物に なっていた。'],
      ['阿寒湖の 温泉街に ある、アイヌの 人たちの 工芸品の お店が あつまる 場所は？', 'アイヌコタン', 'アイヌタウン', 'コタンパーク', 'ユーカラ村', 'コタンは アイヌの ことばで「村」の こと。'],
    ],
  },
  {
    id: 'noboribetsu', name: '登別温泉', yomi: 'のぼりべつ', pref: '北海道', lat: 42.496, lon: 141.148,
    water: '#d9e6c8', sky: '#ffd9a8', mark: '👹', game: { type: 'action', lv: 1, theme: 'oni' },
    intro: 'ゆげが もくもく あがる「地獄谷」が ある温泉。まちには 鬼の像が たっているよ。',
    memo: 'お湯の しゅるいが 9つもあって「温泉の デパート」と よばれる。',
    quiz: [
      ['登別温泉の となりに ある、ゆげが ふきだす 谷の 名前は？', '地獄谷', '天国谷', '鬼が島', 'まぼろし谷', '地獄谷から、1日に 1万トンもの 温泉が わきでている。'],
      ['登別温泉は「温泉の ○○○」と よばれる。○○○に 入るのは？', 'デパート', 'ゆうえんち', 'がっこう', 'びょういん', 'お湯の しゅるい(泉質)が 9つも あるから。'],
      ['登別の まちで、あちこちに 像が ある のは？', '鬼', 'かっぱ', 'てんぐ', 'ゆきだるま', '地獄谷に すむ 鬼が モチーフ。'],
    ],
  },
  {
    id: 'toya', name: '洞爺湖温泉', yomi: 'とうやこ', pref: '北海道', lat: 42.566, lon: 140.818,
    water: '#cfe2f2', sky: '#ffd6b8', mark: '🌋', game: { type: 'action', lv: 1, theme: 'volcano' },
    intro: '火山の 有珠山の ふもと、大きな 洞爺湖の そばの 温泉。',
    memo: '有珠山の 噴火の あと、湖の そばから お湯が わいて 温泉に なった。',
    quiz: [
      ['洞爺湖温泉は、何が きっかけで お湯が わきはじめた？', '有珠山の 噴火', '大きな 地震', 'つなみ', '雪どけ', '1910年(明治43年)の 有珠山の 噴火の あとに わいた。'],
      ['洞爺湖の 近くで、むぎばたけが もりあがって できた 山は？', '昭和新山', '平成新山', '明治山', 'むぎ山', '昭和の 戦争中に、たった2年ほどで 畑が 山に なった。'],
      ['昭和新山が できていく ようすを、毎日 絵に 記録した 人の しごとは？', '郵便局長', 'お医者さん', '学校の 先生', 'りょうしさん', '三松正夫さんの 記録は「ミマツダイヤグラム」と よばれる。'],
    ],
  },
  {
    id: 'sukayu', name: '酸ヶ湯温泉', yomi: 'すかゆ', pref: '青森県', lat: 40.649, lon: 140.849,
    water: '#e8e3c8', sky: '#d6ecff', mark: '🦌', game: { type: 'memory', lv: 1 },
    intro: '八甲田山の 山の中に ある 一軒宿。木で できた 大きな おふろが 名物。',
    memo: '「ヒバ千人風呂」は ぜんぶ ヒバの木で できた 大きな おふろ。',
    quiz: [
      ['酸ヶ湯温泉の 大きな おふろの 名前は？', 'ヒバ千人風呂', 'ヒノキ百人風呂', 'スギ万人風呂', 'マツ十人風呂', 'ヒバという 木だけで つくられた、とても 広い おふろ。'],
      ['酸ヶ湯温泉は、昭和29年に 何の「第1号」に えらばれた？', '国民保養温泉地', '世界遺産', '国宝', '国立公園', 'からだを やすめるのに よい温泉として、国が はじめて えらんだ 温泉地の ひとつ。'],
      ['けがをした ある 動物が お湯で なおったので「○の湯」と よばれ、「すかゆ」に なったと いわれる。○は？', 'しか', 'くま', 'さる', 'つる', '「しかゆ」が なまって「すかゆ」に なったと 伝えられている。'],
    ],
  },
  {
    id: 'namari', name: '鉛温泉', yomi: 'なまり', pref: '岩手県', lat: 39.343, lon: 140.941,
    water: '#e3eef2', sky: '#e2efe0', mark: '🐒', game: { type: 'treasure', lv: 1 },
    intro: '花巻の 山おくに ある温泉。立ったまま 入る、ふかーい おふろが あるよ。',
    memo: '「白猿の湯」は ふかさ やく1.25メートル。立って 入る おふろ。',
    quiz: [
      ['鉛温泉の 名物の おふろの 名前は？', '白猿の湯', '黒熊の湯', '赤鬼の湯', '青鹿の湯', '白い さるが 木の 根もとの お湯で きずを なおしていたのを、木こりが 見つけたと つたわる。'],
      ['白猿の湯は、どうやって 入る？', '立ったまま', 'ねころんで', 'さかだちで', 'すわって', 'ふかさが やく1.25メートル。おとなでも 立って 入る。'],
      ['白猿の湯が ふかく なったのは、なぜと つたわる？', 'お湯が へるたびに ほったから', '雪が つもったから', '池だったから', 'さるが ほったから', 'お湯が わいていた 場所を そのまま おふろにして、ほりすすめた。'],
    ],
  },
  {
    id: 'nyuto', name: '乳頭温泉郷', yomi: 'にゅうとう', pref: '秋田県', lat: 39.805, lon: 140.775,
    water: '#f4f4ee', sky: '#e6f0ff', mark: '🐦', game: { type: 'catch', lv: 1, theme: 'snow' },
    intro: 'ブナの 森の おくに、7つの 宿が ある温泉。まっしろな にごり湯が あるよ。',
    memo: '「鶴の湯」は、けがをした 鶴が お湯に つかって なおしていたのが 名前の はじまり。',
    quiz: [
      ['乳頭温泉郷が ある 県は？', '秋田県', '青森県', '岩手県', '山形県', '田沢湖の ちかく、乳頭山の ふもとに ある。'],
      ['乳頭温泉郷の いちばん 古い宿「鶴の湯」。名前の もとに なった 鶴は、お湯で 何を していた？', 'けがを なおしていた', 'たまごを あたためていた', 'およぎの れんしゅう', 'さかなを つかまえていた', 'けがをした 鶴が お湯に つかって なおしていたと 伝えられている。'],
      ['鶴の湯の 名物の お湯は、どんな 色？', 'まっしろ', 'まっくろ', 'まっか', 'みどり', 'ミルクのような 白い にごり湯。'],
    ],
  },
  {
    id: 'naruko', name: '鳴子温泉', yomi: 'なるこ', pref: '宮城県', lat: 38.743, lon: 140.712,
    water: '#e6f0e8', sky: '#ffe0c8', mark: '🪆', game: { type: 'catch', lv: 1, theme: 'kokeshi' },
    intro: 'こけしの ふるさと。まちを あるくと、こけしの お店が たくさん あるよ。',
    memo: '鳴子こけしは、首を まわすと「キュッキュッ」と なる。',
    quiz: [
      ['鳴子温泉で 有名な、木で できた お人形は？', 'こけし', 'だるま', 'ひなにんぎょう', 'あかべこ', '鳴子こけしは、200年くらいの 歴史が ある。'],
      ['鳴子こけしの 首を まわすと、どうなる？', '音が なる', '光る', 'うたう', 'とれる', '頭を どうに はめこむ つくりなので、まわすと キュッと なる。'],
      ['鳴子の お湯で、旅の つかれを いやしたと つたわる 武将は？', '源義経', '織田信長', '徳川家康', '武田信玄', '平泉へ にげる とちゅうに 入ったと つたわる。「義経ゆかりの湯」が ある。'],
    ],
  },
  {
    id: 'ginzan', name: '銀山温泉', yomi: 'ぎんざん', pref: '山形県', lat: 38.570, lon: 140.531,
    water: '#cfe6f2', sky: '#2b3560', mark: '🏮', game: { type: 'action', lv: 2, theme: 'night' },
    intro: '川の りょうがわに 木の 大きな 宿が ならぶ温泉。夜は ガス灯が ともって きれい。',
    memo: '大正時代から 昭和の はじめに たてられた 木の 宿が 今も のこる。',
    quiz: [
      ['銀山温泉の 名前の もとに なったのは？', '銀が とれる 山が あった', '雪が 銀色に 光る', '銀の おけで 入る', '銀色の さかなが いる', '近くに「延沢銀山」という 銀の 山が あった。'],
      ['銀山温泉の 夜、道を てらす あかりは？', 'ガス灯', 'ちょうちんだけ', 'LEDの 電光板', 'たいまつ', '川ぞいに ガス灯が ならんで、むかしの まちなみが うかびあがる。'],
      ['銀山温泉が ある 県は？', '山形県', '宮城県', '福島県', '新潟県', '山形県 尾花沢市に ある。'],
    ],
  },
  {
    id: 'zao', name: '蔵王温泉', yomi: 'ざおう', pref: '山形県', lat: 38.167, lon: 140.399,
    water: '#e6f2d8', sky: '#dfeaff', mark: '🌲', game: { type: 'action', lv: 2, theme: 'snow' },
    intro: '冬は スキーの まち。木が 雪と 氷で おばけみたいに なる「樹氷」が 見られるよ。',
    memo: 'つよい 酸性の 硫黄の お湯。「美人の湯」と よばれる。',
    quiz: [
      ['蔵王の 冬の 山で、木が 雪と 氷に おおわれて できる ものは？', '樹氷', 'かまくら', 'つらら', '雪だるま', 'その すがたから「スノーモンスター」とも よばれる。'],
      ['蔵王温泉の お湯は、どんな お湯？', 'つよい 酸性', 'あまい', 'しょっぱい 海水', 'つめたい 水', 'つよい 酸性の 硫黄泉。「美人の湯」として 知られる。'],
      ['蔵王温泉は、むかし 何温泉と よばれていた？', '高湯', '低湯', '白湯', '長湯', '「奥州三高湯」の ひとつとして 親しまれてきた。'],
    ],
  },
  {
    id: 'iizaka', name: '飯坂温泉', yomi: 'いいざか', pref: '福島県', lat: 37.826, lon: 140.452,
    water: '#eaf0f4', sky: '#ffe3cf', mark: '🍑', game: { type: 'maze', lv: 2, goal: 4, names: ['さばこゆ', 'はこゆ', 'きりゆ', 'せんきのゆ'] },
    intro: '福島市に ある、共同浴場(みんなの おふろ)が たくさん ある 温泉。',
    memo: '鯖湖湯は、明治時代の 木の おふろやさんを そのまま つくりなおした 建物。',
    quiz: [
      ['飯坂温泉の、木で できた 古い 共同浴場の 名前は？', '鯖湖湯', '鮭湖湯', '鯛湖湯', '鮎湖湯', '明治22年(1889年)の 建物を、平成5年に つくりなおした。'],
      ['『おくのほそ道』の 旅で、飯坂の お湯に 入ったと いわれる 人は？', '松尾芭蕉', '紫式部', '清少納言', '小林一茶', '1689年、芭蕉と 曾良が 入ったと いわれている。'],
      ['鯖湖湯の お湯は、どんな お湯？', 'とても 熱い', 'こおりのように つめたい', 'ぬるま湯', '水', 'いちばん ぬるいと いわれても、かなり 熱い。'],
    ],
  },
  {
    id: 'nasu', name: '那須湯本温泉', yomi: 'なすゆもと', pref: '栃木県', lat: 37.120, lon: 139.973,
    water: '#eef0d8', sky: '#ffe4c4', mark: '🦊', game: { type: 'egg', lv: 2 },
    intro: '那須の 山の 温泉。近くには、九尾の きつねの 伝説が ある「殺生石」が あるよ。',
    memo: '「鹿の湯」は、きずついた 鹿が お湯で きずを いやしていた ことから ついた 名前。',
    quiz: [
      ['那須湯本の いちばん 古い おふろの 名前は？', '鹿の湯', '熊の湯', '鶴の湯', '猿の湯', 'かりの とちゅう、きずついた 鹿が 温泉で からだを いやしていたと つたわる。'],
      ['殺生石に つたわる 伝説の ようかいは？', '九尾の きつね', 'かっぱ', 'てんぐ', 'ろくろくび', 'インドや 中国を あらした 九尾の きつねが 石に なったと いわれる。'],
      ['那須湯本温泉が ある 県は？', '栃木県', '群馬県', '茨城県', '福島県', '鹿の湯は、栃木県で いちばん 古い 温泉と いわれる。'],
    ],
  },
  {
    id: 'ikaho', name: '伊香保温泉', yomi: 'いかほ', pref: '群馬県', lat: 36.497, lon: 138.919,
    water: '#d8a46a', sky: '#ffe2c0', mark: '🪜', game: { type: 'action', lv: 2, theme: 'steps' },
    intro: '温泉街の まん中に、長い 石段が つづいている 温泉。',
    memo: '石段は ぜんぶで 365段。1年の 日の 数と 同じ。',
    quiz: [
      ['伊香保温泉の 石段は ぜんぶで 何段？', '365段', '100段', '1000段', '47段', '「1年 365日、にぎわうように」という ねがいが こめられていると いう。'],
      ['伊香保の、鉄分を ふくんだ 茶色の お湯の 名前は？', '黄金の湯', '白銀の湯', '赤銅の湯', '虹の湯', '無色とうめいの お湯は「白銀の湯」。'],
      ['伊香保温泉が ある 県は？', '群馬県', '長野県', '栃木県', '埼玉県', '草津と 同じ 群馬県。'],
    ],
  },
  {
    id: 'kusatsu', name: '草津温泉', yomi: 'くさつ', pref: '群馬県', lat: 36.623, lon: 138.596,
    water: '#bfe8d8', sky: '#cfe9ff', mark: '🪵', game: { type: 'rhythm', lv: 2 },
    intro: 'まちの まん中で、熱い お湯が 湯けむりを あげて ながれる「湯畑」が ある温泉。',
    memo: 'お湯が 熱いので、板で かきまぜて さます「湯もみ」が 名物。',
    quiz: [
      ['草津温泉の まちの まん中に ある、お湯が ながれる 場所の 名前は？', '湯畑', '湯田んぼ', '湯の池', '湯の川', '源泉の お湯を 木の といに ながして、すこし さましている。'],
      ['草津の「湯もみ」は、何の ために する？', '熱い お湯を さます', 'お湯を あたためる', 'お湯の 色を かえる', 'においを つける', '長い 板で お湯を かきまぜて、入れる 温度まで さます。'],
      ['草津温泉が 日本一と いわれているのは？', '自然に わきでる お湯の 量', 'まちの 人の 数', '旅館の 高さ', 'おみやげの 数', '自然に わきでる お湯の 量が、日本で いちばん 多いと いわれる。'],
    ],
  },
  {
    id: 'yuzawa', name: '越後湯沢温泉', yomi: 'えちごゆざわ', pref: '新潟県', lat: 36.935, lon: 138.810,
    water: '#e8f0f6', sky: '#e8eef8', mark: '📕', game: { type: 'ski', lv: 2 },
    intro: '雪が たくさん ふる スキーの まち。新幹線で すぐ 来られるよ。',
    memo: '川端康成は、湯沢の 宿に とまって 小説『雪国』を 書いた。',
    quiz: [
      ['越後湯沢で 書かれた、川端康成の 小説は？', '雪国', '坊っちゃん', '走れメロス', '吾輩は猫である', '宿には、川端康成が とまった へやが 資料室として のこる。'],
      ['越後湯沢温泉が ある 県は？', '新潟県', '長野県', '山形県', '富山県', '「越後」は 新潟県の むかしの 名前。'],
      ['『雪国』を 書いた 川端康成が とまっていた 宿の お湯は、何と よばれる？', '卵の湯', '雪の湯', '本の湯', '星の湯', '源泉かけ流しの お湯で、「卵の湯」とも よばれている。'],
    ],
  },
  {
    id: 'nozawa', name: '野沢温泉', yomi: 'のざわ', pref: '長野県', lat: 36.922, lon: 138.446,
    water: '#d6eef0', sky: '#e8f3ff', mark: '⛷️', game: { type: 'ski', lv: 2 },
    intro: 'スキー場の ふもとに ある温泉の 村。村の 人が まもる おふろが あちこちに あるよ。',
    memo: '村の中に 13の 外湯(みんなの おふろ)が ある。',
    quiz: [
      ['野沢温泉の 村に ある 外湯(みんなが 入れる おふろ)は いくつ？', '13', '3', '7', '100', '13の 外湯は、村の 人たちの「湯仲間」が そうじして まもっている。'],
      ['野沢温泉の いちばん 熱い 源泉「麻釜」で、村の 人が ゆでる 野菜は？', '野沢菜', 'じゃがいも', 'とうもろこし', 'トマト', '90度ちかい お湯で、野沢菜や たまごを ゆでる。'],
      ['野沢温泉が ある 県は？', '長野県', '新潟県', '群馬県', '富山県', '長野県の 北の はし、新潟県の ちかく。'],
    ],
  },
  {
    id: 'shibu', name: '渋温泉', yomi: 'しぶ', pref: '長野県', lat: 36.734, lon: 138.426,
    water: '#c8a070', sky: '#e4ecff', mark: '🐵', game: { type: 'maze', lv: 3, goal: 9, names: ['はつゆ', 'ささのゆ', 'わたのゆ', 'たけのゆ', 'まつのゆ', 'めあらいのゆ', 'ななくりのゆ', 'しんめいたき', 'おおゆ'] },
    intro: '石だたみの まちに、9つの 外湯が ある 温泉。近くには、おさるさんが 温泉に 入る 場所も あるよ。',
    memo: '9つの 外湯を ぜんぶ まわる「九湯めぐり」。さいごは「大湯」。',
    quiz: [
      ['渋温泉の、9つの 外湯を まわる ことを 何と いう？', '九湯めぐり', '七湯めぐり', '十湯さんぽ', '百湯めぐり', 'スタンプを あつめて、さいごに お寺(渋高薬師)に おまいりする。'],
      ['九湯めぐりの さいごに 入る、いちばん 大きい 外湯は？', '大湯', '初湯', '笹の湯', '竹の湯', '9番目の 大湯。ほかの 湯と ちがって 茶色の お湯。'],
      ['近くの「地獄谷野猿公苑」で、温泉に 入る いきものは？', 'サル', 'クマ', 'シカ', 'キツネ', '「スノーモンキー」と よばれ、世界じゅうから 見に くる。'],
    ],
  },
  {
    id: 'unazuki', name: '宇奈月温泉', yomi: 'うなづき', pref: '富山県', lat: 36.814, lon: 137.585,
    water: '#d6f0ee', sky: '#d8ecff', mark: '🚃', game: { type: 'action', lv: 3, theme: 'gorge' },
    intro: '黒部峡谷の 入り口に ある 温泉。トロッコ電車の 駅が すぐ そばだよ。',
    memo: 'お湯は、黒部川の 上流の 黒薙温泉から 引いてきている。',
    quiz: [
      ['宇奈月温泉から 黒部峡谷の おくへ 走る 電車は？', 'トロッコ電車', '新幹線', 'モノレール', 'ちかてつ', '日本で いちばん ふかい V字の 谷を 走る。'],
      ['宇奈月温泉の お湯は、どこから 引いている？', '黒薙温泉', '草津温泉', '海', '雪どけ水', '黒部川の 上流に ある 黒薙温泉が 源泉。'],
      ['宇奈月温泉が ある 県は？', '富山県', '石川県', '新潟県', '岐阜県', '1923年(大正12年)に ひらかれた 温泉。'],
    ],
  },
  {
    id: 'yamanaka', name: '山中温泉', yomi: 'やまなか', pref: '石川県', lat: 36.244, lon: 136.374,
    water: '#e0eef0', sky: '#ffe8d8', mark: '🌉', game: { type: 'treasure', lv: 3 },
    intro: '谷川に そった 温泉。ヒノキで できた「こおろぎ橋」が あるよ。',
    memo: '松尾芭蕉が 8泊して、お湯を ほめる 句を よんだ。',
    quiz: [
      ['山中温泉の 谷に かかる、ヒノキの 橋の 名前は？', 'こおろぎ橋', 'すずむし橋', 'ほたる橋', 'かえる橋', 'いまの 橋は 2019年(令和元年)に かけられた 4代目。'],
      ['山中温泉に 8泊した、俳句で 有名な 人は？', '松尾芭蕉', '小林一茶', '正岡子規', '与謝蕪村', '『おくのほそ道』の とちゅうに とまった。'],
      ['山中温泉の 総湯(みんなの おふろ)の 名前は？', '菊の湯', '桜の湯', '梅の湯', 'ゆりの湯', '芭蕉の 句「山中や 菊はたおらぬ 湯の匂」から ついた。'],
    ],
  },
  {
    id: 'gero', name: '下呂温泉', yomi: 'げろ', pref: '岐阜県', lat: 35.806, lon: 137.243,
    water: '#d8f0ec', sky: '#d4eaff', mark: '🐸', game: { type: 'treasure', lv: 2 },
    intro: '飛騨川ぞいの 温泉の まち。「げろ」の 音から、カエルの かざりが たくさん あるよ。',
    memo: '草津・有馬と ならぶ「日本三名泉」の ひとつ。',
    quiz: [
      ['下呂温泉・草津温泉・有馬温泉を あわせて 何と よぶ？', '日本三名泉', '日本三大夜景', '日本三名城', '日本三景', '江戸時代の 学者 林羅山が、この3つを すぐれた 温泉と 書いた。'],
      ['下呂の まちで、あちこちに かざられている いきものは？', 'カエル', 'ペンギン', 'ライオン', 'クジラ', '「げろ」が カエルの なき声「ゲロゲロ」に にているから。'],
      ['下呂温泉の 伝説で、温泉の 場所を 教えた 鳥は？', '白鷺', 'カラス', 'ペンギン', 'ニワトリ', '川原に おりた 1わの 白鷺が、お湯の わく 場所を 教えたと 伝えられている。'],
    ],
  },
  {
    id: 'hakone', name: '箱根温泉', yomi: 'はこね', pref: '神奈川県', lat: 35.244, lon: 139.021,
    water: '#e6dcc8', sky: '#cfe4ff', mark: '🥚', game: { type: 'egg', lv: 2 },
    intro: '山の あちこちに 温泉が ある 箱根。大涌谷では、ゆげの 中で 黒い たまごが つくられる。',
    memo: '黒たまごは「1こ 食べると 7年 長生きする」と いわれる。',
    quiz: [
      ['大涌谷の 名物「黒たまご」。1こ 食べると 何年 長生きすると いわれている？', '7年', '1年', '100年', '3日', 'えんぎものとして「寿命が 7年 のびる」と いわれている。'],
      ['黒たまごの からが 黒く なるのは なぜ？', 'お湯の 鉄と 硫黄が くっつくから', 'すみを ぬっているから', 'こげているから', '黒い にわとりの たまごだから', '温泉の 鉄分と 硫化水素が くっついて、からが 黒く なる。中は ふつうの ゆでたまご。'],
      ['箱根が ある 県は？', '神奈川県', '静岡県', '山梨県', '東京都', '神奈川県の 西の はしに ある。'],
    ],
  },
  {
    id: 'atami', name: '熱海温泉', yomi: 'あたみ', pref: '静岡県', lat: 35.096, lon: 139.072,
    water: '#c8ecf4', sky: '#bfe4ff', mark: '🌊', game: { type: 'catch', lv: 3, theme: 'beach' },
    intro: '海の そばの 大きな 温泉の まち。東京から 新幹線で すぐ。',
    memo: '海の 中から お湯が わいて、海が 熱く なったから「あつうみ」→「あたみ」。',
    quiz: [
      ['「熱海」という 名前の もとに なった 言い伝えは？', '海が お湯で 熱く なった', '夏が とても 暑い', '火山が 海に ある', '熱い 魚が とれる', '「あつうみが崎」と よばれ、それが「あたみ」に なったと いわれる。'],
      ['熱海の お湯に 入りに きた、江戸幕府を ひらいた 人は？', '徳川家康', '豊臣秀吉', '織田信長', '坂本龍馬', '家康は 熱海に 何度か 来て、お湯に 入った。'],
      ['熱海に ある、お湯が いきおいよく ふきだす 場所は？', '大湯間欠泉', '大湯の滝', '熱海の噴水', 'お湯の池', 'むかしから 熱い お湯が ふきだす 場所として 知られ、熱海の 温泉の はじまりの 場所とも いわれる。'],
    ],
  },
  {
    id: 'totsukawa', name: '十津川温泉', yomi: 'とつかわ', pref: '奈良県', lat: 33.993, lon: 135.792,
    water: '#d0ece6', sky: '#d6eaff', mark: '🌁', game: { type: 'ski', lv: 3 },
    intro: '日本で いちばん 広い 村、十津川村の 温泉。長い つり橋が あるよ。',
    memo: '村の 温泉は、ぜんぶ 源泉かけ流し(わいた お湯を そのまま つかう)。',
    quiz: [
      ['十津川村は、日本で いちばん 何な 村？', '広い', '小さい', '人が 多い', '寒い', '奈良県の いちばん 南に ある、とても 広い 村。'],
      ['十津川村の「谷瀬の吊り橋」の 長さは？', '297メートル', '30メートル', '3キロメートル', '1メートル', '高さは 54メートル。歩くと ゆれる。'],
      ['十津川温泉郷の おふろの お湯の つかいかたは？', '源泉かけ流し', '水道の お湯', 'わかした 水', '海水', 'お湯の 量が 多いので、わいた お湯を そのまま つかっている。'],
    ],
  },
  {
    id: 'shirahama', name: '白浜温泉', yomi: 'しらはま', pref: '和歌山県', lat: 33.680, lon: 135.346,
    water: '#a8e0f0', sky: '#a8d8ff', mark: '🐼', game: { type: 'catch', lv: 2, theme: 'beach' },
    intro: '白い すなはまの 海の そばの 温泉。海の すぐ 横の 岩の 上の 露天風呂も あるよ。',
    memo: '道後・有馬と ならぶ「日本三古湯」の ひとつ。',
    quiz: [
      ['白浜温泉・道後温泉・有馬温泉を あわせて 何と よぶ？', '日本三古湯', '日本三名泉', '日本三秘湯', '日本三大祭り', 'どれも、とても 古い 本に 書かれている 古い 温泉。'],
      ['白浜温泉の「崎の湯」は、どこに ある 露天風呂？', '海の すぐ そばの 岩場', '山の てっぺん', 'ビルの おくじょう', 'どうくつの 中', '太平洋の 波が すぐ 目の 前に くる 岩の 上の おふろ。'],
      ['白浜の 動物園「アドベンチャーワールド」で 人気の 動物は？', 'ジャイアントパンダ', 'コアラ', 'ゴリラ', 'ホッキョクグマ', 'たくさんの パンダが ここで 生まれ、そだった。'],
    ],
  },
  {
    id: 'arima', name: '有馬温泉', yomi: 'ありま', pref: '兵庫県', lat: 34.797, lon: 135.247,
    water: '#c98a4a', sky: '#ffe2c4', mark: '🏯', game: { type: 'action', lv: 3, theme: 'gold' },
    intro: '神戸の 山の 中に ある、とても 古い 温泉。茶色い お湯と 透明な お湯が あるよ。',
    memo: '茶色い「金泉」と、透明な「銀泉」。豊臣秀吉も 何回も 来た。',
    quiz: [
      ['有馬温泉の 茶色い お湯の 名前は？', '金泉', '銅泉', '茶泉', '赤泉', '鉄分が 空気に ふれて 茶色く なる。透明な お湯は「銀泉」。'],
      ['有馬温泉に 何回も 来た、戦国時代の 人は？', '豊臣秀吉', '織田信長', '徳川家康', '武田信玄', '秀吉は 有馬を 気に入って、温泉の まちを なおすのにも 力を かした。'],
      ['有馬温泉が ある 市は？', '神戸市', '大阪市', '京都市', '奈良市', '兵庫県 神戸市北区に ある。'],
    ],
  },
  {
    id: 'kinosaki', name: '城崎温泉', yomi: 'きのさき', pref: '兵庫県', lat: 35.625, lon: 134.811,
    water: '#cfe7f5', sky: '#ffe6ef', mark: '👘', game: { type: 'maze', lv: 3, goal: 7 },
    intro: 'ゆかたを 着て、まちの 外湯を めぐって あるく 温泉。やなぎの 並木が きれい。',
    memo: '7つの 外湯を めぐる「外湯めぐり」が 名物。',
    quiz: [
      ['城崎温泉の まちに ある 外湯の 数は？', '7つ', '2つ', '20', '50', 'ゆかたで 7つの 外湯を めぐるのが 城崎の たのしみかた。'],
      ['城崎温泉で けがの ようじょうを した 作家 志賀直哉が 書いた 作品は？', '城の崎にて', '坊っちゃん', '走れメロス', '雪国', '電車に はねられた けがを なおす ために、城崎に とまった ときの ことを 書いた。'],
      ['城崎温泉が ある 県は？', '兵庫県', '鳥取県', '京都府', '島根県', '兵庫県 豊岡市。日本海に ちかい。'],
    ],
  },
  {
    id: 'misasa', name: '三朝温泉', yomi: 'みささ', pref: '鳥取県', lat: 35.410, lon: 133.857,
    water: '#e0f0ea', sky: '#ffe4d0', mark: '🐺', game: { type: 'memory', lv: 2, set: 'misasa' },
    intro: '川の そばの 温泉。橋の たもとに「河原風呂」が あるよ。',
    memo: '「3回 朝を むかえると 元気に なる」から 三朝(みささ)。',
    quiz: [
      ['三朝温泉の 名前の もとに なった 言い伝えは？', '3回 朝を むかえると 元気に なる', '3つの 山が ある', '朝に 3回 わく', '3人の 子が 見つけた', '三晩 とまって 3回目の 朝を むかえるころ、元気に なると いわれる。'],
      ['三朝温泉を 見つけた 人を みちびいたと つたわる 動物は？', '白い おおかみ', '白い へび', 'くろい ねこ', 'きんいろの とり', '「株湯」には、大久保左馬之祐と 老いた おおかみの 銅像が ある。'],
      ['三朝温泉の お湯に 多く ふくまれる ものは？', 'ラドン', '塩', 'さとう', '鉄', '世界でも 有数の、ラドンを 多く ふくむ 温泉。'],
    ],
  },
  {
    id: 'yubara', name: '湯原温泉', yomi: 'ゆばら', pref: '岡山県', lat: 35.192, lon: 133.680,
    water: '#d6eef2', sky: '#e0f0ff', mark: '🦎', game: { type: 'catch', lv: 3, theme: 'river' },
    intro: 'ダムの 下の 川原に、大きな 露天風呂「砂湯」が ある 温泉。',
    memo: '「はんざき」は オオサンショウウオの こと。湯原には はんざきセンターが ある。',
    quiz: [
      ['湯原温泉の 川原の 露天風呂の 名前は？', '砂湯', '石湯', '岩湯', '泥湯', '昭和52年の 露天風呂番付で「西の横綱」に えらばれた。'],
      ['湯原で「はんざき」と よばれる いきものは？', 'オオサンショウウオ', 'ナマズ', 'カエル', 'ウナギ', '国の 特別天然記念物。からだが 半分に さけても 生きていると いわれた ことから。'],
      ['砂湯は どこに ある？', 'ダムの 下の 川ぞい', '山の てっぺん', '海の 中', 'ビルの 屋上', '湯原ダムの 下、旭川ぞいに ある。'],
    ],
  },
  {
    id: 'iya', name: '祖谷温泉', yomi: 'いや', pref: '徳島県', lat: 33.876, lon: 133.835,
    water: '#d2ecdc', sky: '#d8ecff', mark: '🌿', game: { type: 'maze', lv: 3, goal: 3, names: ['かずらばし', 'びわのたき', 'ろてんぶろ'] },
    intro: 'ふかい 谷の 温泉。植物の つるで できた「かずら橋」が あるよ。',
    memo: 'かずら橋は、3年に 1度 かけかえる。',
    quiz: [
      ['祖谷の かずら橋は、何で できている？', '植物の つる', '鉄', 'コンクリート', 'ロープ', 'じょうぶで くさりにくい シラクチカズラの つるで つくる。'],
      ['かずら橋は、何年に 1度 かけかえる？', '3年', '1年', '10年', '100年', 'かけかえには、つるが やく6トンも いる。'],
      ['かずら橋の 長さは？', '45メートル', '4メートル', '450メートル', '4キロメートル', '下を 見ると、川が すけて 見える。'],
    ],
  },
  {
    id: 'dogo', name: '道後温泉', yomi: 'どうご', pref: '愛媛県', lat: 33.852, lon: 132.786,
    water: '#d6ecf6', sky: '#ffe9c8', mark: '🏛️', game: { type: 'action', lv: 4, theme: 'dogo' },
    intro: '3000年の 歴史が あると いわれる 温泉。木で できた 大きな「道後温泉本館」が シンボル。',
    memo: '道後温泉本館は 国の 重要文化財。夏目漱石の『坊っちゃん』にも 出てくる。',
    quiz: [
      ['道後温泉が 出てくる、夏目漱石の 小説は？', '坊っちゃん', '吾輩は猫である', '走れメロス', '銀河鉄道の夜', '主人公が 毎日のように 道後の 温泉に 通う。'],
      ['道後温泉本館は、国の 何に なっている？', '重要文化財', '世界遺産', '国立公園', '天然記念物', '1994年に、公衆浴場として はじめて 国の 重要文化財に なった。'],
      ['道後温泉が ある 県は？', '愛媛県', '香川県', '高知県', '徳島県', '愛媛県 松山市に ある。'],
    ],
  },
  {
    id: 'tamatsukuri', name: '玉造温泉', yomi: 'たまつくり', pref: '島根県', lat: 35.418, lon: 133.013,
    water: '#e0f3ea', sky: '#e5ecff', mark: '📿', game: { type: 'memory', lv: 2 },
    intro: '川ぞいの 古い 温泉。むかし、ここで まがたまが つくられていたよ。',
    memo: '奈良時代の『出雲国風土記』に「神の湯」と 書かれている。',
    quiz: [
      ['玉造温泉の「玉」は 何の こと？', 'まがたま', 'たまご', 'ビーだま', 'ボール', 'このあたりで とれる 石で、まがたま(かざりの 玉)が つくられていた。'],
      ['奈良時代の『出雲国風土記』で、玉造温泉は 何と 書かれている？', '神の湯', '鬼の湯', '龍の湯', '姫の湯', '一度 入れば きれいに なり、二度 入れば どんな 病も なおる と 書かれている。'],
      ['玉造温泉が ある 県は？', '島根県', '鳥取県', '山口県', '広島県', '島根県 松江市に ある。'],
    ],
  },
  {
    id: 'yuda', name: '湯田温泉', yomi: 'ゆだ', pref: '山口県', lat: 34.161, lon: 131.457,
    water: '#e6eef8', sky: '#ffe4cc', mark: '🦊', game: { type: 'egg', lv: 3 },
    intro: '山口市の まん中の 温泉。まちの あちこちに 白い きつねの 像が あるよ。',
    memo: '白い きつねが きずついた 足を お湯に つけていたのが はじまりと つたわる。',
    quiz: [
      ['湯田温泉の はじまりに 出てくる 動物は？', '白い きつね', '白い さる', '白い しか', '白い うま', 'お寺の 池に きずついた 足を ひたしに きた 白狐が いたと つたわる。'],
      ['白狐の あと、お湯を 見つけたのは だれ？', 'お寺の おしょうさん', 'りょうし', 'おとのさま', 'こども', '池の 水が あたたかいので ほったら、お湯が わきだしたと いう。'],
      ['湯田温泉が ふるさとの 詩人は？', '中原中也', '宮沢賢治', '北原白秋', '石川啄木', '湯田温泉は、たくさんの 文化人に 愛された 温泉。'],
    ],
  },
  {
    id: 'beppu', name: '別府温泉', yomi: 'べっぷ', pref: '大分県', lat: 33.315, lon: 131.478,
    water: '#7fc8e8', sky: '#ffdcc0', mark: '♨️', game: { type: 'egg', lv: 4 },
    intro: 'まちの あちこちから ゆげが 上がる 温泉の まち。青や 赤の「地獄」を めぐれるよ。',
    memo: '源泉の 数も、わきでる お湯の 量も 日本一。',
    quiz: [
      ['別府温泉が 日本一なのは？', '源泉の 数と お湯の 量', '雪の 量', '旅館の 古さ', 'おふろの 深さ', '別府には 2000を こえる 源泉が あり、お湯の 量も 日本一。'],
      ['別府の「地獄めぐり」で、まっかな 色を した 地獄は？', '血の池地獄', '海地獄', '白池地獄', '坊主地獄', '赤い ねんどが まざって まっかに 見える。海地獄は コバルトブルー。'],
      ['別府温泉が ある 県は？', '大分県', '熊本県', '宮崎県', '福岡県', '大分県 別府市。'],
    ],
  },
  {
    id: 'yufuin', name: '由布院温泉', yomi: 'ゆふいん', pref: '大分県', lat: 33.266, lon: 131.369,
    water: '#d8eef0', sky: '#ffe8d4', mark: '🐟', game: { type: 'treasure', lv: 4 },
    intro: '由布岳の ふもとの 温泉。冬の 朝は 湖から 湯気が たちのぼるよ。',
    memo: '金鱗湖は、魚の うろこが 夕日で 金色に 光ったから ついた 名前。',
    quiz: [
      ['由布院の 湖「金鱗湖」の 名前の もとは？', '魚の うろこが 金色に 光った', '金が とれた', '金色の 花が さいた', 'お金が しずんでいた', '1884年、学者の 毛利空桑が 名づけたと つたわる。'],
      ['金鱗湖の 底から わいているのは？', '水と 温泉', '油', 'すな', 'ジュース', '水が あたたかいので、冬の 朝は 湯気が たつ。'],
      ['由布院温泉の そばに そびえる 山は？', '由布岳', '富士山', '阿蘇山', '桜島', '高さ 1583メートル。金鱗湖も むかしは「岳本の池」と よばれた。'],
    ],
  },
  {
    id: 'kurokawa', name: '黒川温泉', yomi: 'くろかわ', pref: '熊本県', lat: 33.083, lon: 131.140,
    water: '#d4ead8', sky: '#e2f2e0', mark: '🪪', game: { type: 'maze', lv: 4, goal: 3 },
    intro: '山の 中の 小さな 温泉の まち。木の 手形で 露天風呂を めぐれるよ。',
    memo: '木の「入湯手形」1まいで、すきな 露天風呂に 3か所 入れる。',
    quiz: [
      ['黒川温泉の「入湯手形」は 何で できている？', '木', '紙', '鉄', 'ガラス', '杉や ひのきの 間伐材(育てる ために 切った 木)で つくられている。'],
      ['入湯手形 1まいで、露天風呂に 何か所 入れる？', '3か所', '1か所', '10か所', 'ぜんぶ', 'すきな 3か所を えらんで 入れる。'],
      ['黒川温泉が ある 県は？', '熊本県', '大分県', '鹿児島県', '長崎県', '熊本県 南小国町。阿蘇の 北に ある。'],
    ],
  },
  {
    id: 'ureshino', name: '嬉野温泉', yomi: 'うれしの', pref: '佐賀県', lat: 33.100, lon: 129.996,
    water: '#e4f2e6', sky: '#ffeed8', mark: '🍵', game: { type: 'memory', lv: 3, set: 'ureshino' },
    intro: 'おふろに 入ると はだが すべすべに なる「美肌の湯」。お茶も 有名だよ。',
    memo: '名物は、温泉の お湯で にる「温泉湯どうふ」。とろとろに なる。',
    quiz: [
      ['嬉野温泉は「日本三大 ○○の湯」の ひとつ。○○は？', '美肌', 'あつい', 'ながい', 'しょっぱい', 'はだが すべすべに なると いわれる。'],
      ['嬉野温泉の 名物 料理は？', '温泉湯どうふ', '温泉ラーメン', '温泉カレー', '温泉ピザ', '温泉の お湯で にると、とうふが とろりと とける。'],
      ['「うれしの」という 名前に つながる 言い伝えに 出てくる 鳥は？', '鶴', 'からす', 'すずめ', 'にわとり', 'きずついた 鶴が お湯で なおったのを 見て「あな、うれしの」と 言ったと つたわる。'],
    ],
  },
  {
    id: 'unzen', name: '雲仙温泉', yomi: 'うんぜん', pref: '長崎県', lat: 32.744, lon: 130.264,
    water: '#e6ecd8', sky: '#ffdcb8', mark: '💨', game: { type: 'egg', lv: 4 },
    intro: '山の 上の 温泉。もくもく 湯気が ふきだす「雲仙地獄」が あるよ。',
    memo: '雲仙は、1934年に 日本で さいしょに 国立公園に なった 場所の ひとつ。',
    quiz: [
      ['雲仙温泉の、湯気が ふきだす 場所の 名前は？', '雲仙地獄', '雲仙天国', '雲仙砂漠', '雲仙の滝', '火山の 力を 近くで 感じられる 場所。'],
      ['1934年、雲仙は 日本で さいしょの 何に なった？', '国立公園', '世界遺産', '国宝', '動物園', '瀬戸内海・霧島と いっしょに、日本で さいしょの 国立公園に なった。'],
      ['雲仙温泉が ある 県は？', '長崎県', '熊本県', '佐賀県', '福岡県', 'いまは「雲仙天草国立公園」と いう。'],
    ],
  },
  {
    id: 'kirishima', name: '霧島温泉', yomi: 'きりしま', pref: '鹿児島県', lat: 31.890, lon: 130.768,
    water: '#e0eee4', sky: '#ffe0c4', mark: '💑', game: { type: 'action', lv: 4, theme: 'volcano' },
    intro: '霧島の 山の 温泉。坂本龍馬と お龍が おとずれた ことで 知られるよ。',
    memo: '1866年の 龍馬と お龍の 霧島の 旅は「日本で さいしょの 新婚旅行」と いわれる。',
    quiz: [
      ['霧島へ きずを なおしに 来た、幕末の 人は？', '坂本龍馬', '徳川家康', '聖徳太子', '野口英世', '寺田屋で けがを した あと、お龍と いっしょに 来た。'],
      ['龍馬と お龍の 霧島の 旅は、何と いわれている？', '日本で さいしょの 新婚旅行', '日本で さいしょの 遠足', '日本で さいしょの 登山', '日本で さいしょの キャンプ', 'ただし、けがを なおすのが 目当てだったと いう 見方も ある。'],
      ['龍馬が 入ったと される 温泉の 名前は？', '塩浸温泉', '砂むし温泉', '黒たまご温泉', '金泉', 'いまは「塩浸温泉龍馬公園」に なっている。'],
    ],
  },
  {
    id: 'ibusuki', name: '指宿温泉', yomi: 'いぶすき', pref: '鹿児島県', lat: 31.236, lon: 130.643,
    water: '#e8d8b8', sky: '#ffe0b0', mark: '🏖️', game: { type: 'sand', lv: 5 },
    intro: '九州の いちばん 南の 温泉。あたたかい すなに うまる「砂むし温泉」が 名物。',
    memo: '浴衣を 着て、温泉の 熱で あたたかい すなを かけてもらう。',
    quiz: [
      ['指宿温泉の 名物は？', '砂むし温泉', '雪見風呂', '泥風呂', '氷風呂', '温泉で あたたまった すなを、からだに かけて もらう。'],
      ['指宿から 見える、富士山のような 形の 山は？', '開聞岳', '桜島', '阿蘇山', '雲仙岳', '形が きれいなので「薩摩富士」と よばれる。'],
      ['指宿温泉が ある 県は？', '鹿児島県', '宮崎県', '沖縄県', '熊本県', '薩摩半島の 南の はしに ある。'],
    ],
  },
];
// ゲームの名前と、あそびかた
const GAMES = {
  treasure: { name: 'たからさがし', icon: '🔎', how: 'おふろやさんの 中から、さがす ものを ぜんぶ 見つけよう。ゆげを こすると 下が 見えるよ。' },
  action: { name: 'ゆけむりアクション', icon: '🏃', how: '自動で 走るよ。ジャンプ(画面の どこを タップしても OK)で 穴・段・てき・湯けむりを とびこえよう。長く おすと 高く とべる。てきは 上から ふむと たおせる。のれんまで 行けば クリア！' },
  memory: { name: 'しんけいすいじゃく', icon: '🃏', how: 'カードを 2まい めくって、同じ えを そろえよう。' },
  catch: { name: 'おけキャッチ', icon: '🪣', how: 'おけを うごかして、おふろの 道具を キャッチ！ 石や つららに あたると ハートが へるよ。' },
  rhythm: { name: '湯もみリズム', icon: '🎵', how: 'マークが 線に かさなった ときに タップ！ リズムに あわせて お湯を ももう。' },
  ski: { name: 'スキーで 外湯へ', icon: '⛷️', how: '左右に うごいて 木を よけながら、旗の 間を とおろう。' },
  egg: { name: 'たまごゆで', icon: '🥚', how: 'たまごを お湯に 入れて、ちょうどよく ゆだった ときに 引き上げよう。早すぎても おそすぎても だめ。' },
  maze: { name: '外湯めぐり', icon: '🗺️', how: 'まちを あるいて、外湯を ぜんぶ まわろう。のぼせる前に ゴールへ！' },
  sand: { name: '砂むし', icon: '🏖️', how: 'すなから 出てきた お客さんに すなを かけよう。カニは タップしちゃ だめ。' },
};

// tools/fetch-photos.js が作る(手で直さない)
const PHOTO = {"jozankei":{"license":"Public domain","artist":"(作者の記載なし)","page":"https://commons.wikimedia.org/wiki/File:TsukimiBashi2004-12.jpg","file":"TsukimiBashi2004-12.jpg"},"akan":{"license":"Public domain","artist":"Soica2001 (talk)","page":"https://commons.wikimedia.org/wiki/File:Mt._Oakan_from_Akanko_spa.JPG","file":"Mt._Oakan_from_Akanko_spa.JPG"},"noboribetsu":{"license":"CC BY-SA 3.0","artist":"User:欅","page":"https://commons.wikimedia.org/wiki/File:Noboribetsu_hot_spring_jigokudani.JPG","file":"Noboribetsu_hot_spring_jigokudani.JPG"},"toya":{"license":"Public domain","artist":"Wakimasa","page":"https://commons.wikimedia.org/wiki/File:View_of_T%C5%8Dyako-onsen_town.JPG","file":"View_of_Tōyako-onsen_town.JPG"},"sukayu":{"license":"CC BY-SA 2.1 jp","artist":"ゆ＾ω＾び","page":"https://commons.wikimedia.org/wiki/File:Sukayu_Onsen_01.jpg","file":"Sukayu_Onsen_01.jpg"},"namari":{"license":"CC BY-SA 4.0","artist":"掬茶","page":"https://commons.wikimedia.org/wiki/File:Namari_Onsen_Fujisan_Ryokan.jpg","file":"Namari_Onsen_Fujisan_Ryokan.jpg"},"nyuto":{"license":"CC BY-SA 4.0","artist":"掬茶","page":"https://commons.wikimedia.org/wiki/File:Pathway_to_the_Qkamura_Nyuto_Onsenkyo.jpg","file":"Pathway_to_the_Qkamura_Nyuto_Onsenkyo.jpg"},"naruko":{"license":"CC BY 4.0","artist":"Zhaitengli","page":"https://commons.wikimedia.org/wiki/File:NarukoTakiNoYu.jpg","file":"NarukoTakiNoYu.jpg"},"ginzan":{"license":"CC BY-SA 4.0","artist":"さかおり","page":"https://commons.wikimedia.org/wiki/File:Evening_twilight_in_Ginzan_Onsen_town_January_2022_A.jpg","file":"Evening_twilight_in_Ginzan_Onsen_town_January_2022_A.jpg"},"zao":{"license":"CC BY-SA 4.0","artist":"663highland","page":"https://commons.wikimedia.org/wiki/File:220430_ZaoOnsen_Yamagata_Yamagata_pref_Japan24s3.jpg","file":"220430_ZaoOnsen_Yamagata_Yamagata_pref_Japan24s3.jpg"},"iizaka":{"license":"CC BY-SA 4.0","artist":"皓月旗","page":"https://commons.wikimedia.org/wiki/File:Iizaka_Onsen_26-Aug-2018.jpg","file":"Iizaka_Onsen_26-Aug-2018.jpg"},"nasu":{"license":"CC BY-SA 4.0","artist":"Miyuki Meinaka","page":"https://commons.wikimedia.org/wiki/File:Deer%27s_Spa,_Nasu-Yumoto.jpg","file":"Deer's Spa, Nasu-Yumoto.jpg"},"ikaho":{"license":"CC BY 2.1 jp","artist":"matsukaz","page":"https://commons.wikimedia.org/wiki/File:Ikaho_Onsen_03.jpg","file":"Ikaho_Onsen_03.jpg"},"kusatsu":{"license":"CC0","artist":"おにく","page":"https://commons.wikimedia.org/wiki/File:Yubatake_(Kusatsu_Onsen).jpg","file":"Yubatake_(Kusatsu_Onsen).jpg"},"yuzawa":{"license":"Public domain","artist":"Abasaa","page":"https://commons.wikimedia.org/wiki/File:Entrance_to_Echigo-Yuzawa_Onsen.JPG","file":"Entrance_to_Echigo-Yuzawa_Onsen.JPG"},"nozawa":{"license":"CC BY-SA 2.0","artist":"Hideyuki KAMON","page":"https://commons.wikimedia.org/wiki/File:Nozawa_Onsen_01.jpg","file":"Nozawa_Onsen_01.jpg"},"shibu":{"license":"CC BY 2.5","artist":"663highland","page":"https://commons.wikimedia.org/wiki/File:Shibu-onsen02s3200.jpg","file":"Shibu-onsen02s3200.jpg"},"unazuki":{"license":"CC BY-SA 3.0","artist":"Fuseoyama","page":"https://commons.wikimedia.org/wiki/File:Unaduki_Onsens.jpg","file":"Unaduki_Onsens.jpg"},"yamanaka":{"license":"CC BY-SA 4.0","artist":"663highland","page":"https://commons.wikimedia.org/wiki/File:260606_Kikuno-yu_Yamanaka_Onsen_Kaga_Ishikawa_pref_Japan01s3.jpg","file":"260606_Kikuno-yu_Yamanaka_Onsen_Kaga_Ishikawa_pref_Japan01s3.jpg"},"gero":{"license":"CC BY-SA 4.0","artist":"663highland","page":"https://commons.wikimedia.org/wiki/File:260125_Gero_Onsen_Gero_Gifu_pref_Japan01s3.jpg","file":"260125_Gero_Onsen_Gero_Gifu_pref_Japan01s3.jpg"},"hakone":{"license":"CC BY-SA 4.0","artist":"Quercus acuta","page":"https://commons.wikimedia.org/wiki/File:Hakone_yumoto_onsen_2.jpg","file":"Hakone_yumoto_onsen_2.jpg"},"atami":{"license":"CC BY-SA 4.0","artist":"Suicasmo","page":"https://commons.wikimedia.org/wiki/File:Atami_20170211-4.jpg","file":"Atami 20170211-4.jpg"},"totsukawa":{"license":"Public domain","artist":"Soica2001 (talk)","page":"https://commons.wikimedia.org/wiki/File:Totsukawa_spa_town_2011.JPG","file":"Totsukawa_spa_town_2011.JPG"},"shirahama":{"license":"CC BY-SA 3.0","artist":"NY066","page":"https://commons.wikimedia.org/wiki/File:Sakinoyu_Shirahama_Hotspring.JPG","file":"Sakinoyu Shirahama Hotspring.JPG"},"arima":{"license":"CC BY-SA 4.0","artist":"そらみみ","page":"https://commons.wikimedia.org/wiki/File:Kinnoyu_Public_Bathing_in_Arima_Onsen.JPG","file":"Kinnoyu Public Bathing in Arima Onsen.JPG"},"kinosaki":{"license":"CC BY 2.5","artist":"663highland","page":"https://commons.wikimedia.org/wiki/File:Kinosaki_onsen02_1920.jpg","file":"Kinosaki_onsen02_1920.jpg"},"misasa":{"license":"CC BY-SA 4.0","artist":"三塚","page":"https://commons.wikimedia.org/wiki/File:Misasa_onsen_kawaranoyu_202106.jpg","file":"Misasa_onsen_kawaranoyu_202106.jpg"},"yubara":{"license":"CC BY-SA 3.0","artist":"Aimaimyi","page":"https://commons.wikimedia.org/wiki/File:Yubara-onsen_-01.jpg","file":"Yubara-onsen_-01.jpg"},"iya":{"license":"Public domain","artist":"As6022014","page":"https://commons.wikimedia.org/wiki/File:Iya-onsen-spa.jpg","file":"Iya-onsen-spa.jpg"},"dogo":{"license":"CC BY 2.0","artist":"Arnaud Malon","page":"https://commons.wikimedia.org/wiki/File:D%C5%8Dgo_Onsen.jpg","file":"Dōgo_Onsen.jpg"},"tamatsukuri":{"license":"CC BY 2.5","artist":"663highland","page":"https://commons.wikimedia.org/wiki/File:140427_Chorakuen_Tamatsukuri_Onsen_Matsue_Shimane_pref_Japan15s3.jpg","file":"140427_Chorakuen_Tamatsukuri_Onsen_Matsue_Shimane_pref_Japan15s3.jpg"},"yuda":{"license":"CC BY-SA 3.0","artist":"Own work","page":"https://commons.wikimedia.org/wiki/File:Hotspring_Yuda_Yamaguchi_01.jpg","file":"Hotspring Yuda Yamaguchi 01.jpg"},"beppu":{"license":"CC BY 4.0","artist":"Unknown authorUnknown author","page":"https://commons.wikimedia.org/wiki/File:Oita-Smoky_Steam_of_Beppu_Hot_Springs-xl.jpg","file":"Oita-Smoky Steam of Beppu Hot Springs-xl.jpg"},"yufuin":{"license":"CC BY 2.0","artist":"Yasuhiro from Tokyo, Japan","page":"https://commons.wikimedia.org/wiki/File:Yufuin_Onsen_-Mus%C5%8Den_02.jpg","file":"Yufuin_Onsen_-Musōen_02.jpg"},"kurokawa":{"license":"CC BY 2.0","artist":"hiroooooki from Tokyo, Japan","page":"https://commons.wikimedia.org/wiki/File:Kurokawa_Onsen_-%E6%B8%A9%E6%B3%89%E8%A1%97.jpg","file":"Kurokawa_Onsen_-温泉街.jpg"},"ureshino":{"license":"CC BY-SA 4.0","artist":"Totti","page":"https://commons.wikimedia.org/wiki/File:Ureshino_onsen.jpg","file":"Ureshino_onsen.jpg"},"unzen":{"license":"CC BY-SA 4.0","artist":"KQuhen","page":"https://commons.wikimedia.org/wiki/File:Unzen_Jigoku_01.jpg","file":"Unzen Jigoku 01.jpg"},"kirishima":{"license":"CC BY 2.5","artist":"663highland","page":"https://commons.wikimedia.org/wiki/File:Kirishima_Onsen01n4592.jpg","file":"Kirishima_Onsen01n4592.jpg"},"ibusuki":{"license":"CC BY 3.0","artist":"Trinida","page":"https://commons.wikimedia.org/wiki/File:Ibusuki.jpg","file":"Ibusuki.jpg"}};

// tools/build-map.js が作る(手で直さない)
const MAP = {"w":1000,"h":1119,"land":"M94.9,975.2L95.5,979L94.1,980L91.7,983.6L90.8,985.8L88.7,987.2L86.6,985.6L86.5,984.3L87.8,983.9L88.8,981.7L90.5,979.7L92.8,978.9L93.7,977.9ZM139,895.8L139.4,890.9L139.2,888.6L136.4,886.2L136.1,884.4L135.2,884.2L131.8,883.4L129.1,880.5L127.7,882.4L123.5,885.4L122.2,884.7L122.3,886L123.7,889.5L126,894L126.9,895.3L125.7,897.4L124.7,899.3L119.6,901.7L122.2,904.2L124.7,904.2L127.7,902.3L131.4,902.5L133.2,904L134.8,908.6L134.8,911.7L133.1,914.7L133.6,915.9L132.4,917.2L130.2,918.2L128,918.1L127,919.8L125.6,920.7L121.7,921.6L122,919.8L119.8,918.1L119.9,915.1L121.4,915.1L125,912.1L124.9,910.7L123.6,909.4L123.4,907.8L121.1,907.9L118.5,907.3L116.7,907.8L114.7,909.5L111,910.2L110.4,908.7L110.1,910.1L106.7,914.3L106.1,915.6L103.7,917L102.9,916.9L102.2,918.5L99.3,920.6L96.6,921.4L96.3,920.5L99.3,918.9L101.4,915.2L101.5,913.8L100.6,913.1L102.3,912.3L102.8,913.1L104.4,911.1L102.3,911.1L102.4,910.1L101.4,907.5L100,906.1L99.7,904.5L98.8,904.1L97.4,904.9L96.9,903.3L95.6,902.4L94.4,899.4L94.3,897.7L92.6,896L92.5,892.3L93.9,890.7L94,888.6L94.8,886.2L96,884.6L98.2,885.8L98.9,888.1L100.3,888.1L98.9,890L99,892L100.6,890.3L102.3,890.9L103.7,893.2L103,894.4L102.9,897.1L102.3,897.6L101.4,895.2L101.4,897.7L102.2,899.6L101.4,900.3L104.2,903.1L105.6,902.2L106.6,900.7L112.5,903.5L113.5,903.3L109.7,897.2L109.8,895.2L111,892.7L111,891.2L107.5,887.7L104,888.8L104.1,887.4L102.7,886.3L101.3,887.5L99.7,886.9L99.1,884.3L100,884.6L100.1,881.7L98.9,882.8L98.8,880.3L98.1,879.9L97.4,883.4L96.1,883.1L95.2,884L95.1,882.2L96.4,882L96,879.9L94.8,879.1L94.5,877.2L92.9,877.3L91.9,876.2L89.8,875.9L89.2,874.8L90.3,871.6L91.8,871L90.9,868.3L91.7,864.8L92.4,864.2L94,865.8L95.4,865.7L97.2,863.4L97.2,865.9L98.6,866.6L101.2,866.1L104.8,867.5L105.1,868.7L105.2,870.6L106.9,872.4L106.5,869.9L107,867.7L108.6,865.7L108.6,864.3L105.7,862.1L104.2,860L105.3,858.2L106.1,858.1L107.7,861.1L109,861.2L107.6,858.4L107.4,856.1L108.5,854.8L108.5,853.5L110.3,854.8L111.8,854.1L113.6,855.3L114.6,856.7L113.2,858.9L114.5,858.8L114.6,860.2L115.8,861.3L117.4,861.6L118.6,860.9L119.9,858.4L125.9,856.7L127.1,855.3L124.5,855.6L123.9,854.3L122.4,853.6L123.5,852L126.4,851.1L126.7,849.5L129.3,849L129.7,847.2L131,848.1L130.8,850.5L131.9,851.4L133.1,851.2L132.6,852.8L134,853.9L135.5,852.4L138,852.6L139.9,852.2L141.1,849.1L140.7,847.7L137.7,849.5L134.7,847.6L134.4,846.4L137.6,848L140,847.1L142.7,844.8L143.6,844.5L145.1,842.8L145.2,840.3L144.3,838.7L145.7,837.7L146.9,835.2L147.9,835.7L150.4,833.6L155.3,833.9L156.6,833L158.5,830.5L161.2,830.8L162.7,830.1L166.8,830.7L166.4,832L168.7,831.8L169.7,833.9L171.5,834.3L173.3,832.7L173.8,831.2L175.5,830L177.3,829.5L177.6,831.7L176.2,834.2L176.4,835.9L174.2,838.6L174,839.7L176.6,840.1L176.2,842.4L176.4,844.8L179.2,851.5L181.3,853.6L182.3,853.5L186.9,854.8L190.1,855.5L191.6,857.2L196.4,858L199.3,857.7L202.9,854.5L203.5,853L205.7,851.5L209.8,851.3L211.9,852.5L214.2,852.6L215.3,854.5L217.4,858.9L217.9,861.8L217.1,863.6L217.5,865.6L214.9,870.9L212.7,869.6L211.6,870L211.1,872.9L209.1,873.5L208.7,874.5L206.4,874.6L205.1,873.1L203.6,873.3L203,874.8L203.4,879.5L205.5,880.9L209.3,881.3L211.8,880.1L214.4,881.5L215.1,880.4L218,881.8L221.5,882.6L225.2,881.1L226.2,881.4L224.2,884.8L224.2,885.8L221.7,887.8L220.3,890.7L222.2,891.8L223.7,890.8L226.2,891.2L224.6,892.2L223.2,894L227,895.2L227.9,893.6L228.7,895.4L230.7,895.4L231,893.8L231.9,895.8L231.7,896.7L230.1,897L227,896.7L225.5,899.1L225.2,901.1L228.3,903.9L229.5,903.6L231.5,904.8L232.8,903.7L235.4,904.4L232.1,905.6L229.4,907.9L230.4,909.2L227.7,912.1L230.1,912.1L230,913.4L225.9,915.4L223.2,914.9L222.4,918.5L221.6,919.4L220.8,921.9L219.3,920.3L215.9,924.3L215.8,925.9L214.3,928.1L212.2,928.1L210.5,931.6L211.2,933.3L212.5,933.5L213.5,934.8L212.3,936L211,936.3L208.9,935.5L208.6,936.9L210.4,939.5L207,941.1L206,945.2L204.2,947.4L203.3,950.8L202.1,953.3L199.8,960.9L193.9,976.7L193.8,978.7L194.8,981.8L196.4,982.5L195,984.8L193.1,992.4L193.3,994.6L190.5,996.8L188.7,1000.9L189.1,1003.4L187.9,1004.5L187,1008.3L185.2,1011.5L184.5,1010.4L181,1010.6L180,1010.1L179.5,1007.2L178.1,1005.3L176.1,1005.3L174.5,1003.9L172,1004.2L169.7,1005.1L168,1006.5L166.9,1008.3L165.8,1010.9L166.5,1011.6L171.1,1013.7L171,1015L169.1,1016.8L170.1,1017.3L172.1,1016.6L172.5,1017.2L168,1020.7L164.9,1020.8L164.7,1022.3L162.9,1025.3L161.3,1026.9L159.3,1028L156.1,1029L151.3,1030L149.7,1031.4L147.1,1031.9L144.1,1034.6L142.9,1034.6L143.5,1030L145.2,1028.7L148.5,1026.7L150.1,1022.3L149.6,1021L151.3,1018.4L152.1,1016.2L152.7,1011.4L151.5,1007.2L150.3,1004.8L147.8,1003L147.3,1001.1L148.2,998.1L147.7,996.9L144.3,996L142.1,994.6L141.7,993.7L143.2,991.9L144.7,991.3L149,992.2L149.6,993.4L149.3,995.3L150.2,996.1L151.6,995.9L154.2,992.7L155.1,990L154.9,987.5L153.3,985.7L151,985.7L148,984.3L145.5,984.9L143.5,987L142.6,990.1L140.4,992.5L139.7,994.9L137.7,998.5L136.8,1001.3L136.8,1004.1L138.3,1008.2L139.3,1012.5L141,1013.5L142.1,1015.5L144.3,1015.9L144.3,1016.8L142.7,1021.8L140.4,1022.6L139.3,1023.7L138.6,1022.8L136.4,1023L135.5,1022.5L134.8,1019.4L134.2,1018.3L131.7,1016.6L122.6,1015.6L119.6,1016.1L118,1015.8L116.6,1010.9L115.9,1009.9L117.5,1010.2L117.1,1008.1L115.6,1006.4L112.7,1004L115.4,1003.3L117.3,1004.1L119.1,1006.4L120.2,1004.8L123.3,1002.3L124.9,999L126.3,994.2L125.9,992.5L126.8,989.8L124.7,986.5L122.7,982.8L118.4,979.9L117.8,977.6L119.2,974.6L121.7,975.8L119.7,973L120.9,971.1L121.4,968.1L120.8,965.1L119.1,963.1L119.1,961.8L121.1,959.8L121.2,958.1L119.9,956.5L121.6,954.7L124.1,954L125.8,956.4L129.1,954.7L130,952.5L130.9,950.5L135.5,946.2L136.5,944.1L137.7,942.7L137.7,941.4L138.7,940L140.1,941.6L140.7,940.9L140.8,938L142.8,935.6L144.1,934.9L144.8,933.2L144.7,931.4L143.7,930.3L145,929.4L146.6,929.6L145,927.4L145.2,926L149.6,922.6L151.4,919.9L149.8,919.8L140.1,920.9L138.4,920.9L140.1,919.2L144.3,917.4L146.3,916L149.2,915.8L147.9,914.2L147.4,912.6L148.8,910.4L147.8,907.9L143.6,903.9L141.1,900.9L139.5,899.8ZM140.8,1078.7L140.4,1081.1L138.8,1084.5L136,1086.9L134.3,1088L128.7,1088.3L125.9,1087.2L123.3,1079.9L122.9,1076L125.8,1075.9L128.3,1073.1L128.7,1072L130.7,1071.4L132.1,1072.8L134.7,1073.9L136.5,1075.7L138.8,1076.6ZM165.7,1047.6L167.6,1051.8L166.6,1052.7L166.7,1057.6L165,1060.1L165,1063.7L163.8,1065.1L163.5,1067.4L161.5,1067.7L160.1,1069.8L158.7,1074.1L159.5,1075.5L158.8,1077L159.3,1078.1L158.2,1080L154.8,1080.2L153.5,1081.7L152.5,1081.6L151.8,1080L152.5,1077.9L152,1072.7L153.1,1073.2L153.5,1072.1L157,1068.1L158.5,1064.4L158.6,1061.1L158.2,1058.9L162.2,1054L162.8,1051L164.2,1049ZM113.9,1069.9L116.3,1071.8L113.2,1073.5L112.1,1072.1L112.1,1070.5L111,1070.9L109.3,1068.3L110.7,1068.4ZM68.3,1040L68.3,1040L68.3,1040ZM99.4,1042.6L100.1,1043.8L98.8,1044.8L97.2,1044.2L96.8,1043.1L98.6,1042ZM104.1,971.1L103.8,973.5L103.2,974.4L100.4,974.8L98.9,972.4L99.2,971.5L97.3,972.2L97.6,971L99,969.8L100.1,970.3L102.6,972.6L102.9,971ZM46.7,909.8L47.7,912.1L45.3,911.9L42.9,912.3L41.5,910.9L40.2,912.2L41.4,913.8L40.9,915.5L39.9,916.4L37.9,914L33.6,913.7L32.9,914.4L30,912.5L31.3,909.5L32.2,908.8L32.5,910.9L33.4,909.1L33.6,906.9L33.2,905.2L33.8,903.7L33.4,902.5L34.6,901.1L35.7,901.2L36.6,904L41.5,902.2L43.3,900.7L43.3,903.1L45.1,903.7L45.4,904.9L44.7,907.6ZM61.4,889.1L62,889.5L65.7,888.2L66.3,889.8L65.8,891L63.4,892.8L62.2,892.8L60.6,894.8L60.5,898.2L58.9,897.8L58.4,900.8L57.3,900.4L57.3,897.5L58,894.3L57.3,892.6L54.2,891.3L54.4,890.5L56.8,889.2L57.6,890.2L58.8,889.5L58.2,888L58.8,885.3L59.8,885.1L59.8,886.8L60.8,886.6L61.2,882.9L62.6,881.3L62.1,879.6L63.1,876.7L63.6,877.3L62.8,879.8L63.6,880.8L62.1,884.5ZM90.5,862L90.6,865.1L88.4,867.9L88.9,868.5L86.6,870.8L85.9,873.2L82.9,876.2L80.8,877.4L78.7,877.9L76.8,877L77.4,874.7L79.3,876.9L80.6,876.3L79,874.7L80.1,873.1L81.4,873.4L81,870.7L83,869.3L83.6,865.8L86.7,865.3L87.6,863.7L88.3,864.7L89.4,864.1L88.7,862.2ZM105.3,837.8L106.6,838.5L105.5,840.3L102.7,840.1L101.7,842.8L99.3,840.4L99.6,839.4L98.2,839.4L97.8,837.2L100.1,837.9L98.6,836.5L98.6,834.3L99.8,834.4L99.6,833.2L100.8,830.6L101.4,831.3L105.1,832.8L104.9,835.7L106.5,837ZM81.4,800.4L81.8,799.4L83.2,799.7L83.2,800.7L81.6,801.9L81.8,804L80.5,805.3L79.9,807.9L78.5,810.7L76.7,812.6L75,813.2L73.5,811.3L72.3,811.8L72.5,809L73.1,807.4L73.6,803.4L74.1,803L75.1,797.3L76.7,796.7L76.4,799.1L79.5,798.3L79.8,797.3L81,798.4ZM91.4,777.5L92.7,779.2L90.4,784.8L87.7,786.8L86.3,788.8L86.4,790.8L84.8,793L86.8,791.7L86.3,794.8L87.3,795.9L84.8,798.8L82.3,798.8L81.3,797.3L82.2,796.7L83.6,797.3L83.9,795.3L83.2,794.9L81.4,796L81.9,793.2L80.5,794.3L80.3,795.8L79.6,794.9L77.1,794.8L77.5,793.9L79.7,793.6L79.8,789.6L81.2,789.2L82.4,787.9L80.6,788.4L80.4,787.6L82.4,783.7L83.7,782.7L82.8,780.9L81.8,781.1L84.2,774.9L87.3,775.4L90.2,772.1L92.6,771.9L93.7,773.7L92.5,775.3L93.6,775.8L93,777.6ZM48.8,899.9L49.1,901.6L47.4,903.5L46.5,903.4L44.8,901.7L45.2,898.5L46.7,898.5ZM52.3,896.3L52.3,898.6L51.4,901.1L48.8,897.2L48.6,896.2L50.7,897.9L51.9,895.8ZM56.8,894.9L56.5,898L53.1,896.4L53.1,894.7L54.6,895.4L54.1,893.2L55.9,893.1ZM65.4,867.6L66.1,869.8L64.7,871.2L63.3,871L61.8,869.5L62.6,868.5ZM91,856.2L92.1,856.7L90.8,857.6L88.1,856.7L90.2,855.2ZM118.9,948.7L120.9,949.4L121.2,950.8L119.3,955L118.2,955.2L117,953.6L116.4,949.2L117,947.9ZM135.6,928.3L138.4,927.6L139,928.6L136.9,929.8L134,936.3L132.1,937.7L131.8,934.2L130,935.1L127.7,935.1L125.1,935.7L123.6,932.7L124.1,931.4L125.8,930.9L127.1,929.7L132.9,927.1L134,928.4ZM121.1,924.9L122.7,926.7L123,929.6L122.7,935.5L123,937.1L122.6,939.5L121.7,940.5L119.7,941.3L118,944.3L116.3,945.1L114.4,947.2L112,948.5L109.5,948.9L110.7,944.7L107.6,945.5L108.1,944.1L111.3,941.9L113.5,941.8L114.2,941.1L112.2,940.5L110.9,940.9L109.9,940.3L109.2,937.3L110.6,935.1L110.7,932.6L113.1,928.7L111.8,925.1L113.5,926L119.9,924.7ZM124.7,942.3L126,943.4L124.5,945L122.6,945.3L123.1,943.2ZM138.2,922.6L137.9,925.6L135.7,925.7L136,924L135.3,922.6L136.3,921.3L137.7,920.9ZM268,908.5L266.7,908.5L264.3,906.7L264.1,907.3L261.3,906.6L260.8,908.1L262,909.1L261,909.5L259.2,908.6L258.3,906.3L259.6,905.3L259,903.7L260.2,902.2L258.6,898.8L255.6,897.9L254.2,900.3L253.3,900L255,896.6L257.5,897.9L259.4,896.9L258.2,896.9L258.7,894.9L257.6,893.6L259.1,893.6L260,892.4L257.7,892L257.1,889.8L258.3,889.5L256.4,887.6L254.9,888.4L254.7,887.2L256.2,886.9L258.5,887.4L259.9,889.9L261.1,889.1L261.7,886.9L263.7,886L262.4,884.4L263.4,883.5L261.5,883.8L260.2,882.4L260.2,881.4L262.7,879.9L260.4,879.6L256.5,880.3L254.2,879.1L254.5,878.3L256.4,877.7L256.8,875.3L255.7,876.2L255.2,873.7L256.2,872.4L255.4,871.9L257.1,870.5L254.8,868.9L250.6,868.8L242.9,872.4L241.1,873.6L239.9,875.3L238.2,874.7L238.8,873.6L233.7,876.3L232.8,875.9L237.9,872L240.4,871.4L242.2,871.4L241.6,870.2L244.2,869.1L248,868.7L249.8,867.3L256.9,864.2L258.7,861.6L262.3,858.2L268.3,856L272.8,852.3L274.1,849.5L273.9,845.5L275.5,839.3L278,839L278.2,837.3L279.1,835.9L279.1,833.1L283.7,830.2L284.6,829.1L287.9,828.4L288.7,826.6L288.5,825.4L289.5,823.4L294.4,829.8L295.9,834.1L297.3,837.1L300.7,838.5L306.3,837L306.7,835.8L311,834.8L313.1,835.5L316.3,835.4L320.4,836.9L321.8,837L324,836L326.6,833.1L328.4,831.7L329.6,829.4L330.1,826.2L329.9,822L328.8,820.1L326.1,817.9L325.3,816.6L328.2,818.2L330.8,818.3L331.8,819.4L333.5,818.9L338.3,815.1L343.7,812.5L345.2,810L347.9,809.3L351,811.1L353.6,811L355.6,811.5L356.8,809.6L357.7,810.7L358.3,808.7L359.8,809L360.4,813.3L361.8,813.3L363.4,811.3L366.5,813.6L365.6,815.6L369.3,817.4L371.3,819.1L373.5,818.9L374.6,820.7L376.1,821.9L377.6,822L379.2,820.8L382.9,821.1L385.9,820L384.8,821.7L387.9,820L386.7,822L386.7,823.6L387.5,824.2L385.3,828.9L385.4,831.9L384.6,833.4L384.8,836L385.5,836.8L386.9,835.9L388.4,838.9L390.2,840.1L390.6,843.3L389.6,844.7L388.2,845.4L387.2,846.9L388,847.4L391.3,847.4L389.7,848.7L392.6,847.9L393.2,848.3L388.2,850.7L387.4,851.6L385.4,851.8L384.8,852.9L383.2,853L382.6,854.9L381.2,855.2L380.7,856.2L375.9,859.3L372.8,860.4L371.1,861.6L371.8,862.5L368.9,865.7L367.3,865.9L367.3,868L366.2,868.9L364.9,870.4L363.1,873.6L361.2,879.4L360.1,884L359.5,888.3L358.7,889.2L356.8,885.2L354.7,885L354.9,883.5L353.3,881.8L351.1,878.6L350.3,876.4L347,874.9L345.5,873.2L344.6,870.7L340.6,870.1L335.3,868.6L333.9,867.3L330,867.8L326.2,868.5L325.1,869.5L317.8,872.5L316.9,874.1L317.1,875.2L314.7,876.7L311.8,876.9L309.2,879.4L308.7,877.6L306.1,879.5L305.2,880.9L304.9,883.1L305.9,885.6L304.8,888.4L302.5,890.5L303,892.5L302.1,893.1L301,892.2L299.4,893.9L297.4,897.2L295.2,900L294.7,901.9L292.6,900.4L290.5,901.4L289.4,904L288.9,906.6L289.6,909.8L289.1,912.2L286.7,912.4L286.2,915.9L289.7,920L290.2,922.6L288.6,923.2L287.2,922.2L286.1,919.8L283.7,918.3L282.4,918.5L281.6,920L280.4,918.8L277.6,920.7L274.4,919.7L271.8,917L269,917.6L266.8,919.4L266.7,916L269.2,912.2L271.8,909.5L272.1,908.6ZM372.5,797.6L372.8,800.5L372.4,802.5L371,806.2L369.6,803.5L368.4,803.8L366.2,806.8L365.1,806.9L365.4,804.5L364,803.1L361,803.5L361.4,799.7L363,800.3L366.9,798.4ZM334.7,807.4L335.2,809.2L333.9,810.5L333.1,809.5ZM354,802.7L353.4,802L356.1,800.9L357.2,801.6L356,803.7ZM293,818.9L290.9,819.9L290.9,818.1L292.3,817.6L292.7,816.5L291.4,815.7L293.9,813.1L295,812.9L296.3,816.7L295,819ZM271.8,831.5L271.2,834.9L269.2,835.8L268.5,834.4ZM298.3,821.5L298.3,822.5L295.4,825.3L293.8,825.2L294,823L295,822.8L294.4,821.2L296.2,820.1ZM262.9,919.9L263.3,921.6L262,922.5L261.6,920.4L262.1,919.2ZM305.6,687L306.3,688.4L305.6,690.2L303,693L303.3,688.9L304,687.4ZM303.9,686.3L303.9,686.3L303.9,686.3ZM303,685.6L303.7,686.8L302.1,687.3L301.8,690.2L300.2,690.5L299.5,688.8L298.2,688.9L298.8,691L297.5,691.5L295.8,689.9L297,688.5L301,685.3ZM374.4,724.9L375.1,724.1L380.2,722.4L384.3,720.1L387.3,721.1L390.5,720.9L399,721L401,721.6L401.5,722.4L402.7,721.6L406.3,722.8L408.4,721.5L408.1,720.6L409.8,719.5L412.1,719.4L415.3,717.1L415.3,716.2L418.1,715.4L422.4,714.7L423.4,714.1L426.1,717L427.6,720L427.3,722.1L426.2,721.3L425,722.1L424.1,724.5L420.9,728.4L420.9,729.8L421.9,730.1L422,728.9L424.3,726.7L424.6,728.1L425.6,728.7L423.8,729L423.7,730.1L427.3,732.2L428.6,731.4L429.2,732.6L428,735.4L428.2,736.8L430.1,734.1L432.5,734.8L433,732.7L431.3,733L430,732.4L429.3,730.5L430.7,729.4L433.8,728.9L435.2,726.9L436.5,726.1L435.9,728.3L437.6,729.2L437.3,730.2L437.3,731.7L439.2,730L439.1,733.4L441.8,733.9L443.9,733L445.6,731.1L447,730.4L448.1,731L446.5,731.9L446.1,733.9L446.7,734.8L449.6,734L451.2,734.1L452.6,732.5L452.6,731.2L451,731.9L449.4,730.3L450.2,729.1L452,728.6L453,730.1L454.2,730.1L456.1,731.7L456.8,730.9L455.6,728.8L458.6,728.1L456.5,724.4L456.9,723.5L459.4,725.4L461.3,725L462.3,726.1L464.1,724.7L465.8,724.6L464.9,722.8L465.4,721.4L465.3,719.5L464.5,719.7L464.5,717.8L468.1,715.2L469.6,719.5L468.5,721.1L469.6,722.7L470.8,722.5L472.2,718.8L472.6,714.6L471,711.1L466.7,706.9L466.8,703.4L464.7,700.7L465.1,698.9L467.2,697.2L469.7,691.2L472.5,687.7L474.9,683.4L474.3,681.4L476.5,681.5L478.4,680.6L480.1,679.2L483,676.6L484.1,674.9L486.9,673.6L491.6,669L503.4,653.1L506.1,648.4L510.1,638.7L510.4,635.7L509.6,634.8L510.5,631L509.1,628.7L507.8,624.4L508.3,620.9L508,619.8L506.7,619.4L505.5,620.1L505.4,617.5L506.3,614.7L507.1,613.8L508.7,609.9L508,607.1L509.6,604.8L514.7,601.9L516.9,601.3L518.1,602L519.8,601.9L525.9,598.6L527.4,598.2L529.7,595.8L537.5,593.2L539.7,592.7L542.2,593.7L542.8,594.5L542.5,596.6L543.2,597.2L542.8,598.7L541.4,599.1L539.3,598.9L537.4,599.8L536.5,603.3L537.2,604.8L538.2,605L537.9,607L536.2,609.4L532.6,608.8L529.4,610L527.4,613.1L527.3,614.5L525.3,615.5L524.2,616.8L520.4,614.6L521.2,613.4L519.6,614.3L517.5,617.6L516.8,619.7L517.7,620L517.2,622L516.2,622L515.7,624.3L516.5,624.8L518.7,624L519.8,624.1L521.4,626.1L523.7,625.8L524.8,623.1L526,622.8L526.4,624.1L526.1,628.1L526.5,632L525.9,632.7L525,633.9L524.8,635.7L522.8,638.7L523.7,641.1L527.9,644.3L530.6,645.2L532.2,646.3L534.4,646.5L536.9,646L540.1,646.5L542,646.1L542.9,644.8L544.8,643.5L546.8,638.2L546.4,636.8L547.2,635.1L551.2,632.7L557.6,631.3L561.4,630.4L568.2,627.3L573.2,625.4L578.8,621.7L581.8,620.3L584.2,617.4L587.9,618L590.3,617.5L592.4,616.4L596.7,613.1L602.9,606.7L609,602.7L610.5,600.9L612.9,595.7L614.9,592.4L618.1,589.6L619.6,587.3L620.6,584.7L622.8,575.8L623.7,573.3L625.4,571.1L629.3,567.8L636.3,562.7L636.7,562L640.2,561.7L644.8,559.4L649.5,555.7L655,549.3L656.3,546.7L657.5,532.4L659,526.8L661,523L661.9,520.4L664.4,513.2L665.9,510.8L670.6,506.2L673.6,501.2L675.5,492.5L677.6,486.1L678.7,480.3L679.3,479L679.7,472.6L681.1,468.3L682.7,467.4L684.4,465.4L686.8,453L687,439.5L686.9,437.5L685.7,434.6L685,430.8L683.7,429L681.6,427L679.2,425.8L676.8,426.3L675.1,428.5L670.6,428.9L667.8,424.4L667.3,421.9L667.2,418.7L669.5,420.3L672.6,421.6L673.7,421.6L676.1,420L678,417.6L681.7,410L682.4,406.9L682.1,405.4L683.2,402.3L683.6,393.9L679.3,389.6L679.2,388.9L678.9,380.9L677.3,378.1L674.2,377.9L674.4,376.6L676.4,374.2L677.7,373.8L678.4,372.2L679.4,371.6L681.3,367.1L683.8,365.2L685,365.3L687.1,366.8L688.8,366.3L691.7,363.7L694,363.8L695.5,361.7L696.7,357.4L697.2,353L697.7,346.7L700.3,349.5L700.9,349.3L700.2,347L702.2,346.6L701.7,345.7L697.7,345.4L697.5,342.8L696.3,340.9L693.5,340.1L693.4,339.4L696.4,339.1L697.3,338.2L697.8,335.3L697.7,332.1L698.1,330.1L700.8,331.7L703.2,334.6L705.7,335.5L707.1,334.5L707.8,332.9L709,332.4L711.4,332.7L713.5,334.5L714.1,336L713.7,341.5L714.4,345.1L715.1,347.3L716.4,355.1L718.1,358L720.8,359.2L723.2,358.8L725.9,355.6L726.8,353.4L726.1,349.4L727.1,346.9L730.6,347.9L732.4,350L732.2,351.5L737.1,353.2L738,354.9L739.5,355.8L741.4,355.2L743.3,352.9L745.2,347.5L745.6,345.5L745.7,340.8L746.1,338.3L747.3,335.7L746.9,333.7L744.9,330.1L742,327.5L740.9,327.4L739.7,329.7L740.2,330.4L737.6,332.3L735.8,334.3L731.5,333.6L729.9,335.2L727.9,335.3L725.6,336.1L723.9,337.4L723.2,338.7L720.6,337.6L720.4,334.1L721.1,333.3L721,330.1L721.6,328.3L722,324.7L722.6,324.1L723.5,318.5L725.8,314.9L726.9,312.6L726.5,311L727.1,309.4L730.6,312.6L732,313.3L735.2,313.6L737.5,314.7L742.3,319.8L746.6,322L748.8,321.9L752.1,320.4L756,316.2L755.7,318.5L754.5,324.4L753.9,328.4L753.2,335L753.7,337.3L753.4,344.1L754,350.8L755.2,358.9L757.3,369L759.3,374.3L760.5,376.4L762.1,378L763.6,378.4L765,377.5L765.8,378.9L767.7,380.3L770.9,383.6L774.5,388.1L776.6,392.7L778,394.4L780.2,398.8L778.9,400.5L778.9,401.8L781.7,403.3L782.4,404.7L780.9,406.5L780.5,407.9L781.6,410.6L785.2,413.6L786.8,414.4L787.6,417.3L786.7,419.4L788.4,422.2L788.9,425.2L790.9,431.1L789.7,434.4L789.6,438.5L788.8,441.1L789.2,442L791.5,439.2L792.8,439L792.7,442.8L794.8,444.6L794.9,445.7L792.2,449.4L789,451.6L790,452.7L791.4,452.5L793.4,449.7L794.6,450.9L793.7,451.7L793.4,454.3L790.7,454.8L788.5,456.8L789.9,457.4L786.9,460.7L789.2,460.6L790.9,459.1L791.1,460.7L790.1,461.8L787.6,463.2L788.6,464.5L786.8,464.6L786.9,466.4L789.5,466.2L789.7,467.7L788.7,468.9L785.9,469.3L786.8,470.7L788.6,470.6L787,472.6L784.3,473.3L787.9,476L787,477.5L784,476.6L783.1,477.6L786.1,479.4L783.5,480L784.9,481.4L784.9,482.3L782.7,481.9L778.5,482.7L779.7,484.9L778.6,485L778.2,487.9L776.7,487.1L775.7,485.6L776.8,484.6L774.5,484.6L774,486.7L774.4,489.7L776.2,494.6L775,493.8L774.1,492L771.5,492.7L771.7,496.6L770.9,498L768.3,500.8L771.2,504.1L770.6,505.5L769.4,505.2L768.2,506.6L765.4,508.4L766.7,509.7L769.3,509.8L768.3,512.7L766,514.7L768.7,517L769.4,516L770.5,518.1L770.4,520.7L768.8,518.9L767.9,522.2L768.6,523.2L766.7,524L767.7,527L769.3,526.2L771.1,527.3L769.5,527L768.5,528.4L769.8,529.1L770.2,532L771,533.1L770.2,535.5L766.5,533L766.3,531.3L764.5,530.5L765.2,528.5L762.9,528.2L759.2,526.2L753.6,527.5L751.1,529.2L750.9,532.5L749.7,532.6L748.4,529.3L746.6,529.4L744.8,531.2L744.1,533.8L745.7,533.6L745.9,534.8L744.4,536L742.6,538.4L740,543.7L738.1,552.2L737.9,555.1L738.1,558L739,563.2L742.6,569.3L743.6,572.8L744.4,574.3L743.8,577.3L745,579.8L746.5,598.6L745.4,606L745.1,609.1L745.4,615.5L744.4,618.7L743.9,624.8L743.3,627.3L741.4,629.3L739.6,629.8L736.5,631.6L734.9,633.2L734.6,636L731.7,641.5L729.5,652.1L726.6,657.7L725.9,660L725.3,665.1L726.2,668.8L725.9,671.7L723.1,675.6L724.3,684.1L728.5,694.2L737.1,708.1L741.3,713L742.4,714L741.5,716.3L739.6,714.6L733.6,717L733.3,715.9L730.2,716.7L726.6,719.4L720.5,725.7L717.3,731L715.5,738.7L717.2,744.2L716.4,751.5L715.5,753L713.9,752.7L712.4,756.3L710.9,755.2L710,756.3L708.6,756.1L707.7,757.7L701.8,757.2L700.3,759L700,760.5L698.6,761.7L697.5,761.8L693.9,764.6L692.5,767.7L692.4,770.2L690.5,772.6L685.7,773.2L684.5,772.4L684.5,770.8L681.9,769.6L680.7,769.5L680.4,768.1L682.8,768.2L684.6,767L686.4,767.2L686.9,765.3L685,764.4L685.6,761.4L684.9,759.4L684.8,756.9L683.8,755.3L684,752.5L686.3,750.6L686.3,749.1L685.2,747.4L685.2,745.8L681.4,744.5L683.7,743.5L683.7,742.2L684.8,740.1L687.5,740.8L688.4,739.8L687.8,736.7L691.1,734.3L693.7,733L697.3,728.1L698.3,728.2L698.9,726.4L698,726.4L697.6,723.9L693.5,720.1L690.1,719.3L688.5,720.1L689.6,721.8L687.2,723.4L685.3,722.3L684.5,721.9L683.9,723.5L682.9,721.9L682.1,721.9L681.2,724.4L680.3,723.4L679.7,721L679.4,722.5L681,726L681.9,728.8L681.2,730.8L680.8,731.5L677.2,734.2L674.5,734L673.2,735L675.4,736.1L675.8,738.7L673.7,738L672.9,738.7L674.2,740.4L673.8,745.9L674.7,745.8L676.5,747.8L678.8,748L679.4,749.1L678.4,750.2L678.5,752.1L676.3,752L674.8,754.2L676.2,756.8L672,756.8L672.1,754.5L671.4,752.6L672.6,751.9L668.2,746.7L667.9,745.3L664.6,746L663.5,745.1L660.5,744.8L653,746.6L650.3,747.4L647.5,749L645.4,751L645.3,754.5L646.2,757.8L644.1,756.9L642.7,759.2L641.7,762.2L641.7,763.7L643.4,764L642.4,767.6L643.2,769.2L645,769.8L645.7,771.4L646.1,773.9L645.7,776.4L644.5,776.6L642.7,778.4L642,780.7L640.3,783.7L639.3,783.9L637.8,786.1L638,786.9L637.1,789.6L637.6,791.9L637,792.3L634.6,791.2L632.1,793.5L628.6,795.9L627.7,795.4L624.9,792.4L625.2,791.2L623.4,789.3L623.2,786.7L624.9,785.1L623.3,780.8L624.1,778.5L623.6,776.2L625.6,774.3L624,770.9L623.9,769.2L625.2,765.9L629.2,766.4L631.4,766.3L632.1,765.5L629,762.3L628.1,760.8L626.1,759.3L622.7,758.4L620,758.2L616.6,759.9L613.8,760L611.9,761.3L610.5,764.5L608.8,765.8L608.7,768L610.7,766.9L609.8,769.4L601.5,774L600.7,774.9L599.3,778.3L600.1,780.3L597.4,784.6L593,788.3L591.8,793.3L592.2,794.7L593.6,795L594.1,796.5L591.6,796.1L583.4,792.5L578.8,791.7L574.6,791.7L568.8,793.7L562.6,791.6L554.8,791.1L550.2,791.6L547.9,791.8L542.9,793.3L531.5,797.4L528.9,797.1L524.4,798.1L525.9,795.4L526.4,793.4L527.6,792.1L529.8,794.8L530.4,794L533,792.7L538.3,789.4L539.6,787.5L540.5,787.7L540.4,790.2L541.1,787.8L542.9,787.8L541.3,787.1L542,785L540.5,782.9L536.2,781.5L534.5,782.2L534.2,784.8L533.2,785.2L533.2,783.8L527.6,783.7L526.3,784.3L524.5,783.9L522.1,780.9L521,780.4L521.3,778.7L522.4,775.9L522.2,774.1L519.9,778.5L519.2,780.7L518.6,784.4L519.8,786.5L521.3,787.2L521.8,789.9L520.3,789.8L515.2,786.9L514.4,784.8L515.7,781.2L515.2,778.8L513.6,777.7L513.4,771.9L516.6,765.7L516.9,762.6L516.1,762.3L514.8,766L514.5,763.5L513.8,763.3L514.3,766.5L512.8,766.9L512,765.4L511.9,767.1L509.3,766.9L507.8,766.9L504,769.9L503,772.4L504.1,772.9L503.2,773.6L503.4,774.9L501.5,778.9L496.8,785L495.9,790.9L497.4,793L497.1,795.5L498.7,796.8L502.4,797.2L504.9,799.8L509.2,802.6L512.2,803.9L515,804.6L516.2,807.3L518.6,808.2L519.2,809.7L518.6,812.2L517.3,811.8L516.3,812.7L518.3,813.7L516.7,815.5L517.7,818.7L516.9,820.3L514,821.2L511.6,820.8L510.4,819.4L512.5,819.3L514.3,820.3L515.2,817.9L514.6,817L512.4,817L512.4,818.4L510.4,817L509.4,817.8L506.3,817.8L507.5,815.3L506.6,815.1L503.3,816.5L504.3,816.8L503.6,818.5L500,820.1L498.9,818.8L498.1,820.3L496,819.3L495,821.2L495.5,822.3L493,821.7L489.8,824.1L488,824.1L485.2,825.5L483,827.5L482.9,829.5L484,830.3L483.8,831.7L482.1,832.6L480.3,830.7L478.3,833.5L479.8,833.8L480.3,835.2L481.8,837.1L481.4,840.2L479.9,840.2L479.1,838.7L477.5,840.2L478.8,840.9L478.8,842.5L477.8,842.1L477.1,843.7L475.1,844L473.8,845.6L471.6,845.7L469.6,848.8L465.1,860L464.3,862.3L462.9,864.2L461.7,864.7L463,866.4L460.2,869.6L458.6,870.9L455.3,871.9L453.5,873.2L452.6,874.7L453,876.9L451.3,877.4L450.9,876.2L451.9,875L451.6,874.1L444.2,873.1L435.7,869.7L433.1,869L429.8,865.9L430.1,864.2L429.4,862.9L426.4,860.5L427.3,858.9L430.8,858.4L430.2,857.6L425.6,853.9L424.6,854L422.9,852.7L421,852.6L420.9,851.5L419,850.3L417.7,848.6L416.5,846L414.6,844.8L411.5,845.2L411.1,844.1L412.3,843.8L411.8,842.1L413.7,840.5L412.3,840.1L412.2,838.8L416.8,836.7L417.3,834.6L414.4,832.7L413.4,832.6L415.6,828.8L415.2,827.8L418.9,827.9L419.1,827L417.7,824.4L416.7,824.4L416,821.5L413.6,819.2L411.8,818.6L413.3,816.4L414.4,815.1L420.4,813.6L423.2,811.2L426.9,807.7L430,803.8L430.1,801.4L431.1,801.1L432.5,798.8L432.6,795.2L432,791.7L432.6,789.4L430.7,790.1L428.5,788.2L425.4,788.4L425.4,790.1L423.4,790.3L423.5,788.6L421.5,789.3L422.8,792.1L421,791.8L420.6,790.2L419.6,790.4L419.4,792L415.2,792.7L413.4,793.5L411.5,793.7L409.8,792.5L406.6,792.3L405.3,790.6L403.6,789.9L399.4,786.7L397.6,786L394.4,783.4L391.7,782.7L384.3,783.2L383.3,782.7L381.5,783.6L380.2,783.2L380,781.6L378.9,782.3L376.5,785.5L375.2,785.7L373.6,784.8L371.9,786.3L372,787.1L369.2,786.8L363.7,785.3L364.2,786.4L367.7,787.5L365.7,787.9L364.3,789.8L360.5,791.5L362.4,791.6L361.7,793.1L360,794.3L356.3,795.3L354.2,793.6L350.3,793.4L347.2,795.2L348.1,796.8L350.6,794.5L352.6,794.1L354.1,795.2L354,796.4L351.6,798.4L352,799.4L350.4,798.8L348.6,802.5L347.5,804.1L343.1,803.1L341,803.1L341.2,804.8L339.3,804.4L338,801.2L335.8,799.8L335.5,798.3L334.1,798.4L328.1,801.2L326.4,802.7L320.7,805L323,802.4L323.8,801L322.6,800.3L319.3,801.5L317.9,801.8L317.4,804.8L313.1,810L310.4,811.5L308.9,811.6L308.9,810.4L311,809.8L311.1,807.8L308.4,807.4L309.5,806.1L309,804.8L307.9,804.3L306.7,807.8L303.9,810.1L305,811L304.9,813.8L303.9,814.3L302.8,813.5L300.4,814.5L298.5,816L297.3,814.3L297.5,811.5L299.4,809.6L300.2,809.9L299.9,811.8L301,811.6L301.9,809.3L303.2,808.6L301.3,807.1L298.9,806.5L298.1,807L298.4,809.2L296.8,810.4L294.4,810.9L288.3,811.3L284.8,813L283.9,811.3L281.7,813.1L279.5,814L280.4,815.9L280,816.4L276,816.9L273.2,818.6L271.5,818.6L270.8,817.2L268,818.9L266.8,818L267.7,817L266.3,815.1L264.7,812.1L264.9,809.2L266.5,808.8L264.6,806.8L261.4,807.5L259.4,806.2L258.1,806.3L253.9,808.8L248.4,814.6L249.3,818.1L249,821.4L246.7,823.6L246.4,826.7L247,829.5L247,831.9L245,834.1L242.7,834.7L242.1,837L243.4,841L242.7,842.9L240.1,844.2L238.3,845.6L236.2,846.3L236.5,845.1L237.8,844.2L238.6,842.3L240.4,842.7L240.7,841.7L240,839.8L237.6,838L232.8,836.3L231.2,833.8L228.4,832.2L226.2,830.2L225.1,830.4L223.8,832L222.5,832.4L221.8,830.8L224.6,828.6L223.3,827.3L220,825.8L216.9,826.3L214.3,827.4L210.9,827.4L211.2,829.8L209.7,830.1L208.8,829.1L206.5,828.1L205,826.6L202.9,830L201.3,828.7L200.6,829.8L200.3,826.3L199.7,825.8L197.5,829.1L195.4,831.6L192.4,833.2L191.2,832.3L189.8,832.5L189.5,831.4L187,832.6L186.1,831L186.5,829.3L184.2,827.6L183.1,825.4L179.3,823.9L177.9,826.1L175.1,829L172.9,830.7L171.8,832.8L169.8,831L171,830.2L172.3,826L171.7,824.7L171.8,822.2L170.3,821.9L169.6,818.7L170.3,817.7L172.6,816L173.5,814L172.9,811.1L172,808.6L170.9,807.2L171.9,805.8L172.9,802L174.4,802.6L176.1,801.8L180.7,800.7L176.3,798.9L175,799.3L175.9,797.8L177.7,796.5L180.2,798.7L183.2,797.9L184.6,798.7L186.6,799L186.8,801.3L188.6,802.2L189.8,800.4L188.8,799.2L188.8,797.9L190,798.3L193.5,797.6L195,799.8L192.1,798.9L190.7,802.2L192.3,801.4L195.1,801.4L197.3,801L198.1,799.4L202.7,799.1L202.8,797.1L205.8,794.1L205.4,792.7L207.1,792.2L209.3,790.6L211.2,788.7L211.7,786.4L213.9,786.3L214.1,783.4L215.2,783.1L217.5,784L218.7,782.8L222.7,782.8L225.3,782.2L229.3,780.4L230.4,777.4L232,776.7L235.3,773.9L237.7,772.3L240,769.7L241.1,770.1L241.7,767.6L245.8,764.3L250.9,760.7L252.1,759.3L254.1,759L256.7,757.6L257.4,755.6L260.6,753.5L262.3,750.1L267.5,746.3L269.5,745.6L269.6,744.7L274.8,743.1L275.8,742.4L277.3,740L277.9,738.3L278,735.2L275.8,733.7L276.1,732.2L278.8,731.8L281.8,731.9L282.9,731.5L281.3,730.4L284.2,729.8L285.9,728.9L289.3,728L295.3,727.8L295.6,726.1L299,725.9L300.1,724.1L301.8,724L302.4,722.2L306,725.1L308.9,724.5L310.7,725.2L312.2,724.5L314.6,724.4L315.6,725.1L312.4,726.2L311.6,727.2L311.9,729.9L315.5,732.2L319.5,733.2L320.5,733L321.9,730.7L326.8,728.7L329.9,728L338.3,730.5L348.6,730L354.1,728.6L355.6,729.9L363.5,729L367.1,728.4L369.6,727.2L370.4,725.8ZM299.2,693.3L301.1,693L302.9,694.9L300,694.8ZM319.8,676.1L320.6,677.3L320.4,680.7L319.2,681.8L318.3,680.9L317.2,684.1L313.3,683.5L309.6,679.7L310.3,675.5L311.1,674.2L315.8,671.2L315.8,672L317.4,672.7ZM248,845.7L249.7,847.3L247.5,847.4L245.7,846.4L246,845.1ZM247.9,840.4L246.7,841.3L245.2,836.6L246.1,835L249.2,834.8L251.7,836.3L253.2,838.8L256,837.5L257.2,837.6L259.2,836L261.6,836.3L259.6,838.6L257.1,838.8L256.3,839.6L255.7,842.7L253.8,842.4L253.2,840.3L251.5,839.5L250.6,841.1ZM409,794.8L410.5,796.9L408.9,798.8L407.7,801.9L406.1,803.3L403,807.9L402.5,811.1L402.7,812.7L403.6,813.5L404.1,815.6L405.9,818.3L403.1,819.1L398.7,821.2L396.7,822.9L392.5,823.5L392.5,822.2L391.1,821.4L392.4,819.2L390.3,819.8L388.6,816.6L390.2,813.9L392.3,813.8L397,805.8L400.4,803.3L402,800.1L405.2,798.7L407.7,795.2ZM526.1,619.1L525.6,621.3L520.3,622.9L518.2,619.7L519.5,620.1L522,619L523.4,620L525.7,618.6ZM603.2,554.7L605.2,554.9L607.7,554.2L609.6,554.3L609.6,557L609.1,558.3L606.3,563.4L605.7,566L604.9,567.1L598.6,571.5L592.9,573.7L590.6,573.5L590,572.3L590.6,571.3L593.2,570.7L594.1,569.4L594,566.2L597,562L595.4,559.9L591.8,561.2L590.9,559.2L591,556.1L591.9,553.5L594.2,550.2L595,548L597,546.3L599.9,542.9L601.4,541.8L603.5,537.8L606,537.1L606.3,538.2L605.7,542.8L604.6,546.9L602.4,552.5L602.1,555.2L602.8,555.9ZM686.5,896.2L690.7,898.1L691.6,899.4L689.8,902.3L688.4,902.8L686.5,901.6L683.7,897.5L683.5,896.5L685.1,895.3ZM667,832.2L667.4,830L669,828.6L670.9,828.5L672,830.1L671.3,832.3L669.8,833.8L668.1,833.9ZM653.9,809.2L655.6,807.7L655.5,811.1L654.8,813.3L653.9,814.3L653,813ZM661.7,782.2L662.8,782.8L664,785.2L663.9,789.3L662.1,789.4L658.5,787.8L658,786.5L658.1,781.2ZM723.3,1080.1L724.4,1080.5L723.3,1081.3ZM705.1,1014L705.1,1014L705.1,1014ZM705,1013.9L705,1013.9L705,1013.9ZM685.9,944L685.9,942.7L686.9,944.7ZM656.9,861.1L656.9,861.1L656.9,861.1ZM675.2,844.2L675.2,846.2L673.6,846.4L672.7,844.7L673.4,843.6ZM511.9,777.4L512.6,777.4L513.5,779.3L512.4,780ZM517.2,803.8L517.8,804.6L516.7,805.3L516.1,804.2ZM517.1,801.4L517.9,801.8L516.2,802.6L514.8,802.5ZM420.3,807.4L422.4,805.8L423.3,807.1L421.4,808.4ZM267,827.2L265.7,826.4L262.6,826.4L261.3,825.8L264.6,822.9L263.9,821.1L265.3,820L267.1,820.3L266.3,821.2L266.9,824.6L268.4,824L267.8,827ZM278,819L279.2,820.4L277.8,821L275.1,819.4L276.3,818.5ZM288.7,813.9L289.3,814.1L288.3,817.7L287.6,818.3L285.2,818.5L284.4,818L284.3,816.3L287.9,814.9ZM255.3,810.4L255.6,812L252.6,814.5L251.7,814.8L251,813.7L253,811.1ZM868.5,118.8L872.5,119.2L870.8,120L868.6,119.7L864.3,118.4L866.6,117.9ZM967,164.4L970,165L969.3,166L967.7,166.5L967,167.9L964.4,168.9L963.3,170.1L960.5,170.4L958.3,173.7L957,178.3L955.9,180.9L952.4,180L950,180.8L944.9,181.4L941.5,184L937.6,184.9L936.3,185.9L936.3,188.1L938.7,188.5L937.8,189.5L935.9,189.9L935.4,191.3L933,192.3L930.5,191.7L932,194L930.7,195.8L927.4,196.6L924,196.2L922.6,195L922.3,192.7L920.1,192.4L918.2,194.5L917.4,196.5L917.7,198.3L920,200.3L918,201.2L910.6,200.1L906.7,200.7L905.4,201.6L899.9,200.4L898,197.6L896.2,197.5L889.3,199.9L882.4,203.9L874.9,210.2L870.4,216.6L863.2,223.9L860.2,228.1L854.4,238.9L850,248.7L849.3,251.6L849.2,255L850.3,260.4L850.1,263.5L849.1,269.2L848.6,270.7L847.3,272L846.9,275.2L845.5,276L843.1,274.1L842,272.2L839.4,269.7L831,264.9L820.3,261.8L809.1,256.1L804.5,254.9L795,248.9L791.8,245.9L788.8,242.7L783.3,242.2L779,239.7L776,236.5L770.3,234L765.6,233L761,233.3L756.6,234.5L750.5,237.4L742.3,244.5L739.9,246.3L737.6,247.1L733.8,250.2L730.2,255.6L728.2,256.9L726.9,256.6L725.7,255L728,255L728.5,254.1L726.5,253.2L724.6,251.4L723.9,248.6L714.9,239L712.4,238.1L707.9,238.8L704.2,238.3L700.7,239.5L698.7,241.4L697,243.8L694.3,248.9L692.6,254.8L692.4,257.9L693,261.1L694.6,262.8L700,265.5L701.7,266.8L705.7,270.9L706.7,271.3L709.8,270.3L713.1,269.9L715.1,269L718.3,271.1L719.2,272.9L721.8,276.4L725.6,279.3L729.2,283.7L731.2,285L734.9,285.6L736.2,286.3L740.3,289.9L741.2,291.1L740.7,291.8L738.3,292.2L736.3,293.4L733.3,296.8L731.5,297.7L729,297.1L724.5,294.8L721.8,294L719.3,294.1L715.9,296L715.3,295L717.1,292.6L715.7,290.5L713.2,290.4L712.2,291.3L710.5,296.9L706.4,299.6L702.8,301L701.9,303.6L702.6,309.2L702.1,311.5L700.5,312.8L694.1,315.1L692.4,317L690.8,320.9L687.1,319.7L685.1,320.2L681.8,318.3L680.4,314.2L678.7,310.2L678.7,307.3L679.6,305L680.3,300.7L682.8,296.2L683.5,293L685.1,293L685.7,291.7L685.5,288.4L686.4,287.8L686.6,285.4L685.9,283L686.1,280.6L684.3,278.7L681.5,274L679.8,272.2L674.5,270.1L672.1,266.3L670,265.4L667.1,262.8L665.9,258.4L666.7,255.6L668.7,251.9L669.8,247.2L669.7,244.1L668.7,238.9L669.1,236.3L670.8,233.7L672.8,232.6L677.7,232.2L679.7,231.2L681.8,228.4L683.8,227.4L686.1,222.9L688.1,223.5L690.2,226.2L691.2,226.4L692.3,225.5L692.6,222.3L693.9,221L695.8,216.8L699.9,212.1L702,210.5L703.1,208L701.7,205.9L700.9,203.4L698.3,199.9L694.6,196.6L693,194.8L692.4,192L693.8,186.7L696.3,186.7L698.5,185.6L699,183.6L700.1,183.2L707.1,187.9L710.7,191.5L714.4,193L717,195.1L722.2,194.1L725.9,192.3L727.7,192.5L726.9,194.6L727.8,195.9L730.3,196.2L735.4,197.9L738.3,196.8L742.1,193.7L745.3,189.8L747.7,185L748.4,181.9L748.2,178.7L747.5,176.8L744.5,172.6L743.9,169.4L745.2,166.9L743.7,163.6L743.8,162.2L742.1,157.7L743,154.6L744.2,152.1L747.3,149.8L749.4,149.3L751.2,148.3L753.9,145.7L755.4,143.7L756.5,141.2L757.3,138L757.6,132.2L756.1,117.6L756.5,115L760.1,107.1L761.7,94.9L761.8,91.8L760.7,83.2L758.8,74.9L757,70.1L749.5,55.8L748.8,52.9L749.1,49.7L750.7,47.3L751,45.2L752,43.3L751.2,37.7L752.4,35.6L753.4,36.6L753.9,38.9L760.3,37.2L762.7,35.2L762.7,32.7L764.6,30.4L766.7,30.7L768.1,33.5L769.7,34.3L771.8,38L773.9,39.9L778.3,42.9L780.3,44.7L797.1,63.4L801.3,71.2L802.2,72.5L804,73.6L806.6,77.7L816.9,88.1L818.6,88.9L820.9,92.2L824,94.2L828.1,98L832.6,101.1L834.4,101.8L837.4,104.5L840.2,105.2L841.3,107.6L843.2,109.5L850.9,113.5L862.4,117.1L862.4,117.6L858.3,117.3L857.6,117.9L859.5,119.9L860.3,122.5L861,122L863.2,123.2L870.5,122.8L873.8,120.1L879.8,120L882.5,121.4L880.4,123.3L879.6,126.8L881.3,127.4L882.8,127L883.7,125.2L884.7,120.8L886,120.2L887.1,120.9L886.9,122.9L888.3,125.8L889.5,126.6L890.5,128.8L893.8,131L896.4,131.7L903.5,132.4L912.1,132.4L914.4,131.7L916.5,130.1L921.7,123.2L926.2,116.6L929.6,114.1L931.7,111.3L933.4,110.1L935.4,105.3L938.1,101.9L938.4,100.5L939.5,99.8L941.4,103.3L941.6,106.4L940.7,109L938.1,113.3L937.7,114.8L937.2,119.3L933.1,125.6L931.2,130.5L930.6,133.1L931.2,134.4L930.3,138.8L929.6,139.9L929.8,142.1L932.3,146.6L936.7,150.8L938.1,152.9L939.1,156.3L939.8,156.9L941,159.6L942.8,165.3L944.1,167.9L946.1,170.1L948.7,171.8L947.1,172.2L943.7,169.8L942.2,169.5L942.1,171.6L945,172.8L945.2,174.2L948.5,175.1L952.8,175.1L955.4,176.5L955.6,175.7L954.1,173.7L958.6,168.3L960.5,167.4L961.1,165.9L962.4,165.2L964.8,165.1L965.8,164.2ZM654.8,263.4L655.6,264.2L653.5,268.2L653,273.4L652.3,274.9L650.3,276.9L649.3,276.1L648,268.5L649.1,266.1L652.8,264.7ZM942.7,152.2L945.3,154L945.5,154.6L943.1,155.7L942.4,157.2L941.2,157.3L941.8,155.5L943.9,154L937.1,151.3ZM897.3,131.7L897.3,131.7L897.3,131.7ZM736.7,55.9L737.2,56.9L735.8,59.6L734.1,61L732.4,61L728.1,58L727.1,56.5L727.7,55.1L727,53.7L728.6,51.5L730.4,50.8L733.7,52.3ZM722.4,37L723.5,38.8L723.1,46L722.1,50L722,48.1L720.7,45.7L719.7,42.7L719.9,39.3L718.1,36.3L719,36L720.1,37.8ZM647,313.8L647.1,315.1L645.6,315.9L645.3,313.7Z","borders":"M130,952.5L132,955.1L134.4,956.2L140.5,954.7L144.4,953.4L145.7,953.9L149.2,957.3L151.3,958.9L150.5,960.5L154.9,968.7L157.1,971.3L159.9,973.8L160.3,975L159.8,978.2L160,979.8L160.8,981.1L164.8,983L166.8,985.7L167.4,989.1L168.4,991.3L172.2,993.4L175.4,994L177.4,996.8L176.9,1000.3L174.5,1003.9M222.4,918.5L220.5,918.2L219.5,913.7L219,912.9L216.2,911.8L214.7,911.8L212.2,915.5L206,915.6L202.9,916.6L200.8,915.3L201,913L198.8,911.1L196.3,911.9L192.5,911.6L190.6,910.3L187.2,907L186.4,905L186.1,899.3L184.4,894.5L182.9,892.2L181.3,888.5L180.4,887.3L176.8,884.3L175,884.5L171.9,885.4L171.8,888.3L173.4,891.2L172.1,894.4L169.8,894.3L165.3,891.3L163.2,890.4L164.7,886.2L163.4,879.8L164.5,876.8L164.5,873.6L164.9,871.6L167.8,866.6L171.8,862.7L175,861.9L178.5,862.3L181.9,863L183.4,862.8L185.6,859.4L185.2,857.8L185.8,855.8L186.9,854.8M163.2,890.4L160.5,888.9L157.3,886.3L154.8,885.7L151.7,888L148.4,888.2L144.9,890.5L143.4,892.3L143.4,894L142.3,895L139,895.8M135.2,884.2L135.2,881.5L136.5,880.2L137.5,877.8L140.1,876.4L141.9,876.1L143.9,872.7L146.8,871.3L147.3,868.6L146.5,865.5L144.6,865.5L140.2,867.5L138.3,865.5L133.4,861.9L131.6,861.1L128.9,860.9L126,861.2L118.6,860.9M125.7,897.4L119.9,895.8L115.9,893.6L114,891.4L110.1,887.4L109.6,886.1L111,884L110.2,882.2L106.9,880.8L105.1,879.6L101.9,873.7L101.5,872.1L105.1,868.7M190.6,910.3L187.5,910.9L185.7,912L183.6,916L181.8,917.7L180.4,919.9L178.2,921.8L176.9,924L176.5,925.9L175.6,926.9L173.2,927.2L171.7,929.2L170.4,932.4L170,934.3L170.6,937L172.8,940.1L174.5,944.9L174,946.7L172,949.4L172.2,951.1L173.4,953.9L173.1,955.8L171.7,955.9L169,954.9L166.6,957.1L164.7,958.1L161.6,957.6L158.8,959.1L157.2,959.3L151.3,958.9M366.2,868.9L363.6,867.8L362.7,868L360.2,867.2L358.2,863.1L358.6,859.8L357.1,858.7L352.9,858L352.6,853.2L351.3,849.3L350.7,848.8L347.1,848.6L345.1,850.3L343,850L338.9,847.5L334.9,847.2L329.4,844.9L330.6,841.8L330.8,840L330.5,835.1L333.1,833.5L336.3,831L338.2,830.6L340.4,828.8L344.6,828.4L348.3,830.5L350.3,830.1L352.3,829L355.6,828.3L357.5,827.3L358.3,825.8L360.4,824.9L363.2,824.7L371.3,824.8L373.3,825.5L374.7,825.1L376.1,821.9M330.5,835.1L329.8,834L326.6,833.1M329.4,844.9L324.4,844.9L319,847.1L311.2,847.2L307.3,847.6L304.6,849.7L302.1,849.7L300.2,852.6L298.2,856.5L295.1,860.2L293.7,863.8L293.6,865.9L293,867.5L289.9,870.9L287.8,871.6L280.3,871.2L279.3,872.2L279.8,875.5L283.3,880L283.1,881.6L278.6,884.3L276.9,885.8L275.9,889.3L273.8,890.7L272,893.2L270.7,893.6L268.4,891.5L267.3,891.9L267.4,893.3L269,897.3L269,898.9L270.2,902.1L270.3,904.8L269.8,906.2L268,908.5M311.6,727.2L308.4,728.4L309.4,729.5L311,732.7L313,734.4L314.7,735.1L315,736.4L314,737L313.3,741.3L313.3,744.9L311.6,746.7L306.8,748.8L305.4,749.9L305.7,753.3L304.2,755.7L302.9,759.4L301.2,759.1L298.7,759.5L296.9,759.2L295.3,758.2L292.2,758.9L288.6,758.1L286.5,758.8L284.6,761.4L280.9,765.8L276.3,768.4L274.6,771L276.4,772.3L276,774.2L271.3,775.4L266.8,777.2L261.9,776.2L259.9,777.6L257.8,776.9L253.4,778L251.8,776.9L249.4,779.1L246.2,781.2L245.4,782.8L245.6,785.2L244.1,787.5L243.2,790.7L242.2,792.4L240.4,794.1L238.9,796.2L239.3,798.9L235.8,801.8L235.6,803.7L236.2,805.3L234.1,806.6L232.8,809.1L229.9,808.1L227,809L224.1,808.9L222.8,808L221.9,805.3L221.8,803.8L223.2,801.7L223,800.9L218.9,799.7L218,798.4L218.2,797L217.5,795L219.9,789.9L219,786.7L218.7,782.8M239.3,798.9L239.9,800.5L240.1,805.8L242.9,813.6L243.8,815.1L247,817.2L249.3,818.1M374.4,724.9L376.3,726.4L377.2,728.9L378.6,736.2L379.9,739L380.4,741.6L381.7,743.7L382.1,746.8L381.7,748.9L379.2,751.1L377.7,751.6L375.4,750.7L371.3,753.2L369.7,753.6L366.9,753.5L362.7,755.1L362.1,754.6L360.4,749.3L357.7,746.7L353.4,746L353.1,744L352.4,743.4L349.1,743.6L347.4,745.5L344.9,746.7L343.5,748.8L342.2,748.8L340.8,746.8L338.1,744.9L330.9,742.8L329.3,743.2L327.4,747.7L324.9,750.3L324.6,752.4L321.3,753.8L318.5,753.9L317.6,754.9L317.6,756.7L316.2,758L312.1,759.5L310.6,760.9L308.7,760.2L305.1,759.9L302.9,759.4M402.7,721.6L402.8,727.7L405.1,731.7L407.5,732.9L411.5,731.5L412.6,732.6L412.9,738.6L411.3,741.8L410.2,742.1L407.1,740.6L406,741L405.4,745.3L405.7,746.4L407.3,747.6L409.3,748.2L411.4,750L414.2,751.4L416.4,750.6L418.8,751.1L419.5,753.2L421.1,755.9L422.4,756.9L425.2,757.3L426.9,758.9L429.2,758.9L431.7,761L432.4,762.6L431,764.6L428.7,765.8L430.1,768.1L430.3,771.2L432.1,773.3L434.4,774.7L433.9,782.4L434.7,786.9L432.6,789.4M369.2,786.8L369.8,783.2L368.4,780.4L366.8,778.9L367.2,775.3L367,770.9L367.4,766.4L370.3,763.7L373.3,758.9L375.1,756.9L374.9,753.6L375.4,750.7M437.3,730.2L435.2,732L435.8,735L435.7,737.5L439.4,742.1L440.6,742.8L449,745.3L452.1,744.8L453.7,746.2L456.8,750L456.3,753.6L457.1,757.7L457.2,760L455.9,768L458,773L458.1,776L459.1,777.6L461.5,777.7L463,779.6L465,780.8L466.1,782.2L466.4,784.2L468.3,788.3L466.7,789.6L462.3,787.6L461,787.6L457.6,789.3L456.6,789.3L451.3,786.8L449.4,785L449.9,783.2L449.6,781.4L446.2,775.2L443.4,773.8L442.6,771.9L441.1,772.8L441.5,774L440,774.4L437,772.4L435.5,769.8L433.9,768.9L430.1,768.1M480.1,679.2L483.4,682.2L484.4,686.3L486.1,687.8L488.5,688.3L490.7,689.3L493.3,688.9L497.2,689.4L499.1,690.6L502.2,694L504.1,694.8L507.7,694L507.9,695L507,698.2L506.5,703.1L507.5,705.1L509.6,705.8L511,707L512.3,710.6L510.4,713.7L505.8,714.9L501.5,714.5L495.7,715.7L494.3,717.3L492.7,716.4L489.5,716.1L486,715.3L484.2,716.8L483.3,720.2L481.4,723.7L476.4,721.6L474.1,722.4L473.9,723.4L475.1,728L474.5,729.7L472.3,729.7L471.8,732.2L467.7,733.5L465.6,735L462.9,733.4L462.3,734.4L461.1,739.6L459.2,741.9L457.7,741.5L455.3,742.1L452.1,744.8M525.9,632.7L522.3,633.1L520.7,633.9L518.7,634L517.5,634.8L515.6,637.5L514.1,641.5L512.9,646.9L511,649.2L511.6,653L510.6,656L511.3,661.4L510.5,664.7L509.9,670.1L510.7,673L510.2,676.8L510.7,678.9L513,682L512.9,683.9L509.6,688.9L509.1,691.8L507.7,694M557.6,631.3L558.8,633L560.7,634.1L562,635.7L564.2,645.2L564.4,652.6L563.6,658L561.2,660.9L561.2,663L559.4,666.5L558.6,668.9L555.1,672.9L550.2,670.9L546.6,670.3L542.5,668.6L540.6,669.7L539.5,669.6L539.4,667.8L538.2,667.9L534.6,669.4L532.4,668.8L530.8,669.6L528,672.9L525.8,674.8L524.9,677L521.1,680.2L520.2,679.5L520.3,677L519.1,676.1L515.1,675.4L513.8,676.3L513,678.7L510.7,678.9M661.9,520.4L670.3,523.7L670.2,529.2L671.6,531.8L673.9,533.3L676.3,533.3L679.4,535.9L680,537.9L678.6,541.1L675.1,543.4L670.9,543.5L669.7,545L669.1,553.1L668.1,555.2L668.2,558L666.9,564.4L667.7,566.5L669,567.9L672.9,570.5L669.8,574.5L666.1,580.4L663.6,583.4L662.8,585.1L663.8,587.6L664.3,591.7L663.6,592.7L662.1,592.4L659.4,593L656.8,593L655.5,594L654.8,596L651.7,596L648.3,597.1L645.3,597.6L644.2,599.2L645.4,603.6L644.7,607.6L642.9,611.5L642.9,613.4L644,615.1L645.4,614.9L647.2,618.5L647.3,621.9L647.7,625.4L647.1,630.8L646.4,632L643.8,631L642.8,628.6L640.2,625.9L638.8,625.8L637.4,628.5L636.3,629.3L633,630.5L632.3,631.5L632.6,635.4L630,637L629.7,639.5L628.6,640.7L624.8,642.3L624.1,644.8L621.9,646.1L619.4,646.2L617,647.6L616.2,645.3L616.3,641.2L615.1,638.7L612.6,636.8L610.9,634.3L609.7,628.9L608.7,628.3L605.6,628L602.5,629L600.2,630.1L598.6,631.5L597,634.3L594.9,635.6L594.1,639L593.1,639.7L591,639L587.2,640.6L584.6,640.8L581.5,642.8L579.7,641.5L579.3,637.5L577.5,636.1L572.6,634.9L570.8,635.8L570.7,638.2L570,640L568,643.2L566.6,644.3L564.2,645.2M678.7,480.3L683.1,481.3L685.8,480.4L687,480.7L688.9,482.6L692.1,484.5L694.9,484.9L696.7,486.3L700.8,487L703.9,487.2L708.2,489.8L709.8,493.1L711.5,494.7L714.4,495.3L715,496.9L717,499.3L719.3,503.2L718.8,505.5L718.6,510.5L717.7,511.7L715.5,511.9L715.5,514.3L716.4,517L716.6,520L718.5,524L717.2,529L715.3,531.7L714.3,534.4L713.3,536.1L712.2,539.6L712.4,542.2L711.9,546.1L709.1,550.4L707.2,552.1L704.4,552.7L703,553.9L702.5,559.5L702.5,565.9L703.1,570.9L702.5,573.1L700.9,574.6L699.4,575.3L697.7,575L694,576.6L691.6,574.6L687.7,574.4L686.3,573.3L684.4,570.7L682.1,571.3L679.9,570.8L677.5,571.3L672.9,570.5M679.2,388.9L681.9,388.6L684.5,386.5L685.3,386.3L688.5,387.3L698,387L702.3,384.6L704.4,384.7L705,385.9L707.2,386.9L711,389.3L712.5,388.1L715.7,388.8L720.1,387.7L723.7,385L725.3,382.8L726.9,382.3L730.4,383.3L731.7,384.2L732.2,385.5L731.6,386.7L732.9,388.2L733.2,391.1L732,396.1L731.7,399.8L729.5,401.8L728.1,404.4L728.5,406.5L728.3,409.7L727.7,411.6L728,418.5L728.5,421.2L729.8,425.4L728.9,426.2L726.9,426.2L725.8,426.8L725.2,429L725.9,430.3L727.7,432L725.9,436.5L727.1,439.5L727.4,441.8L726.3,444.9L724.2,447.7L722.5,452.5L720.6,456.5L719.8,459.6L721.4,463.5L721.9,465.7L723.6,468.2L725.7,469.9L726.6,473L727.8,474.4L726.2,476.3L725.5,478.7L726.1,480.6L728.1,482.3L728.2,483.8L727.2,486.3L726.5,489.9L725.2,490.6L723.1,492.5L720.3,494.5L716.9,495.9L714.4,495.3M770.9,383.6L766.1,386.9L765.1,389.7L763.6,390.5L760.2,389.9L758,390.4L754.2,392.1L751.2,391.2L748.1,392.8L740.2,398.2L737,401.4L735.7,401.9L731.7,399.8M774,486.7L768.5,485.4L766.3,485.7L765.5,487.4L765.6,491L764.1,493.7L764.2,497.7L762,499.9L757.2,498.2L751.9,502.6L747.9,500.5L746,498.1L747.2,495.6L745.8,494.8L740,494.8L738.4,494.4L734.6,492.2L729.6,490.2L726.5,489.9M739,563.2L736,563.5L734.8,564.4L734.7,569.8L733.4,570.7L730.8,570.8L730.1,571.9L728.4,571.5L726.2,570.1L725.5,569L725.4,566.8L724.6,565.1L723.6,564.4L719.4,563.1L716.2,563.9L714.4,563.3L712,560.6L709.9,559.9L705.3,560.7L702.5,559.5M734.6,636L729,634.7L724.3,633L722.5,631.2L721.3,631.6L721.9,634.8L719.9,636.6L717.1,640.1L715.4,640.4L713,639L706,633L703.3,631.7L703.4,630.5L702.7,626.5L700.9,625.2L700,622.9L695.1,619.4L687.3,617.4L685,617.1L681.9,618.2L678.2,621.7L675.7,622.1L672,623.8L662.8,629.5L659.3,630.9L657.2,633.1L654.6,634.8L646.6,633.1L646.4,632M741.3,713L737.8,712.6L735.3,710.6L732.7,707.5L730.3,706.1L727.8,705.4L723.5,703.1L718.4,703L713.2,704.2L712,705.8L710.5,706.2L703.2,707L699.7,706.3L690.7,702.5L688.5,700.8L684.6,696.3L681.1,691.4L678.1,691.4L675.7,690.1L674.2,688.3L673.5,686.4L672.3,682.9L675.1,682.7L677.5,681.7L680,680L681.3,677.3L682.6,675.9L685.6,675.1L686.3,673.9L688.8,671.4L692.1,671.1L694.4,669.7L697.7,668.7L700.1,668.9L701.4,667.3L702.3,664.2L703.9,661.3L704.2,658.4L703,649L705.4,646L704.4,643.1L704.3,639.7L703.3,631.7M685.3,722.3L686.4,717.7L685,712.1L685.5,707.1L684.9,704.4L683.3,702.1L680.7,695.5L678.1,691.4M681.2,730.8L676.1,729.1L673.6,727.4L667,724.2L665.6,724.3L663.7,725.8L662.2,725.7L664,727.5L663.3,729.2L663.4,732.8L662.7,732.6L659.2,728.3L657.9,727.6L653.4,727.1L650.4,726.1L648,723.9L644.8,722.1L643.3,721.9L638.4,719L635.9,716.6L634.7,714.6L633.2,710.8L631.8,709.5L633.5,707.9L635.8,706.6L636.9,706.5L639.6,708.1L651.5,710.9L658,714.5L660.8,714.6L664.9,712.7L665.8,712.9L666.5,714.5L670.4,713.9L672.5,712.6L676.1,712.6L679,711.1L685,712.1M642.7,759.2L638.9,758.1L637.9,757.3L635.6,753.3L635.4,750.2L637,747.3L636.2,742.8L636.1,741L634.9,740.6L631.2,741.2L631.5,739.8L633,737.2L641.2,732.3L642.7,729.9L643.2,725.8L642.9,723.5L643.3,721.9M550.2,791.6L549.9,787.8L550.4,784.7L551.4,781.9L552.7,780.8L556.5,779.5L558.7,777.1L559.6,774.8L561.7,772.3L562.5,768.5L563.2,767.4L567.3,762.9L568.7,759.1L569.2,755L571.1,754.3L573.2,752.1L576.8,749.5L580.5,747.8L581.8,746.2L585,745L586.6,743.5L587.3,741.6L586.4,739.6L586.5,738.2L588,735.7L587.6,734.1L588.1,729.3L590.3,727.5L591.1,724.6L592.1,725.8L592.6,728.5L593.7,732.3L593.9,735.3L593.4,737.4L593.6,739.9L593,742.7L593.6,747.2L595.1,747.8L598.9,747.4L600.3,748.8L601.2,753L602.1,754.9L604.8,757.1L607.2,756.9L608.6,755.4L609.3,753.6L608.9,750.2L608.9,747.6L609.8,741.5L610.4,739.5L611.7,739L613.8,740.7L616.2,741.4L618.3,743.1L619.7,743.5L627.2,742.4L631.2,741.2M509.3,766.9L507.7,764.6L506.9,762.4L504.8,759.1L505.2,752.3L507.8,748.5L509.4,745.2L510.4,744.3L512.4,745L514.8,743.7L518.3,743L520.8,742L524.6,744.6L525.3,746.1L527.5,748.9L530.7,750.2L532.5,751.7L534.8,752L538.4,750.2L540.1,750.1L544.5,752.2L545.7,753.4L547.4,753.7L549.9,752.5L551.8,751.1L554.6,749.9L554.1,752.2L555,754.6L556.1,755.6L558.5,755.2L560,754.4L562.2,754.1L566.2,754.9L569.2,755M465.1,860L462.6,858.7L457.6,852.9L456.6,850.7L456.7,849.3L458.3,848.4L459.3,846.2L460.7,845.8L463.1,843.8L464.7,841.4L465.9,838.6L467.7,837.4L470.7,837.5L471.5,836.9L470.6,834.7L472.1,829.4L472,825L472.7,821.4L471.7,818.4L472.1,817.2L469.9,811.9L470,810.7L471.5,808.9L475,808.2L477.6,806.3L478.2,804.3L477.7,803.3L475.9,802.7L474.9,801L472.6,800.8L470.4,799.7L469.1,798.1L469.5,795L468.4,793.5L470.3,792.4L469.6,789.2L468.3,788.3M466.4,784.2L471,782.4L472.7,780.1L472.1,777.9L473.4,777.4L476.6,778.1L480,778.1L484.1,777L487,775.2L489.2,772.2L491.1,764.4L491.7,759.5L491.3,758.2L489.2,754.6L495.9,752.6L497.2,753.2L498.3,755.2L501.7,757.7L504.8,759.1M413.3,816.4L414.1,817.7L419.2,818.3L426.3,816.8L427.5,816.3L434.7,814.4L438.6,814.4L443,812.1L445.6,811.9L446.5,818L449.1,822.2L448.6,823.5L446.3,823.6L444.6,825L439.8,832L439.5,834.2L440.6,835.3L441.7,837.9L442.9,839.4L443.3,841L442.3,845.5L442.9,847.3L444.6,847.7L447.2,846.2L450.3,847L453.1,846.4L455,846.9L456.7,849.3M449.4,785L447.1,790.9L445.9,796L444.4,799.3L444.7,800.4L446.8,803.5L447.4,806.7L447,810.8L445.6,811.9M319.3,801.5L319.7,799L318.6,795.9L316.7,792L316.9,789.2L315.7,786.3L315.4,783.5L315.5,779.1L313.4,775.5L312.8,773.1L312.8,764.7L310.6,760.9M654.6,634.8L653.5,636.9L653.5,638.5L655.2,640.3L655.1,641.3L653.3,644.1L653.3,647.5L652,652.8L652.4,653.6L655.3,655.3L658.7,655.7L659.9,656.6L659.6,659.1L657.4,662.8L656.4,666.6L654.3,670.5L654.3,671.9L657.9,676.6L660.2,678.7L663.7,678.2L668.5,679.1L671.4,681.4L672.3,682.9M673.5,686.4L669.9,684.6L667.2,683.9L664.5,683.9L662.2,685L658.8,682.7L656.8,682L652.7,681.7L648.6,680.8L646.4,679.8L643.3,679L641.8,679L640.6,680.6L638.1,684.9L638,687.5L636.8,689L633.4,690.3L627.9,693.1L623.7,695.8L621.9,696.4L619.2,700.4L615,697.2L614.2,696.2L614,690.3L611.9,688.5L611.5,686.9L612.8,686.6L613.5,685.5L612.4,679.6L614.7,676.8L614.3,671.7L613.8,670.6L612,669.5L610.4,669.4L608.1,670.4L603.9,670.7L601.1,668.4L600.4,666.1L601.9,658.9L603.6,655.1L606.2,654.1L607,652.9L607,651.1L609.4,649.9L612.8,649.3L617,647.6M619.2,700.4L619.1,701.8L620.1,705.5L617.2,708.1L614.9,708.6L612.7,705.9L609,705.5L606,706.3L604.8,705.7L603.8,702.8L600,701.6L598.8,702.9L596,708.2L594.3,709.3L593.1,708.6L592,709.2L590,713.6L591.3,716.3L589.4,719.7L590.2,723.3L591.1,724.6M554.6,749.9L556.3,745.8L555.5,742.9L557.3,742.2L557.8,741.2L556.9,738.3L557.1,736L556.6,734.2L553.7,731.8L552.3,727.6L552.3,724.5L550.1,721.3L548.5,717.7L545.8,716.2L544.2,714.6L542.2,714.2L541.7,713L544.6,708.3L546.6,707L549.5,706.8L552.7,702.4L555.9,696.9L556.2,695.1L554,692.2L553.7,690.9L555.1,686.9L555,684.5L557.7,680.2L558.4,677.2L557.5,675L555.1,672.9M489.2,754.6L488,752.5L487.9,750.1L489,746.5L489.8,741.3L489.3,737.2L488.3,733.8L487.2,731.5L485.3,731.5L483.7,729.4L483.2,726.9L481.4,723.7M631.8,709.5L628.8,709.4L624.8,708.2L620.1,705.5","start":[745,203],"pos":{"jozankei":[735.7,209.9],"akan":[882.4,168.5],"noboribetsu":[739.4,243.5],"toya":[716.1,238],"sukayu":[726.4,371.9],"namari":[735.1,462.4],"nyuto":[724.9,430.7],"naruko":[727.1,501.1],"ginzan":[712.7,520.3],"zao":[709,545.1],"iizaka":[712.8,568.8],"nasu":[688.1,618.7],"ikaho":[637.3,665.5],"kusatsu":[613.8,660.7],"yuzawa":[626.2,633.4],"nozawa":[603.2,626.2],"shibu":[593.4,648.1],"unazuki":[556,642.5],"yamanaka":[488.3,682.1],"gero":[537.1,712.7],"hakone":[636.4,744.2],"atami":[643.3,767.1],"totsukawa":[453.6,838.4],"shirahama":[427.5,859.9],"arima":[423.2,782],"kinosaki":[399.7,723.8],"misasa":[346.9,734.8],"yubara":[333,754.4],"iya":[340.3,843.9],"dogo":[279.6,843.1],"tamatsukuri":[297.4,734.8],"yuda":[204.1,817.6],"beppu":[212.6,872.1],"yufuin":[189.2,877.6],"kurokawa":[176.2,897.7],"ureshino":[114.4,885.6],"unzen":[128.2,911.5],"kirishima":[153.7,973.2],"ibusuki":[143.1,1018.3]}};

// ---------- 共通の部品: セーブ・画面・キャンバス・乱数
const SAVE_KEY = 'onsen-meguri-v1';
// done: 温泉地ごと { quiz, game(1〜3), date, visits } / best: ゲームの いちばんの ランク / ach: 実績 / stats: 数 / at: いま いる 温泉地
// id・cloudAt: ID の クラウド保存(cloud.js)。t: さいごに 保存した 時刻
const S_DEF = { v: 1, t: 0, id: null, cloudAt: 0, done: {}, best: {}, ach: {}, stats: {}, at: null };
const fillSave = d => Object.assign(JSON.parse(JSON.stringify(S_DEF)), d && typeof d === 'object' ? d : {});
let S = (() => { let d = null; try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { d = null; } return fillSave(d); })();
function save() { S.t = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 保存できなくても あそべる */ } if (typeof CLOUD !== 'undefined') CLOUD.queue(); }
// ブラウザが 勝手に 記録を 消さないように たのむ(できる ブラウザだけ)
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* なくても あそべる */ }
function today() { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }
function bump(k, n = 1) { S.stats[k] = (S.stats[k] || 0) + n; save(); }
const cleared = id => !!(S.done[id] && S.done[id].date);
const onsenIndex = id => ONSEN.findIndex(o => o.id === id);
// 前の 温泉に 入ったら 次が ひらく(入った 温泉は いつでも 行ける)
const unlocked = i => i === 0 || cleared(ONSEN[i].id) || cleared(ONSEN[i - 1].id);

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const app = () => document.getElementById('app');
let cleanup = null; // 画面を かえる ときに 止める もの(ゲームの ループなど)
function show(html, cls = '') {
  if (cleanup) { try { cleanup(); } catch (e) { /* 止めそこねても 次の 画面へ */ } cleanup = null; }
  const a = app();
  a.className = cls;
  a.innerHTML = html;
  window.scrollTo(0, 0);
  return a;
}
function shuffle(a, rnd = Math.random) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// キャンバスの 舞台: 決まった 大きさ(W×H)の 絵を、箱に 入るだけ 大きく 出す
function makeStage(box, W, H) {
  const cv = document.createElement('canvas');
  cv.className = 'gcv';
  box.appendChild(cv);
  const ctx = cv.getContext('2d');
  let scale = 1, dpr = 1;
  const fit = () => {
    const r = box.getBoundingClientRect();
    if (!r.width || !r.height) return;
    scale = Math.min(r.width / W, r.height / H);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  };
  const ro = new ResizeObserver(fit); ro.observe(box); fit();
  const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  const reset = () => ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  return { cv, ctx, W, H, at, reset, stop: () => ro.disconnect() };
}
// 毎フレーム 呼ぶ(dt は秒)。止める 関数を 返す
function loop(fn) {
  let id = 0, last = performance.now(), alive = true;
  const step = t => { if (!alive) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt, t); if (alive) id = requestAnimationFrame(step); };
  id = requestAnimationFrame(step);
  return () => { alive = false; cancelAnimationFrame(id); };
}
function emoji(ctx, ch, x, y, size, rot = 0) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(ch, 0, size * 0.05);
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function label(ctx, text, x, y, size = 16, color = '#fff', align = 'center') {
  ctx.save(); ctx.font = `800 ${size}px "M PLUS Rounded 1c", system-ui, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 5); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}
// 主人公(タオルを 頭に のせた 子ども)
function drawHero(ctx, x, y, s = 1, face = 1, t = 0, run = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face * s, s);
  const leg = run ? Math.sin(t * 18) * 4 : 0;
  ctx.fillStyle = '#3b6fd8'; // ゆかた
  ctx.fillRect(-6, 4, 5, 9 + leg * 0.3); ctx.fillRect(1, 4, 5, 9 - leg * 0.3);
  ctx.fillStyle = '#ffcf9e'; ctx.fillRect(-6, 12 + leg * 0.3, 5, 3); ctx.fillRect(1, 12 - leg * 0.3, 5, 3);
  ctx.fillStyle = '#4d86ff'; roundRect(ctx, -8, -6, 16, 13, 4); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(-8, 0, 16, 2.5); // 帯
  ctx.fillStyle = '#ffd9b0'; ctx.beginPath(); ctx.arc(0, -13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(3.5, -13, 1.4, 0, 7); ctx.arc(-2, -13, 1.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff9a9a'; ctx.beginPath(); ctx.arc(5.5, -10, 1.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#cfd8e6'; ctx.lineWidth = 1; // タオル
  ctx.beginPath(); ctx.ellipse(0, -21, 9, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
// ゲームの 画面の わく: 上に 名前と「やめる」、下に キャンバスの 箱
function gameFrame(title, sub = '') {
  show(`<div class="gwrap">
    <div class="ghead"><button id="quit" class="btn sm">✕ やめる</button><b class="gtitle">${esc(title)}</b><span class="ghud" id="hud">${sub}</span></div>
    <div class="gbox" id="gbox"></div>
    <div class="gpad" id="gpad"></div>
  </div>`, 'is-game');
  return { box: $('#gbox'), pad: $('#gpad'), hud: $('#hud') };
}
// 箱が 横長なら 横長の 舞台、たて長なら たて長の 舞台を つかう
function pickSize(box, p = [360, 480], l = [540, 320]) { const r = box.getBoundingClientRect(); return r.width > r.height * 1.15 ? l : p; }

// ---------- ミニゲーム その1: たからさがし・しんけいすいじゃく・おけキャッチ・砂むし
// どのゲームも GAME_IMPL[type](opt, end) の形。opt = { lv, theme, goal, onsen }。
// end({ win, rank(1〜3), note }) で おわりを 知らせる。止める 関数を return する
const GAME_IMPL = {};
const BATH_ITEMS = [
  ['🧼', 'せっけん'], ['🧽', 'スポンジ'], ['🦆', 'アヒル'], ['🧴', 'シャンプー'], ['🪥', 'はブラシ'],
  ['🪣', 'おけ'], ['🧺', 'かご'], ['🥛', 'ぎゅうにゅう'], ['🩴', 'ぞうり'], ['🪮', 'くし'], ['🍶', 'とっくり'], ['🧖', 'サウナの人'],
];
const DECOYS = ['🍂', '🌿', '📦', '🧸', '🎈', '🍃', '🪨', '⭐', '🍊', '🐟', '🐚', '👟', '📚', '🎀', '🧦', '🧤', '🪀', '🍄', '🌸', '🔔', '🎏', '🪁', '🧩', '🍙', '🍡', '🐢', '🦀', '🌂', '🕯️', '🧷', '📮', '🪴', '🍵', '🎐', '🏮', '🐸', '🌰', '🍥'];

// ===== たからさがし
GAME_IMPL.treasure = (opt, end) => {
  const lv = opt.lv;
  const R = rng(Date.now());
  const targets = shuffle(BATH_ITEMS, R).slice(0, 5).map(([ch, name]) => ({ ch, name, found: false }));
  const nDecoy = 34 + lv * 12, time0 = 95 - lv * 10;
  const { box, pad, hud } = gameFrame('たからさがし');
  pad.innerHTML = `<div class="tlist">${targets.map((t, i) => `<span class="titem" data-i="${i}">${t.ch}<small>${t.name}</small></span>`).join('')}</div>
    <button class="btn sm" id="hint">💡 ヒント(のこり 2)</button>`;
  const [W, H] = pickSize(box, [360, 480], [520, 320]);
  const st = makeStage(box, W, H), ctx = st.ctx;
  // 物を ならべる: 場所が かさならないように すこし はなす
  const objs = [];
  const place = (ch, size, target) => {
    for (let k = 0; k < 60; k++) {
      const x = 22 + R() * (W - 44), y = 70 + R() * (H - 92);
      if (objs.every(o => Math.hypot(o.x - x, o.y - y) > (o.size + size) * 0.42)) { objs.push({ ch, x, y, size, rot: (R() - 0.5) * 1.2, target }); return; }
    }
    objs.push({ ch, x: 22 + R() * (W - 44), y: 70 + R() * (H - 92), size, rot: (R() - 0.5) * 1.2, target });
  };
  targets.forEach(t => place(t.ch, 30 - lv * 2, t));
  for (let i = 0; i < nDecoy; i++) place(DECOYS[Math.floor(R() * DECOYS.length)], 22 + R() * 14, null);
  // ゆげ: ふわふわ 流れる。こすると うすく なる
  const puffs = Array.from({ length: 6 + lv * 3 }, () => ({ x: R() * W, y: 60 + R() * H, r: 34 + R() * 30, a: 0.8, v: 6 + R() * 10 }));
  let left = time0, hints = 2, flash = null, over = false, marks = [], shake = 0, t = 0;
  const hudUp = () => { hud.textContent = `⏱ ${Math.ceil(left)}  みつけた ${targets.filter(x => x.found).length}/5`; };
  const draw = () => {
    // かべの タイル
    ctx.fillStyle = '#bfe6f5'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // 富士山の かべ絵
    const m = W / 2;
    ctx.fillStyle = '#7fb3e6'; ctx.beginPath(); ctx.moveTo(m - 140, 64); ctx.lineTo(m, 4); ctx.lineTo(m + 140, 64); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(m - 30, 17); ctx.lineTo(m, 4); ctx.lineTo(m + 30, 17); ctx.lineTo(m + 15, 22); ctx.lineTo(m, 16); ctx.lineTo(m - 15, 22); ctx.fill();
    // ゆかと 湯ぶね
    ctx.fillStyle = '#d8cfb8'; ctx.fillRect(0, H * 0.75, W, H * 0.25);
    ctx.fillStyle = opt.onsen.water; ctx.globalAlpha = 0.55; ctx.fillRect(0, H * 0.69, W, H * 0.06); ctx.globalAlpha = 1;
    for (const o of objs) if (!(o.target && o.target.found)) emoji(ctx, o.ch, o.x, o.y, o.size, o.rot);
    for (const m of marks) { ctx.strokeStyle = m.ok ? '#ff4d6d' : 'rgba(80,80,80,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(m.x, m.y, m.ok ? 20 : 12, 0, 7); ctx.stroke(); }
    for (const p of puffs) {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(255,255,255,${p.a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    if (flash) { ctx.strokeStyle = `rgba(255,210,0,${0.5 + Math.sin(t * 12) * 0.5})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(flash.x, flash.y, 34, 0, 7); ctx.stroke(); }
    if (shake > 0) label(ctx, 'ちがうよ −3びょう', W / 2, 40, 18, '#ffd0d0');
  };
  const stopLoop = loop(dt => {
    if (over) return;
    t += dt; left -= dt; shake -= dt;
    if (flash && (flash.t -= dt) < 0) flash = null;
    for (const p of puffs) { p.y -= p.v * dt; p.x += Math.sin(t + p.r) * 6 * dt; if (p.y < 20) { p.y = H + p.r * 0.5; p.x = Math.random() * W; } p.a = Math.min(0.8, p.a + dt * 0.08); }
    marks = marks.filter(m => (m.t -= dt) > 0 || m.ok);
    if (left <= 0) { over = true; SE.play('over'); hudUp(); return end({ win: false }); }
    hudUp(); draw();
  });
  let rubbing = false, moved = 0, downAt = null;
  st.cv.addEventListener('pointerdown', e => { rubbing = true; moved = 0; downAt = st.at(e); st.cv.setPointerCapture(e.pointerId); });
  st.cv.addEventListener('pointermove', e => {
    if (!rubbing) return;
    const p = st.at(e); moved += Math.hypot(p.x - downAt.x, p.y - downAt.y); downAt = p;
    for (const f of puffs) if (Math.hypot(f.x - p.x, f.y - p.y) < f.r) f.a = Math.max(0, f.a - 0.08);
  });
  st.cv.addEventListener('pointerup', e => {
    rubbing = false;
    if (over || moved > 14) return;
    const p = st.at(e);
    const hit = objs.filter(o => o.target && !o.target.found && Math.hypot(o.x - p.x, o.y - p.y) < o.size * 0.7)[0];
    if (hit) {
      hit.target.found = true; marks.push({ x: hit.x, y: hit.y, ok: true }); SE.play('ok');
      pad.querySelector(`[data-i="${targets.indexOf(hit.target)}"]`).classList.add('is-found');
      if (flash && flash.o === hit) flash = null;
      if (targets.every(x => x.found)) {
        over = true; draw(); SE.play('clear');
        const rank = left > time0 * 0.5 ? 3 : left > time0 * 0.25 ? 2 : 1;
        setTimeout(() => end({ win: true, rank, note: `のこり ${Math.ceil(left)}びょう` }), 600);
      }
    } else { left -= 3; shake = 0.8; marks.push({ x: p.x, y: p.y, ok: false, t: 0.6 }); SE.play('ng'); }
  });
  $('#hint').onclick = () => {
    if (!hints || over) return;
    const o = objs.find(x => x.target && !x.target.found); if (!o) return;
    hints--; flash = { x: o.x, y: o.y, t: 2.5, o }; $('#hint').textContent = `💡 ヒント(のこり ${hints})`; SE.play('select');
    for (const f of puffs) if (Math.hypot(f.x - o.x, f.y - o.y) < f.r + 30) f.a = 0;
  };
  hudUp();
  return () => { stopLoop(); st.stop(); };
};

// ===== しんけいすいじゃく(DOMの カード)
GAME_IMPL.memory = (opt, end) => {
  const lv = opt.lv;
  const pairs = lv >= 2 ? 8 : 6;
  const SETS = {
    tamatsukuri: [['📿', 'まがたま'], ['⛩️', 'じんじゃ'], ['🦢', 'しらさぎ'], ['🌸', 'さくら'], ['🐉', 'りゅう'], ['🪨', 'いし'], ['💎', 'ほうせき'], ['🎋', 'ささ'], ['🌊', 'かわ']],
    akan: [['🟢', 'まりも'], ['🦌', 'しか'], ['🐻', 'くま'], ['🌲', 'もり'], ['🛶', 'ふね'], ['🦉', 'ふくろう'], ['🐟', 'さかな'], ['❄️', 'ゆき'], ['🏔️', 'やま']],
    misasa: [['🐺', 'おおかみ'], ['🌉', 'はし'], ['🏞️', 'かわ'], ['♨️', 'おんせん'], ['🐸', 'かえる'], ['🌸', 'さくら'], ['🦀', 'かに'], ['🍐', 'なし'], ['⛰️', 'やま']],
    ureshino: [['🍵', 'おちゃ'], ['🦢', 'つる'], ['🍲', 'ゆどうふ'], ['♨️', 'おんせん'], ['🐟', 'なまず'], ['🏺', 'やきもの'], ['🌸', 'さくら'], ['🍃', 'ちゃば'], ['⛰️', 'やま']],
    sukayu: [['🦌', 'しか'], ['🌲', 'ヒバの木'], ['⛰️', 'やま'], ['♨️', 'おんせん'], ['🍎', 'りんご'], ['❄️', 'ゆき'], ['🐻', 'くま'], ['🪵', 'まき'], ['🍄', 'きのこ']],
  };
  const theme = SETS[opt.onsen.game.set || opt.onsen.id] || SETS.sukayu;
  const deck = shuffle(shuffle(theme).slice(0, pairs).flatMap(p => [p, p]));
  const maxMiss = pairs * 2 - lv;
  const { box, hud } = gameFrame('しんけいすいじゃく');
  box.innerHTML = `<div class="mgrid ${pairs === 8 ? 'm4' : 'm3'}">${deck.map((c, i) => `<button class="mcard" data-i="${i}" aria-label="カード"><span class="mf">${c[0]}<small>${c[1]}</small></span><span class="mb">♨</span></button>`).join('')}</div>`;
  let open = [], got = 0, miss = 0, lock = false, over = false;
  const hudUp = () => { hud.textContent = `そろった ${got}/${pairs}  ミス ${miss}/${maxMiss}`; };
  box.querySelector('.mgrid').addEventListener('click', e => {
    const b = e.target.closest('.mcard'); if (!b || lock || over || b.classList.contains('is-open')) return;
    b.classList.add('is-open'); SE.play('select'); open.push(b);
    if (open.length < 2) return;
    const [a, c] = open; open = [];
    if (deck[a.dataset.i][0] === deck[c.dataset.i][0]) {
      got++; a.classList.add('is-got'); c.classList.add('is-got'); SE.play('ok');
      if (got === pairs) { over = true; SE.play('clear'); setTimeout(() => end({ win: true, rank: miss <= pairs / 3 ? 3 : miss <= pairs * 0.8 ? 2 : 1, note: `ミス ${miss}かい` }), 700); }
    } else {
      miss++; lock = true; SE.play('ng');
      setTimeout(() => { a.classList.remove('is-open'); c.classList.remove('is-open'); lock = false; if (miss >= maxMiss && !over) { over = true; SE.play('over'); end({ win: false }); } }, 750);
    }
    hudUp();
  });
  hudUp();
  return () => {};
};

// ===== おけキャッチ
GAME_IMPL.catch = (opt, end) => {
  const lv = opt.lv, snow = opt.theme === 'snow';
  const goal = 18 + lv * 4;
  const CT = { snow: [['🧼', '🧽', '🦆', '🍶', '🧴', '🍎'], ['🧊', '🪨']], beach: [['🧼', '🦆', '🐚', '🧴', '🍉', '🐼'], ['🪨', '🦀']], kokeshi: [['🧼', '🦆', '🪆', '🍵', '🍁', '🧴'], ['🪨', '🐝']], river: [['🧼', '🦆', '🍙', '🧴', '🍑', '🧽'], ['🪨', '🐝']] };
  const [good, bad] = CT[opt.theme] || CT.beach;
  const { box, hud } = gameFrame('おけキャッチ');
  const [W, H] = pickSize(box);
  const st = makeStage(box, W, H), ctx = st.ctx;
  let px = W / 2, tx = W / 2, items = [], got = 0, hearts = 3, spawn = 0, t = 0, over = false, inv = 0, pops = [];
  const flakes = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 20 + Math.random() * 30 }));
  const hudUp = () => { hud.textContent = `${'❤️'.repeat(hearts)}${'🤍'.repeat(3 - hearts)}  ${got}/${goal}`; };
  const stopLoop = loop(dt => {
    if (over) return;
    t += dt; inv -= dt;
    px += (tx - px) * Math.min(1, dt * 14);
    const speed = 1 + got / goal * (0.6 + lv * 0.15);
    if ((spawn -= dt) <= 0) {
      spawn = Math.max(0.32, 0.95 - lv * 0.08 - got * 0.012);
      const isBad = Math.random() < 0.26 + lv * 0.04;
      items.push({ x: 24 + Math.random() * (W - 48), y: -20, v: (110 + Math.random() * 60) * speed, ch: isBad ? bad[Math.floor(Math.random() * bad.length)] : good[Math.floor(Math.random() * good.length)], bad: isBad, wob: Math.random() * 6 });
    }
    for (const it of items) { it.y += it.v * dt; if (lv >= 3 && !it.bad) it.x += Math.sin(t * 3 + it.wob) * 30 * dt; }
    for (const it of items) {
      if (it.done) continue;
      if (it.y > H - 70 && it.y < H - 34 && Math.abs(it.x - px) < 40) {
        it.done = true;
        if (it.bad) { if (inv <= 0) { hearts--; inv = 1; SE.play('ng'); pops.push({ x: it.x, y: it.y, s: 'いたっ', t: 0.8 }); } }
        else { got++; SE.chain(1 + (got % 5)); pops.push({ x: it.x, y: it.y, s: '+1', t: 0.6 }); }
      }
    }
    items = items.filter(it => !it.done && it.y < H + 30);
    pops = pops.filter(p => (p.t -= dt) > 0);
    // 絵
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, snow ? '#9fb8d8' : '#7fd0ff'); g.addColorStop(1, snow ? '#eef4fb' : '#fff3cf');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (snow) { ctx.fillStyle = '#fff'; for (const f of flakes) { f.y += f.v * dt; if (f.y > H) f.y = -4; ctx.beginPath(); ctx.arc(f.x, f.y, 2, 0, 7); ctx.fill(); } }
    else { ctx.fillStyle = '#4fb6e8'; ctx.fillRect(0, 150, W, 40); }
    ctx.fillStyle = snow ? '#fff' : '#f3e2b0'; ctx.fillRect(0, H - 30, W, 30);
    for (const it of items) emoji(ctx, it.ch, it.x, it.y, 30);
    // おけ
    if (!(inv > 0 && Math.floor(t * 12) % 2)) {
      ctx.fillStyle = '#d9a35b'; ctx.strokeStyle = '#8a5a22'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px - 38, H - 66); ctx.lineTo(px + 38, H - 66); ctx.lineTo(px + 30, H - 32); ctx.lineTo(px - 30, H - 32); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#555'; ctx.beginPath(); ctx.moveTo(px - 35, H - 56); ctx.lineTo(px + 35, H - 56); ctx.moveTo(px - 32, H - 42); ctx.lineTo(px + 32, H - 42); ctx.stroke();
    }
    for (const p of pops) label(ctx, p.s, p.x, p.y - (0.8 - p.t) * 40, 18, p.s === '+1' ? '#fff' : '#ffb0b0');
    hudUp();
    if (hearts <= 0) { over = true; SE.play('over'); return end({ win: false }); }
    if (got >= goal) { over = true; SE.play('clear'); return end({ win: true, rank: hearts === 3 ? 3 : hearts === 2 ? 2 : 1, note: `ハート のこり ${hearts}` }); }
  });
  const move = e => { tx = clamp(st.at(e).x, 36, W - 36); };
  st.cv.addEventListener('pointerdown', e => { st.cv.setPointerCapture(e.pointerId); move(e); });
  st.cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') move(e); });
  const key = e => { if (e.key === 'ArrowLeft') tx = clamp(tx - 40, 36, W - 36); if (e.key === 'ArrowRight') tx = clamp(tx + 40, 36, W - 36); };
  window.addEventListener('keydown', key);
  hudUp();
  return () => { stopLoop(); st.stop(); window.removeEventListener('keydown', key); };
};

// ===== 砂むし(出てきた お客さんに すなを かける)
GAME_IMPL.sand = (opt, end) => {
  const lv = opt.lv, goal = 20 + lv * 2, time0 = 45;
  const { box, hud } = gameFrame('砂むし');
  const [W, H] = pickSize(box), land = W > H;
  const cols = land ? 4 : 3, rows = land ? (lv >= 5 ? 3 : 2) : (lv >= 5 ? 4 : 3);
  const st = makeStage(box, W, H), ctx = st.ctx;
  const holes = [], gy = (H - 150) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) holes.push({ x: W / cols * (c + 0.5), y: 130 + r * gy, who: null, t: 0, life: 0 });
  let score = 0, miss = 0, left = time0, spawn = 0.6, over = false, t = 0, pops = [];
  const hudUp = () => { hud.textContent = `⏱ ${Math.ceil(left)}  すなを かけた ${score}/${goal}`; };
  const stopLoop = loop(dt => {
    if (over) return;
    t += dt; left -= dt;
    if ((spawn -= dt) <= 0) {
      spawn = Math.max(0.35, 0.85 - lv * 0.06 - (time0 - left) * 0.006);
      const free = holes.filter(h => !h.who);
      if (free.length) {
        const h = free[Math.floor(Math.random() * free.length)];
        h.who = Math.random() < 0.22 + lv * 0.02 ? 'crab' : 'guest';
        h.t = 0; h.life = Math.max(0.7, 1.6 - lv * 0.12 - (time0 - left) * 0.01);
      }
    }
    for (const h of holes) if (h.who) {
      h.t += dt;
      if (h.t > h.life) { if (h.who === 'guest') { miss++; pops.push({ x: h.x, y: h.y - 30, s: 'さむい〜', t: 0.8, c: '#bfe0ff' }); } h.who = null; }
    }
    pops = pops.filter(p => (p.t -= dt) > 0);
    // 絵: 海と すなはま
    ctx.fillStyle = '#8fd3ff'; ctx.fillRect(0, 0, W, 90);
    ctx.fillStyle = '#4aa8e0'; ctx.fillRect(0, 70, W, 30);
    ctx.fillStyle = '#5a7a5a'; ctx.beginPath(); ctx.moveTo(W - 120, 72); ctx.lineTo(W - 70, 30); ctx.lineTo(W - 20, 72); ctx.fill(); // 開聞岳
    ctx.fillStyle = '#e6cc94'; ctx.fillRect(0, 96, W, H - 96);
    for (const h of holes) {
      ctx.fillStyle = '#c9a96a'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 22, 46, 16, 0, 0, 7); ctx.fill();
      if (h.who) {
        const up = Math.min(1, h.t * 6) * Math.min(1, (h.life - h.t) * 6);
        emoji(ctx, h.who === 'crab' ? '🦀' : '😊', h.x, h.y + 22 - up * 28, 40);
      }
      ctx.fillStyle = '#e6cc94'; ctx.fillRect(h.x - 50, h.y + 24, 100, 30);
      ctx.fillStyle = '#d8bb80'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 24, 48, 9, 0, 0, Math.PI); ctx.fill();
    }
    for (const p of pops) label(ctx, p.s, p.x, p.y - (0.8 - p.t) * 30, 16, p.c);
    hudUp();
    if (score >= goal) { over = true; SE.play('clear'); return end({ win: true, rank: miss <= 2 ? 3 : miss <= 6 ? 2 : 1, note: `にがした お客さん ${miss}人` }); }
    if (left <= 0) { over = true; SE.play('over'); return end({ win: false }); }
  });
  st.cv.addEventListener('pointerdown', e => {
    if (over) return;
    const p = st.at(e);
    const h = holes.find(h => Math.abs(h.x - p.x) < 55 && p.y > h.y - 40 && p.y < h.y + 50);
    if (!h || !h.who) return;
    if (h.who === 'crab') { left -= 4; SE.play('ng'); pops.push({ x: h.x, y: h.y - 30, s: 'カニだ! −4びょう', t: 0.9, c: '#ffb0b0' }); }
    else { score++; SE.chain(1 + (score % 6)); pops.push({ x: h.x, y: h.y - 30, s: 'ぽかぽか〜', t: 0.7, c: '#fff' }); }
    h.who = null;
  });
  hudUp();
  return () => { stopLoop(); st.stop(); };
};

// ---------- ミニゲーム その2: ゆけむりアクション(自動で 走る 横スクロール。ボタンは ジャンプだけ)
// 1マス 20。画面は 24×13.5マス。ステージは むずかしさに あわせて 自動で つくる(とべない 穴や 段は 作らない)
const ACTION_THEMES = {
  oni: { sky: ['#ffb36b', '#ffe6a8'], ground: '#a8865a', top: '#d9c08a', enemy: '👹', deco: '♨️', name: '地獄谷' },
  night: { sky: ['#1c2350', '#3b3f7a'], ground: '#5a4a3a', top: '#8a7458', enemy: '👻', deco: '🏮', name: 'ガス灯の まち' },
  gold: { sky: ['#ffcf8a', '#fff0d0'], ground: '#9a5c2e', top: '#c98a4a', enemy: '🐒', deco: '🏯', name: '金泉の 山' },
  volcano: { sky: ['#ffb08a', '#ffe0c8'], ground: '#6a5a50', top: '#9a8a78', enemy: '🔥', deco: '🌋', name: 'かざんの ふもと' },
  snow: { sky: ['#bcd8ff', '#f0f6ff'], ground: '#c8d4e0', top: '#ffffff', enemy: '☃️', deco: '🌲', name: 'じゅひょうの やま' },
  steps: { sky: ['#ffd08a', '#fff0d0'], ground: '#9a8a7a', top: '#c8b8a0', enemy: '🐈', deco: '🏮', name: 'いしだんの まち' },
  gorge: { sky: ['#9fd0ff', '#e8f4ff'], ground: '#6a7a5a', top: '#8fae6a', enemy: '🐒', deco: '🚃', name: 'くろべきょうこく' },
  dogo: { sky: ['#8ec5ff', '#e6f3ff'], ground: '#7a6a5a', top: '#b0a080', enemy: '🐗', deco: '🏛️', name: '道後の 石だたみ' },
};
GAME_IMPL.action = (opt, end) => {
  const T = 20, VW = 480, VH = 270, ROWS = 14, lv = opt.lv, th = ACTION_THEMES[opt.theme] || ACTION_THEMES.oni;
  const R = rng(Date.now());
  // ---- ステージを つくる
  const L = 90 + lv * 25;
  const top = new Array(L).fill(10); // その列の 地面の いちばん上の 行(null は 穴)
  const plats = [], coins = [], enemies = [], vents = [];
  let x = 0, h = 10;
  const flat = n => { for (let i = 0; i < n && x < L; i++) top[x++] = h; };
  flat(10);
  const cps = [], marks = lv >= 3 ? [L / 3, L * 2 / 3] : [L / 2];
  while (x < L - 14) {
    const r = R();
    if (cps.length < marks.length && x > marks[cps.length]) { cps.push({ x: x * T + 10, y: h * T }); flat(4); continue; }
    if (r < 0.22) { // 穴
      const w = 2 + (lv >= 3 && R() < 0.1 + lv * 0.06 ? 1 : 0); // 穴は 2〜3マス(走って とべば かならず こえられる)
      for (let i = 0; i < w && x < L; i++) top[x++] = null;
      if (w >= 3) coins.push({ x: (x - w / 2) * T, y: (h - 4) * T });
      flat(3);
    } else if (r < 0.4) { // 段(上がる/下がる)
      const nh = clamp(h + (R() < 0.5 ? -1 : 1) * (1 + Math.floor(R() * 2)), 6, 11);
      h = nh; flat(4 + Math.floor(R() * 3));
    } else if (r < 0.58) { // 浮いた 足場と まんじゅう
      const px = x + 1, pw = 3 + Math.floor(R() * 3), py = h - 3 - Math.floor(R() * 1.5);
      flat(pw + 3);
      plats.push({ x: px, y: py, w: pw });
      for (let i = 0; i < pw; i++) coins.push({ x: (px + i) * T + 10, y: (py - 1) * T + 10 });
    } else if (r < 0.78) { // てき
      // てきや 湯けむりの あとは 長めの 平地(とびこえた 先が 穴に ならないように)
      flat(3);
      enemies.push({ x: x * T, y: h * T - 18, vx: -(30 + lv * 8), alive: true, w: 18, h: 18, fly: opt.theme === 'night' });
      flat(7);
    } else if (r < 0.9 && lv >= 2) { // 湯けむりの 吹き出し
      flat(3);
      vents.push({ x: x * T, y: h * T, ph: R() * 3 });
      flat(7);
    } else if (lv >= 3 && r < 0.97) { // 小さな 島を つたって わたる 大きな 穴(ジャンプ 2回)
      for (let i = 0; i < 2; i++) top[x++] = null;
      flat(4);
      for (let i = 0; i < 2; i++) top[x++] = null;
      coins.push({ x: (x - 4) * T, y: (h - 3) * T });
      flat(4);
    } else {
      flat(3); for (let i = 0; i < 3; i++) coins.push({ x: (x - 3 + i) * T + 10, y: (h - 2) * T + 10 });
    }
  }
  const goalX = (L - 6) * T;
  while (x < L) top[x++] = h;
  const solidAt = (cx, cy) => {
    if (cx < 0) return true;
    if (cx >= L) return false;
    if (top[cx] !== null && cy >= top[cx]) return true;
    return false;
  };
  // ---- 画面
  const { box, pad, hud } = gameFrame('ゆけむりアクション', th.name);
  const st = makeStage(box, VW, VH), ctx = st.ctx;
  pad.innerHTML = `<div class="apad"><button class="abtn jump" data-k="J" aria-label="ジャンプ">ジャンプ</button></div>`;
  const keys = { J: false };
  // 画面の どこを タップしても ジャンプ
  const jOn = e => { e.preventDefault(); if (!keys.J) jumpBuf = 0.12; keys.J = true; }, jOff = () => { keys.J = false; };
  st.cv.addEventListener('pointerdown', jOn); st.cv.addEventListener('pointerup', jOff); st.cv.addEventListener('pointercancel', jOff);
  pad.querySelectorAll('.abtn').forEach(b => {
    const k = b.dataset.k;
    const on = e => { e.preventDefault(); keys[k] = true; b.classList.add('is-on'); if (k === 'J') jumpBuf = 0.12; };
    const off = e => { e.preventDefault(); keys[k] = false; b.classList.remove('is-on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  const kd = e => { if (e.key === ' ' || e.key === 'ArrowUp') { if (!keys.J) jumpBuf = 0.12; keys.J = true; e.preventDefault(); } };
  const ku = e => { if (e.key === ' ' || e.key === 'ArrowUp') keys.J = false; };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  // ---- 主人公
  const P = { x: 60, y: 10 * T - 26, w: 14, h: 26, vx: 0, vy: 0, face: 1, ground: false, coyote: 0 };
  let jumpBuf = 0, hearts = 3, inv = 0, got = 0, camX = 0, t = 0, over = false, respawn = { x: 60, y: 10 * T - 40 }, msg = null;
  const hitLog = [];
  const hit = why => {
    if (inv > 0) return;
    hitLog.push(why + '@' + Math.round(P.x / T));
    hearts--; inv = 1.6; SE.play('ng');
    if (hearts <= 0) { over = true; SE.play('over'); setTimeout(() => end({ win: false }), 500); }
  };
  // 穴に 落ちたら、穴の すこし 手前から やりなおし(小さい子でも 先へ 進める)
  let safe = null;
  const fall = () => { hit('fall'); if (!over) { const s = safe || respawn; P.x = s.x; P.y = s.y; P.vx = P.vy = 0; } };
  const hudUp = () => { hud.textContent = `${'❤️'.repeat(Math.max(0, hearts))}${'🤍'.repeat(3 - Math.max(0, hearts))} 🍡${got}`; };
  const moveX = dx => {
    P.x += dx;
    const y0 = Math.floor(P.y / T), y1 = Math.floor((P.y + P.h - 1) / T);
    if (dx > 0) { const cx = Math.floor((P.x + P.w) / T); for (let y = y0; y <= y1; y++) if (solidAt(cx, y)) { P.x = cx * T - P.w - 0.01; P.vx = 0; break; } }
    if (dx < 0) { const cx = Math.floor(P.x / T); for (let y = y0; y <= y1; y++) if (solidAt(cx, y)) { P.x = (cx + 1) * T + 0.01; P.vx = 0; break; } }
  };
  const moveY = dy => {
    P.y += dy; P.ground = false;
    const x0 = Math.floor(P.x / T), x1 = Math.floor((P.x + P.w - 0.01) / T);
    if (dy > 0) { const cy = Math.floor((P.y + P.h) / T); for (let x = x0; x <= x1; x++) if (solidAt(x, cy)) { P.y = cy * T - P.h; P.vy = 0; P.ground = true; break; } }
    if (dy < 0) { const cy = Math.floor(P.y / T); for (let x = x0; x <= x1; x++) if (solidAt(x, cy)) { P.y = (cy + 1) * T; P.vy = 0; break; } }
    // 浮いた 足場(下からは すりぬけ、上からだけ のれる)
    if (dy > 0) for (const p of plats) {
      const feet = P.y + P.h, py = p.y * T;
      if (P.x + P.w > p.x * T && P.x < (p.x + p.w) * T && feet >= py && feet - dy <= py + 2) { P.y = py - P.h; P.vy = 0; P.ground = true; }
    }
  };
  if (/debug/.test(location.search)) window.__act = { hitLog, P, top, enemies, vents, plats, keys, T, L, jump: () => { jumpBuf = 0.12; }, get t() { return t; } };
  const stopLoop = loop(dt => {
    if (over) { draw(); return; }
    t += dt; inv -= dt; jumpBuf -= dt;
    const run = 118 + lv * 8; // 自動で 走る はやさ
    P.vx = Math.min(run, P.vx + 900 * dt);
    P.coyote = P.ground ? 0.16 : P.coyote - dt; // 足場から 出た 少しあとでも とべる
    if (jumpBuf > 0 && P.coyote > 0) { P.vy = -500; P.coyote = 0; jumpBuf = 0; SE.play('select'); }
    if (!keys.J && P.vy < -180) P.vy = -180; // ボタンを はなすと 小さい ジャンプ
    P.vy = Math.min(600, P.vy + 1300 * dt);
    moveX(P.vx * dt); moveY(P.vy * dt);
    if (P.ground) { const c = Math.floor(P.x / T); if (c >= 3 && [c - 3, c - 2, c - 1, c].every(k => top[k] !== null && top[k] === top[c])) safe = { x: (c - 2) * T, y: top[c] * T - P.h - 2 }; }
    if (P.y > ROWS * T + 40) fall();
    for (const cp of cps) if (P.x > cp.x && respawn.x < cp.x) { respawn = { x: cp.x, y: cp.y - 40 }; msg = { s: 'ちゅうかん ポイント！', t: 1.5 }; SE.play('star'); }
    // まんじゅう
    for (const c of coins) if (!c.got && Math.abs(c.x - (P.x + 7)) < 16 && Math.abs(c.y - (P.y + 13)) < 20) { c.got = true; got++; SE.chain(1 + (got % 6)); }
    // てき
    for (const e of enemies) {
      if (!e.alive) continue;
      if (Math.abs(e.x - P.x) > VW) continue;
      e.x += e.vx * dt;
      const cx = Math.floor((e.vx < 0 ? e.x : e.x + e.w) / T), fy = Math.floor((e.y + e.h + 2) / T);
      if (e.fly) e.y += Math.sin(t * 3 + e.x * 0.01) * 20 * dt;
      else if (!solidAt(cx, fy) || solidAt(cx, Math.floor(e.y / T))) e.vx = -e.vx;
      if (e.fly && solidAt(cx, Math.floor(e.y / T))) e.vx = -e.vx;
      if (P.x + P.w > e.x && P.x < e.x + e.w && P.y + P.h > e.y && P.y < e.y + e.h) {
        if (P.vy > 50 && P.y + P.h - e.y < 14) { e.alive = false; P.vy = -330; got += 2; SE.play('land'); }
        else hit('enemy');
      }
    }
    // 湯けむり
    for (const v of vents) {
      // 湯けむりは ふきだしたり 止まったり。ふきだしている ときは ジャンプで とびこえる
      v.on = ((t + v.ph) % 2.4) > 0.9;
      if (v.on && P.x + P.w > v.x + 2 && P.x < v.x + T - 2 && P.y + P.h > v.y - 44 && P.y < v.y) hit('vent');
    }
    if (P.x > goalX) {
      over = true; SE.play('clear');
      const rank = hearts === 3 && got >= 10 ? 3 : hearts >= 2 ? 2 : 1;
      setTimeout(() => end({ win: true, rank, note: `まんじゅう ${got}こ・ハート のこり ${hearts}` }), 700);
    }
    if (msg && (msg.t -= dt) < 0) msg = null;
    camX = clamp(P.x - VW * 0.4, 0, L * T - VW);
    draw(); hudUp();
  });
  function draw() {
    const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    if (opt.theme === 'night') { ctx.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { const sx = ((i * 97) - camX * 0.1) % VW; ctx.fillRect((sx + VW) % VW, (i * 53) % 120, 2, 2); } }
    // 遠くの 山
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    for (let i = -1; i < 6; i++) { const mx = i * 160 - (camX * 0.3) % 160; ctx.beginPath(); ctx.moveTo(mx, 200); ctx.lineTo(mx + 80, 110 + (i % 2) * 30); ctx.lineTo(mx + 160, 200); ctx.fill(); }
    ctx.save(); ctx.translate(-Math.round(camX), 0);
    const c0 = Math.floor(camX / T) - 1, c1 = c0 + VW / T + 3;
    for (let cx = Math.max(0, c0); cx < Math.min(L, c1); cx++) {
      if (top[cx] === null) continue;
      ctx.fillStyle = th.ground; ctx.fillRect(cx * T, top[cx] * T, T, (ROWS - top[cx]) * T);
      ctx.fillStyle = th.top; ctx.fillRect(cx * T, top[cx] * T, T, 6);
    }
    // 穴の 下は お湯
    ctx.fillStyle = opt.onsen.water; ctx.globalAlpha = 0.8;
    for (let cx = Math.max(0, c0); cx < Math.min(L, c1); cx++) if (top[cx] === null) ctx.fillRect(cx * T, VH - 14 + Math.sin(t * 3 + cx) * 2, T, 20);
    ctx.globalAlpha = 1;
    for (const p of plats) { ctx.fillStyle = '#8a5a2a'; roundRect(ctx, p.x * T, p.y * T, p.w * T, 10, 4); ctx.fill(); ctx.fillStyle = '#c08a4a'; ctx.fillRect(p.x * T + 2, p.y * T + 2, p.w * T - 4, 3); }
    for (const v of vents) {
      ctx.fillStyle = '#555'; ctx.fillRect(v.x + 4, v.y - 4, T - 8, 4);
      if (v.on) { for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(255,255,255,${0.8 - i * 0.15})`; ctx.beginPath(); ctx.arc(v.x + 10 + Math.sin(t * 9 + i) * 3, v.y - 8 - i * 11, 8 + i * 2, 0, 7); ctx.fill(); } }
      else if (((t + v.ph) % 2.4) > 0.5) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(v.x + 10, v.y - 8, 5, 0, 7); ctx.fill(); }
    }
    for (const c of coins) if (!c.got) { ctx.fillStyle = '#b5713a'; ctx.beginPath(); ctx.arc(c.x, c.y, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#e8b27a'; ctx.beginPath(); ctx.arc(c.x - 2, c.y - 2, 3, 0, 7); ctx.fill(); }
    for (const e of enemies) if (e.alive) emoji(ctx, th.enemy, e.x + 9, e.y + 9, 22);
    for (const cp of cps) { ctx.fillStyle = '#666'; ctx.fillRect(cp.x, cp.y - 40, 3, 40); ctx.fillStyle = respawn.x >= cp.x ? '#ff5a5a' : '#ccc'; ctx.beginPath(); ctx.moveTo(cp.x + 3, cp.y - 40); ctx.lineTo(cp.x + 22, cp.y - 33); ctx.lineTo(cp.x + 3, cp.y - 26); ctx.fill(); }
    // ゴールの のれん
    const gy = top[Math.floor(goalX / T)] * T;
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(goalX, gy - 70, 70, 70);
    ctx.fillStyle = '#2a5bd7'; ctx.fillRect(goalX - 6, gy - 76, 82, 30);
    label(ctx, 'ゆ', goalX + 35, gy - 61, 20, '#fff');
    emoji(ctx, th.deco, goalX - 30, gy - 16, 26);
    if (!(inv > 0 && Math.floor(t * 14) % 2)) drawHero(ctx, P.x + 7, P.y + 11, 1, P.face, t, Math.abs(P.vx) > 20 && P.ground);
    ctx.restore();
    // ゴールまでの バー
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(140, 8, 200, 6);
    ctx.fillStyle = '#ffd34d'; ctx.fillRect(140, 8, 200 * clamp(P.x / goalX, 0, 1), 6);
    if (msg) label(ctx, msg.s, VW / 2, 40, 18, '#fff');
  }
  hudUp();
  return () => { stopLoop(); st.stop(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
};

// ---------- ミニゲーム その3: 湯もみリズム・スキー・たまごゆで・外湯めぐり(迷路)
// 音を 鳴らす(リズム用)。効果音を「なし」に しているときは 鳴らさない
const BEAT = (() => {
  let c = null;
  const ac = () => { if (!c) { const C = window.AudioContext || window.webkitAudioContext; if (C) c = new C(); } if (c && c.state === 'suspended') c.resume(); return c; };
  return {
    now: () => (ac() ? c.currentTime : performance.now() / 1000),
    tick(at, f = 880, d = 0.06, v = 0.12, type = 'triangle') {
      if (SE.muted) return; const a = ac(); if (!a) return;
      const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g).connect(a.destination); o.start(at); o.stop(at + d + 0.02);
    },
  };
})();

// ===== 湯もみリズム(草津): 左の 板・右の 板。マークが 線に 来たら タップ
GAME_IMPL.rhythm = (opt, end) => {
  const lv = opt.lv, SPD = 260;
  const bpm = 96 + lv * 6, beat = 60 / bpm, bars = 12;
  // 譜面: 2小節ずつ 型を えらぶ。lv が 上がると 細かい 音符が ふえる
  const PAT = [[0, 1, 0, 1], [0, 0, 1, 1], [0, null, 1, null], [0, 1, 1, 0], [1, 0, 1, 0], [0, 1, 0, 0]];
  const notes = [];
  for (let b = 1; b < bars; b++) {
    const p = PAT[Math.floor(Math.random() * PAT.length)];
    p.forEach((lane, i) => { if (lane !== null) notes.push({ t: (b * 4 + i) * beat, lane }); });
    if (lv >= 2 && Math.random() < 0.35) notes.push({ t: (b * 4 + 1.5) * beat, lane: Math.random() < 0.5 ? 0 : 1 });
  }
  notes.sort((a, b) => a.t - b.t);
  const songLen = bars * 4 * beat + 1.2;
  const { box, hud } = gameFrame('湯もみリズム', '');
  const [W, H] = pickSize(box), LINE = H - 80;
  const st = makeStage(box, W, H), ctx = st.ctx;
  let t0 = null, perfect = 0, good = 0, miss = 0, over = false, pops = [], lastBeat = -1, stir = [0, 0], waiting = true;
  const judge = lane => {
    if (waiting) return;
    const now = BEAT.now() - t0;
    const n = notes.find(n => !n.done && n.lane === lane && Math.abs(n.t - now) < 0.2);
    stir[lane] = 0.25;
    if (!n) return;
    const d = Math.abs(n.t - now);
    n.done = true;
    if (d < 0.08) { perfect++; pops.push({ s: 'ぴったり!', lane, t: 0.5, c: '#ffe066' }); BEAT.tick(BEAT.now(), lane ? 660 : 520, 0.12, 0.2, 'sine'); }
    else if (d < 0.16) { good++; pops.push({ s: 'いいね', lane, t: 0.5, c: '#bfe' }); BEAT.tick(BEAT.now(), lane ? 600 : 480, 0.1, 0.15, 'sine'); }
    else { miss++; pops.push({ s: 'ずれた', lane, t: 0.5, c: '#fbb' }); }
  };
  const down = e => { if (waiting) { waiting = false; t0 = BEAT.now() + 1.2; return; } const p = st.at(e); judge(p.x < W / 2 ? 0 : 1); };
  st.cv.addEventListener('pointerdown', down);
  const kd = e => { if (e.key === 'f' || e.key === 'ArrowLeft') judge(0); if (e.key === 'j' || e.key === 'ArrowRight') judge(1); };
  window.addEventListener('keydown', kd);
  const stopLoop = loop(dt => {
    ctx.fillStyle = '#7a5a3a'; ctx.fillRect(0, 0, W, H);
    // 湯畑の お湯
    ctx.fillStyle = opt.onsen.water; ctx.fillRect(20, LINE - 10, W - 40, H - LINE);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(40 + i * 56, LINE + 30 + Math.sin(performance.now() / 300 + i) * 4, 10, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(W / 2 - 1, 0, 2, LINE);
    for (const lane of [0, 1]) {
      const cx = lane ? W * 0.75 : W * 0.25;
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, LINE, 30, 0, 7); ctx.stroke();
      // 湯もみの 板
      stir[lane] = Math.max(0, stir[lane] - dt);
      ctx.save(); ctx.translate(cx, LINE + 40); ctx.rotate((lane ? 1 : -1) * (0.4 - stir[lane] * 3));
      ctx.fillStyle = '#e3c08a'; ctx.fillRect(-6, -60, 12, 90); ctx.restore();
    }
    if (waiting) {
      label(ctx, 'タップで スタート', W / 2, H * 0.3, 24); label(ctx, 'あおい マークは ひだりがわ、', W / 2, H * 0.3 + 40, 15); label(ctx, 'オレンジの マークは みぎがわを タップ', W / 2, H * 0.3 + 64, 15);
      return;
    }
    const now = BEAT.now() - t0;
    const b = Math.floor(now / beat);
    if (b > lastBeat && b >= -1) { lastBeat = b; BEAT.tick(t0 + (b + 1) * beat, (b + 1) % 4 === 0 ? 1046 : 784, 0.05, 0.08); }
    for (const n of notes) {
      if (!n.done && now - n.t > 0.2) { n.done = true; miss++; pops.push({ s: 'ミス', lane: n.lane, t: 0.5, c: '#fbb' }); }
      if (n.done) continue;
      const y = LINE - (n.t - now) * SPD;
      if (y < -30) continue;
      const cx = n.lane ? W * 0.75 : W * 0.25;
      ctx.fillStyle = n.lane ? '#ff7a59' : '#4d9bff'; ctx.beginPath(); ctx.arc(cx, y, 24, 0, 7); ctx.fill();
      label(ctx, n.lane ? 'な' : 'ちょい', cx, y, n.lane ? 20 : 13);
    }
    pops = pops.filter(p => (p.t -= dt) > 0);
    for (const p of pops) label(ctx, p.s, p.lane ? W * 0.75 : W * 0.25, LINE - 60 - (0.5 - p.t) * 50, 18, p.c);
    hud.textContent = `ぴったり ${perfect}  いいね ${good}  ミス ${miss}`;
    if (!over && now > songLen) {
      over = true;
      const rate = (perfect + good * 0.6) / notes.length;
      if (rate >= 0.6) { SE.play('clear'); end({ win: true, rank: rate >= 0.9 ? 3 : rate >= 0.75 ? 2 : 1, note: `せいかく さ ${Math.round(rate * 100)}%` }); }
      else { SE.play('over'); end({ win: false }); }
    }
  });
  return () => { stopLoop(); st.stop(); window.removeEventListener('keydown', kd); };
};

// ===== スキーで 外湯へ(野沢): 木を よけて、旗の 間を とおる
GAME_IMPL.ski = (opt, end) => {
  const lv = opt.lv, PY = 110;
  const dist = 2600 + lv * 400;
  const { box, hud } = gameFrame('スキーで 外湯へ');
  const [W, H] = pickSize(box);
  const st = makeStage(box, W, H), ctx = st.ctx;
  const objs = [];
  let y = 400;
  while (y < dist) {
    if (Math.random() < 0.45) { const gx = 70 + Math.random() * (W - 140); objs.push({ k: 'gate', x: gx, y, w: Math.max(70, 110 - lv * 8) }); y += 150; }
    else { const n = 1 + Math.floor(Math.random() * (1 + lv * 0.5)); for (let i = 0; i < n; i++) objs.push({ k: 'tree', x: 20 + Math.random() * (W - 40), y: y + Math.random() * 60 }); y += 110; }
  }
  const gates = objs.filter(o => o.k === 'gate').length;
  let px = W / 2, tx = W / 2, sy = 0, speed = 170, hearts = 3, inv = 0, pass = 0, over = false, t = 0, pops = [], dir = 0;
  const stopLoop = loop(dt => {
    if (over) return;
    t += dt; inv -= dt;
    if (dir) tx = clamp(tx + dir * 260 * dt, 16, W - 16);
    const dx = tx - px; px += clamp(dx, -240 * dt, 240 * dt);
    speed = Math.min(260 + lv * 20, speed + dt * 12);
    sy += speed * dt;
    for (const o of objs) {
      const oy = o.y - sy;
      if (o.k === 'tree' && !o.hit && Math.abs(oy - PY) < 14 && Math.abs(o.x - px) < 18) { o.hit = true; if (inv <= 0) { hearts--; inv = 1.2; speed = 120; SE.play('ng'); pops.push({ s: 'ドン!', x: px, y: PY, t: 0.7 }); } }
      if (o.k === 'gate' && !o.done && oy < PY) { o.done = true; if (Math.abs(o.x - px) < o.w / 2) { pass++; SE.chain(1 + (pass % 6)); pops.push({ s: 'ナイス!', x: px, y: PY, t: 0.6 }); } else pops.push({ s: 'はずれ', x: px, y: PY, t: 0.6 }); }
    }
    pops = pops.filter(p => (p.t -= dt) > 0);
    // 絵
    ctx.fillStyle = '#f4f8ff'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#dde8f5'; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { const ly = (i * 70 - sy) % H; ctx.beginPath(); ctx.moveTo(0, (ly + H) % H); ctx.lineTo(W, (ly + H) % H + 30); ctx.stroke(); }
    for (const o of objs) {
      const oy = o.y - sy; if (oy < -40 || oy > H + 40) continue;
      if (o.k === 'tree') emoji(ctx, '🌲', o.x, oy - 10, 34);
      else { const c = o.done ? '#aaa' : '#ff4d4d'; for (const s of [-1, 1]) { ctx.fillStyle = '#555'; ctx.fillRect(o.x + s * o.w / 2 - 1, oy - 26, 3, 26); ctx.fillStyle = c; ctx.fillRect(o.x + s * o.w / 2 + 2, oy - 26, 14, 10); } }
    }
    const goalY = dist + 80 - sy;
    if (goalY < H + 60) { ctx.fillStyle = '#7a5a3a'; ctx.fillRect(W / 2 - 60, goalY, 120, 70); ctx.fillStyle = '#2a5bd7'; ctx.fillRect(W / 2 - 66, goalY - 6, 132, 24); label(ctx, 'ゆ', W / 2, goalY + 6, 18); }
    if (!(inv > 0 && Math.floor(t * 14) % 2)) { ctx.save(); ctx.translate(px, PY); ctx.rotate(clamp(dx / 200, -0.5, 0.5)); drawHero(ctx, 0, -8, 1, 1, t); ctx.fillStyle = '#e33'; ctx.fillRect(-9, 6, 4, 14); ctx.fillRect(5, 6, 4, 14); ctx.restore(); }
    for (const p of pops) label(ctx, p.s, p.x, p.y - 30 - (0.7 - p.t) * 30, 16, '#ff8');
    hud.textContent = `${'❤️'.repeat(hearts)}${'🤍'.repeat(3 - hearts)} 旗 ${pass}/${gates}`;
    if (hearts <= 0) { over = true; SE.play('over'); return end({ win: false }); }
    if (sy > dist + 80 - PY) {
      over = true;
      const rate = pass / gates;
      if (rate >= 0.5) { SE.play('clear'); end({ win: true, rank: rate >= 0.85 && hearts === 3 ? 3 : rate >= 0.7 ? 2 : 1, note: `旗 ${pass}/${gates}` }); }
      else { SE.play('over'); end({ win: false, note: '旗を はんぶん いじょう とおろう' }); }
    }
  });
  const move = e => { tx = clamp(st.at(e).x, 16, W - 16); };
  st.cv.addEventListener('pointerdown', e => { st.cv.setPointerCapture(e.pointerId); move(e); });
  st.cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') move(e); });
  const kd = e => { if (e.key === 'ArrowLeft') dir = -1; if (e.key === 'ArrowRight') dir = 1; };
  const ku = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { dir = 0; } };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  return () => { stopLoop(); st.stop(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
};

// ===== たまごゆで(箱根の 黒たまご・別府の 地獄蒸し)
GAME_IMPL.egg = (opt, end) => {
  const lv = opt.lv, black = opt.onsen.id === 'hakone', eggName = { hakone: 'おおわくだにの くろたまご', beppu: 'じごくむしの たまご', unzen: 'うんぜんじごくの たまご' }[opt.onsen.id] || 'おんせんたまご';
  const goal = 6 + lv, time0 = 60, slots = lv >= 4 ? 6 : 4;
  const { box, hud } = gameFrame('たまごゆで');
  const [W, H] = pickSize(box), land = W > H;
  const st = makeStage(box, W, H), ctx = st.ctx;
  const cols = land ? slots / 2 : (slots === 6 ? 3 : 2);
  const S2 = Array.from({ length: slots }, (_, i) => ({ x: (W / (cols + 1)) * (i % cols + 1), y: (land ? 180 : 200) + Math.floor(i / cols) * (land ? 86 : 110), egg: null }));
  let done = 0, burnt = 0, left = time0, over = false, t = 0, pops = [];
  const COOK = 0.2; // 1びょうで すすむ 量(ちょうどいいのは 0.8〜1.0)
  const stopLoop = loop(dt => {
    if (over) return;
    t += dt; left -= dt;
    for (const s of S2) if (s.egg) {
      s.egg.p += COOK * s.egg.k * dt;
      if (s.egg.p > 1.25) { s.egg = null; burnt++; SE.play('ng'); pops.push({ s: 'ゆですぎ…', x: s.x, y: s.y, t: 0.8, c: '#fbb' }); }
    }
    pops = pops.filter(p => (p.t -= dt) > 0);
    // 絵: ゆげの 出る 大きな かま
    ctx.fillStyle = black ? '#cfc6b0' : '#ffd9c0'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#6a6a6a'; roundRect(ctx, 20, 130, W - 40, H - 140, 26); ctx.fill();
    ctx.fillStyle = opt.onsen.water; roundRect(ctx, 32, 142, W - 64, H - 164, 20); ctx.fill();
    for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(40 + i * 42, 120 - ((t * 30 + i * 20) % 80), 14, 0, 7); ctx.fill(); }
    for (const s of S2) {
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(s.x, s.y, 36, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      if (!s.egg) { label(ctx, 'タップで いれる', s.x, s.y, 11, 'rgba(255,255,255,.8)'); continue; }
      const p = s.egg.p;
      // 色: しろ → (黒たまごは)くろ / (地獄蒸しは)うすい 茶色
      const k = clamp(p, 0, 1);
      const col = black ? `rgb(${245 - k * 215},${240 - k * 212},${230 - k * 205})` : `rgb(${250 - k * 40},${240 - k * 70},${225 - k * 110})`;
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(s.x, s.y, 20 * s.egg.size, 26 * s.egg.size, 0, 0, 7); ctx.fill();
      // まわりの メーター(緑が ちょうどいい)
      const a0 = -Math.PI / 2;
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(s.x, s.y, 36, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(80,220,120,.9)'; ctx.beginPath(); ctx.arc(s.x, s.y, 36, a0 + 0.8 / 1.25 * 6.283, a0 + 1.0 / 1.25 * 6.283); ctx.stroke();
      ctx.strokeStyle = p > 1 ? '#ff5050' : '#ffd34d'; ctx.beginPath(); ctx.arc(s.x, s.y, 36, a0, a0 + p / 1.25 * 6.283); ctx.stroke();
      if (p >= 0.8 && p <= 1.0) label(ctx, 'いまだ!', s.x, s.y - 48, 14, '#8f8');
    }
    for (const p of pops) label(ctx, p.s, p.x, p.y - 40 - (0.8 - p.t) * 30, 16, p.c);
    label(ctx, eggName, W / 2, 40, 20);
    label(ctx, 'みどりの ところで ひきあげよう', W / 2, 74, 14, '#ffe');
    hud.textContent = `⏱ ${Math.ceil(left)}  できた ${done}/${goal}  しっぱい ${burnt}/3`;
    if (done >= goal) { over = true; SE.play('clear'); return end({ win: true, rank: burnt === 0 ? 3 : burnt === 1 ? 2 : 1, note: `しっぱい ${burnt}こ` }); }
    if (burnt >= 3 || left <= 0) { over = true; SE.play('over'); return end({ win: false }); }
  });
  st.cv.addEventListener('pointerdown', e => {
    if (over) return;
    const p = st.at(e);
    const s = S2.find(s => Math.hypot(s.x - p.x, s.y - p.y) < 44); if (!s) return;
    if (!s.egg) {
      const big = lv >= 3 && Math.random() < 0.4;
      s.egg = { p: 0, k: (big ? 0.75 : 1) * (0.85 + Math.random() * 0.3 + lv * 0.06), size: big ? 1.15 : 1 };
      SE.play('select');
    } else if (s.egg.p >= 0.8 && s.egg.p <= 1.0) { done++; s.egg = null; SE.play('ok'); pops.push({ s: 'ちょうどいい!', x: s.x, y: s.y, t: 0.8, c: '#8f8' }); }
    else if (s.egg.p < 0.8) { burnt++; s.egg = null; SE.play('ng'); pops.push({ s: 'まだ なま…', x: s.x, y: s.y, t: 0.8, c: '#fbb' }); }
  });
  return () => { stopLoop(); st.stop(); };
};

// ===== 外湯めぐり(迷路): ハンコを ぜんぶ あつめて、宿に もどる
GAME_IMPL.maze = (opt, end) => {
  const goalN = opt.goal || 7;
  const lv = opt.lv, N = lv >= 4 || goalN > 7 ? 11 : 9, C = 32, W = N * C, H = N * C;
  // あなほり法で 迷路を つくり、かべを すこし こわして 回り道を つくる
  const wall = Array.from({ length: N }, () => new Array(N).fill(true));
  const st0 = [[1, 1]]; wall[1][1] = false;
  while (st0.length) {
    const [x, y] = st0[st0.length - 1];
    const nb = shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]]).map(([dx, dy]) => [x + dx, y + dy, dx, dy]).filter(([nx, ny]) => nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && wall[ny][nx]);
    if (!nb.length) { st0.pop(); continue; }
    const [nx, ny, dx, dy] = nb[0]; wall[y + dy / 2][x + dx / 2] = false; wall[ny][nx] = false; st0.push([nx, ny]);
  }
  for (let i = 0; i < N; i++) { const x = 1 + Math.floor(Math.random() * (N - 2)), y = 1 + Math.floor(Math.random() * (N - 2)); if ((x + y) % 2 === 1) wall[y][x] = false; }
  const open = []; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (!wall[y][x] && (x > 2 || y > 2)) open.push([x, y]);
  // ハンコの 場所: 行きどまりを 先に えらぶ
  const deg = ([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !wall[y + dy][x + dx]).length;
  const spots = shuffle(open.filter(p => deg(p) === 1)).concat(shuffle(open.filter(p => deg(p) > 1))).slice(0, goalN);
  const NAMES = opt.onsen.game.names || (opt.onsen.id === 'kinosaki' ? ['さとのゆ', 'じぞうゆ', 'やなぎゆ', 'いちのゆ', 'ごしょのゆ', 'まんだらゆ', 'こうのゆ'] : ['ろてんぶろ A', 'ろてんぶろ B', 'ろてんぶろ C']);
  const stamps = spots.map((p, i) => ({ x: p[0], y: p[1], name: NAMES[i % NAMES.length], got: false }));
  const time0 = 60 + goalN * 6 - lv * 4;
  const { box, pad, hud } = gameFrame('外湯めぐり');
  const st = makeStage(box, W, H), ctx = st.ctx;
  pad.innerHTML = `<div class="dpad"><button class="abtn" data-d="0,-1" aria-label="うえ">▲</button><button class="abtn" data-d="-1,0" aria-label="ひだり">◀</button><button class="abtn" data-d="1,0" aria-label="みぎ">▶</button><button class="abtn" data-d="0,1" aria-label="した">▼</button></div>`;
  let px = 1, py = 1, dx = 1, left = time0, over = false, t = 0, msg = null, hold = null, holdT = 0, anim = { x: 1, y: 1 };
  const step = (ax, ay) => {
    if (over) return;
    if (ax) dx = ax;
    const nx = px + ax, ny = py + ay;
    if (wall[ny] && wall[ny][nx] === false) {
      px = nx; py = ny; SE.play('select');
      const s = stamps.find(s => !s.got && s.x === px && s.y === py);
      if (s) { s.got = true; SE.play('ok'); msg = { s: `${s.name} の ハンコ！`, t: 1.4 }; }
      if (px === 1 && py === 1 && stamps.every(s => s.got)) { over = true; SE.play('clear'); setTimeout(() => end({ win: true, rank: left > time0 * 0.45 ? 3 : left > time0 * 0.2 ? 2 : 1, note: `のこり ${Math.ceil(left)}びょう` }), 400); }
    }
  };
  pad.querySelectorAll('.abtn').forEach(b => {
    const [ax, ay] = b.dataset.d.split(',').map(Number);
    b.addEventListener('pointerdown', e => { e.preventDefault(); step(ax, ay); hold = [ax, ay]; holdT = 0.28; });
    const off = () => { hold = null; };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  // 画面を スワイプしても うごける
  let sw = null;
  st.cv.addEventListener('pointerdown', e => { sw = st.at(e); });
  st.cv.addEventListener('pointerup', e => { if (!sw) return; const p = st.at(e), ddx = p.x - sw.x, ddy = p.y - sw.y; sw = null; if (Math.max(Math.abs(ddx), Math.abs(ddy)) < 12) return; if (Math.abs(ddx) > Math.abs(ddy)) step(Math.sign(ddx), 0); else step(0, Math.sign(ddy)); });
  const kd = e => { const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (m) { e.preventDefault(); step(...m); } };
  window.addEventListener('keydown', kd);
  const stopLoop = loop(dt => {
    if (!over) { t += dt; left -= dt; }
    if (hold && (holdT -= dt) <= 0) { holdT = 0.12; step(...hold); }
    anim.x += (px - anim.x) * Math.min(1, dt * 18); anim.y += (py - anim.y) * Math.min(1, dt * 18);
    ctx.fillStyle = '#e9dcc0'; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (wall[y][x]) {
      ctx.fillStyle = '#6b8f5a'; ctx.fillRect(x * C, y * C, C, C);
      if ((x * 7 + y * 3) % 5 === 0) emoji(ctx, '🌳', x * C + C / 2, y * C + C / 2, 22);
      else if ((x + y * 5) % 7 === 0) emoji(ctx, '🏠', x * C + C / 2, y * C + C / 2, 20);
    }
    emoji(ctx, '🏨', C * 1.5, C * 1.5, 22);
    for (const s of stamps) { emoji(ctx, s.got ? '✅' : '♨️', s.x * C + C / 2, s.y * C + C / 2, s.got ? 18 : 24); }
    drawHero(ctx, anim.x * C + C / 2, anim.y * C + C / 2 + 4, 0.85, dx, t, false);
    // のぼせメーター
    const r = clamp(left / time0, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(8, 4, W - 16, 8);
    ctx.fillStyle = r > 0.3 ? '#4cd38a' : '#ff6b6b'; ctx.fillRect(8, 4, (W - 16) * r, 8);
    if (msg && (msg.t -= dt) > 0) label(ctx, msg.s, W / 2, H / 2, 18, '#fff');
    if (stamps.every(s => s.got) && !over) label(ctx, '🏨 やどに もどろう！', W / 2, H - 16, 15, '#ffe066');
    const n = stamps.filter(s => s.got).length;
    hud.textContent = `ハンコ ${n}/${goalN}  ⏱ ${Math.max(0, Math.ceil(left))}`;
    if (!over && left <= 0) { over = true; SE.play('over'); end({ win: false, note: 'のぼせちゃった…' }); }
  });
  return () => { stopLoop(); st.stop(); window.removeEventListener('keydown', kd); };
};

// ---------- 画面: タイトル・地図・温泉地・クイズ・ゲーム・入浴・アルバム・実績
const TITLE = 'ひなはる温泉巡り';

// 温泉の 絵(アルバムと 温泉地の 画面で つかう)
function sceneSvg(o, withKids = false) {
  const night = o.id === 'ginzan';
  const mt = night ? '#2d3a5a' : '#7fa36b';
  return `<svg class="scene" viewBox="0 0 320 180" role="img" aria-label="${esc(o.name)}の 絵">
    <defs><linearGradient id="sk-${o.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.sky}"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#sk-${o.id})"/>
    ${night ? '<circle cx="270" cy="30" r="12" fill="#fff6c0"/>' : '<circle cx="270" cy="34" r="16" fill="#fff3a0" opacity=".9"/>'}
    <path d="M0 110 L60 50 L120 105 L180 40 L250 100 L320 60 L320 180 L0 180Z" fill="${mt}"/>
    ${[[30, 92], [52, 100], [150, 76], [168, 84], [300, 84]].map(([x, y]) => `<path d="M${x} ${y - 22} L${x - 9} ${y} L${x + 9} ${y}Z" fill="${night ? '#1f2a44' : '#4f7a45'}"/><rect x="${x - 1.5}" y="${y}" width="3" height="5" fill="#6b4a2b"/>`).join('')}
    <path d="M0 130 L320 120 L320 180 L0 180Z" fill="#b9a789"/>
    <g transform="translate(222 80)"><rect x="0" y="14" width="62" height="34" fill="#a8743f"/><path d="M-6 16 L31 0 L68 16Z" fill="#5b3a22"/><rect x="6" y="24" width="12" height="10" fill="${night ? '#ffd76a' : '#f3e6c4'}"/><rect x="44" y="24" width="12" height="10" fill="${night ? '#ffd76a' : '#f3e6c4'}"/><rect x="23" y="22" width="16" height="14" fill="#2a5bd7"/><text x="31" y="32" font-size="9" fill="#fff" text-anchor="middle" font-weight="800">ゆ</text></g>
    <ellipse cx="160" cy="146" rx="128" ry="26" fill="#8a8173"/>
    <ellipse cx="160" cy="144" rx="116" ry="20" fill="${o.water}"/>
    ${[[36, 146, 14], [52, 160, 11], [284, 148, 13], [268, 162, 10], [118, 168, 9], [214, 168, 10]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="#8f8a80" stroke="#6f6a60" stroke-width="1.5"/>`).join('')}
    ${[60, 100, 140, 180, 220, 260].map((x, i) => `<circle cx="${x}" cy="${134 - (i % 2) * 6}" r="${7 + (i % 3) * 2}" fill="#fff" opacity=".55"><animate attributeName="cy" values="${134};${100};${134}" dur="${3 + i * 0.4}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".6;0;.6" dur="${3 + i * 0.4}s" repeatCount="indefinite"/></circle>`).join('')}
    ${withKids ? `<g><circle cx="140" cy="138" r="10" fill="#ffd9b0"/><ellipse cx="140" cy="128" rx="10" ry="4" fill="#fff"/><circle cx="176" cy="140" r="8.5" fill="#ffd9b0"/><ellipse cx="176" cy="131" rx="8.5" ry="3.5" fill="#fff"/></g>` : ''}
    <text x="34" y="44" font-size="30">${o.mark}</text>
  </svg>`;
}
// 本物の 温泉地の 写真(Wikimedia Commons)。なければ 絵
function photoHtml(o, kids = false) {
  return PHOTO[o.id] ? `<img class="realph" src="img/photo/${o.id}.jpg" alt="${esc(o.name)}の 写真" loading="lazy">` : sceneSvg(o, kids);
}
const creditOf = o => PHOTO[o.id] ? `写真: ${esc(PHOTO[o.id].artist)} / ${esc(PHOTO[o.id].license)}(Wikimedia Commons)` : '';
function creditScreen() {
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>しゃしんに ついて</b></div>
    <p class="kn">アルバムの 写真は Wikimedia Commons の 写真を、それぞれの ライセンスに したがって 使っています(小さく してあります)。</p>
    <div class="credits">${ONSEN.filter(o => PHOTO[o.id]).map(o => `<p><b>${esc(o.name)}</b><br><small data-nofuri>${esc(PHOTO[o.id].artist)} / ${esc(PHOTO[o.id].license)}<br><a href="${esc(PHOTO[o.id].page)}" target="_blank" rel="noopener">${esc(PHOTO[o.id].file)}</a></small></p>`).join('')}</div>
    <p class="kn">地図: Natural Earth(パブリックドメイン)</p>`, 'is-page');
  $('#back').onclick = () => titleScreen();
}
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// ===== タイトル
function titleScreen() {
  const n = ONSEN.filter(o => cleared(o.id)).length;
  show(`<div class="title">
    <div class="tools" data-furi-slot></div>
    <div class="logo">♨️</div>
    <h1>${TITLE}</h1>
    <p class="lead">札幌から 出発して、<wbr>日本の 有名な 温泉を めぐろう。<br>ゲームを クリアすると 温泉に 入れて、<wbr>旅の アルバムが ふえるよ。</p>
    <div class="prog">入った 温泉 <b>${n}</b> / ${ONSEN.length}</div>
    <button class="btn main big" id="go">🗾 ${n ? 'つづきから 旅する' : '旅に 出る'}</button>
    <div class="row2"><button class="btn" id="alb">📖 アルバム</button><button class="btn" id="ach">🏅 じっせき</button></div>
    <p class="tlinks"><a href="#" id="keep" class="${S.id ? '' : 'is-warn'}">${S.id ? '☁️ ID「<span data-nofuri>' + esc(S.id) + '</span>」で ほぞん中' : '💾 きろくを ネットにも ほぞんする'}</a><a href="#" id="upd">🔄 こうしん</a><a href="#" id="cred">📷 しゃしん</a></p>
  </div>`, 'is-title');
  $('#go').onclick = () => { SE.play('start'); mapScreen(); };
  $('#alb').onclick = () => { SE.play('select'); albumScreen(); };
  $('#ach').onclick = () => { SE.play('select'); achScreen(); };
  $('#keep').onclick = e => { e.preventDefault(); SE.play('select'); keepScreen(); };
  $('#upd').onclick = e => { e.preventDefault(); appUpdate(); };
  $('#cred').onclick = e => { e.preventDefault(); SE.play('select'); creditScreen(); };
}

// ===== 地図
let mapZoom = 1.5;
const LABEL_LEFT = new Set(['nozawa', 'kinosaki', 'kurokawa', 'tamatsukuri', 'jozankei', 'beppu']);
function mapScreen(focusId) {
  const nextI = ONSEN.findIndex(o => !cleared(o.id));
  const focus = focusId || S.at || (nextI >= 0 ? ONSEN[nextI].id : ONSEN[0].id);
  const pts = [MAP.start, ...ONSEN.map(o => MAP.pos[o.id])];
  show(`<div class="maphead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>日本地図</b><span class="mtools"><button class="btn sm" id="zoom">${mapZoom > 1 ? '🔍 ぜんたい' : '🔍 大きく'}</button></span></div>
    <div class="mapview" id="mv"><div class="mapin ${mapZoom < 1 ? 'is-small' : ''}" id="mi" style="width:${MAP.w * mapZoom}px;height:${MAP.h * mapZoom}px">
      <svg viewBox="0 0 ${MAP.w} ${MAP.h}" width="100%" height="100%" aria-hidden="true">
        <rect width="${MAP.w}" height="${MAP.h}" fill="#9fd3f0"/>
        <path d="${MAP.land}" fill="#f4ecd2" stroke="#9a8a62" stroke-width="${1.2 / mapZoom}"/>
        <path d="${MAP.borders}" fill="none" stroke="#c9b98f" stroke-width="${0.8 / mapZoom}" stroke-dasharray="${3 / mapZoom} ${2 / mapZoom}"/>
        ${pts.slice(1).map((p, i) => { const a = pts[i]; const done = i === 0 || cleared(ONSEN[i - 1].id); return `<line x1="${a[0]}" y1="${a[1]}" x2="${p[0]}" y2="${p[1]}" stroke="${done && unlocked(i) ? '#e0574f' : '#9aa'}" stroke-width="${3 / mapZoom}" stroke-dasharray="${done ? 'none' : `${5 / mapZoom} ${4 / mapZoom}`}" opacity=".85"/>`; }).join('')}
      </svg>
      <div class="pin start" style="left:${MAP.start[0] * mapZoom}px;top:${MAP.start[1] * mapZoom}px"><span class="dot">🏁</span><span class="pl">札幌 スタート</span></div>
      ${ONSEN.map((o, i) => { const p = MAP.pos[o.id], st = cleared(o.id) ? 'is-done' : unlocked(i) ? 'is-open' : 'is-lock';
        return `<button class="pin ${st}" data-id="${o.id}" style="left:${p[0] * mapZoom}px;top:${p[1] * mapZoom}px" aria-label="${esc(o.name)}"><span class="dot">${cleared(o.id) ? '♨️' : unlocked(i) ? '♨' : '🔒'}</span>${st === 'is-open' ? `<span class="pl ${LABEL_LEFT.has(o.id) ? 'left' : ''}">${esc(o.name.replace(/温泉郷?$/, ''))}</span>` : ''}</button>`; }).join('')}
      <canvas class="mhero" id="mh" width="60" height="70"></canvas>
    </div></div>
    <div class="mapfoot">${nextI >= 0 ? `つぎの 温泉: <b>${esc(ONSEN[nextI].name)}</b>(${esc(ONSEN[nextI].pref)})` : 'ぜんぶの 温泉を めぐった！ すごい！'}</div>`, 'is-map');
  // 主人公を いまの 場所に
  const here = S.at ? MAP.pos[S.at] : MAP.start;
  const mh = $('#mh'), hc = mh.getContext('2d');
  mh.style.left = here[0] * mapZoom - 44 + 'px'; mh.style.top = here[1] * mapZoom - 78 + 'px';
  let ht = 0;
  const stopHero = loop(dt => { ht += dt; hc.clearRect(0, 0, 60, 70); hc.save(); hc.translate(0, Math.sin(ht * 4) * 2); drawHero(hc, 30, 40, 1.5, 1, ht); hc.restore(); });
  cleanup = stopHero;
  const mv = $('#mv'), fp = MAP.pos[focus] || MAP.start;
  requestAnimationFrame(() => { mv.scrollLeft = fp[0] * mapZoom - mv.clientWidth / 2; mv.scrollTop = fp[1] * mapZoom - mv.clientHeight / 2; });
  $('#back').onclick = () => titleScreen();
  $('#zoom').onclick = () => {
    const fit = Math.min(mv.clientWidth / MAP.w, mv.clientHeight / MAP.h);
    mapZoom = mapZoom > 1 ? fit : 1.5; SE.play('select'); mapScreen(focus);
  };
  $('#mi').addEventListener('click', e => {
    const b = e.target.closest('.pin[data-id]'); if (!b) return;
    const i = onsenIndex(b.dataset.id);
    if (!unlocked(i)) { SE.play('ng'); toast(`まだ 行けないよ。先に ${ONSEN[i - 1].name} に 入ろう`); return; }
    SE.play('select'); onsenScreen(b.dataset.id);
  });
}

// ===== 温泉地
function onsenScreen(id) {
  const o = ONSEN.find(x => x.id === id), d = S.done[id] || {}, g = GAMES[o.game.type];
  const ready = d.quiz && d.game;
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← 地図</button><b>${esc(o.name)}</b><span class="pref">${esc(o.pref)}</span></div>
    <div class="onsen">
      ${sceneSvg(o)}
      <p class="intro">${esc(o.intro)}</p>
      <div class="stages">
        <button class="stage ${d.quiz ? 'is-done' : ''}" id="sq"><span class="si">❓</span><span class="sn">① ご当地クイズ<small>${d.quiz ? 'クリア！' : '3もん中 2もん 正かいで クリア'}</small></span><span class="sm">${d.quiz ? '✅' : '▶'}</span></button>
        <button class="stage ${d.game ? 'is-done' : ''}" id="sg"><span class="si">${g.icon}</span><span class="sn">② ${esc(g.name)}<small>${d.game ? `いちばん ${stars(S.best[id] || d.game)}` : 'クリアを めざそう'}</small></span><span class="sm">${d.game ? '✅' : '▶'}</span></button>
      </div>
      <button class="btn main big" id="bath" ${ready ? '' : 'disabled'}>♨️ 温泉に 入る${ready ? '' : '(①と②を クリア)'}</button>
      ${d.date ? `<button class="btn" id="page">📖 アルバムの ページを 見る</button>` : ''}
    </div>`, 'is-page');
  $('#back').onclick = () => mapScreen(id);
  $('#sq').onclick = () => { SE.play('select'); quizScreen(o); };
  $('#sg').onclick = () => { SE.play('select'); gameIntro(o); };
  if (ready) $('#bath').onclick = () => bathScreen(o);
  if (d.date) $('#page').onclick = () => pageScreen(o, () => onsenScreen(id));
}
function mark(id, k, v) {
  S.done[id] = S.done[id] || {};
  S.done[id][k] = v; save();
}

// ===== クイズ
function quizScreen(o) {
  const qs = o.quiz.map(q => ({ q: q[0], ans: q[1], opts: shuffle(q.slice(1, 5)), memo: q[5] }));
  let i = 0, right = 0;
  const next = () => {
    if (i >= qs.length) {
      const win = right >= 2;
      if (win) { mark(o.id, 'quiz', true); bump('quizClear'); if (right === 3) bump('quizPerfect'); checkAch(); SE.play(right === 3 ? 'perfect' : 'clear'); } else SE.play('over');
      show(`<div class="phead"><b>ご当地クイズ</b></div><div class="result">
        <div class="big">${win ? '🎉 クリア！' : '😢 ざんねん'}</div><p>${qs.length}もん中 <b>${right}</b>もん 正かい</p>
        ${win ? '' : '<p>2もん 正かいで クリア。もういちど ちょうせん しよう！</p>'}
        <div class="row2">${win ? '' : '<button class="btn" id="re" data-noconfirm>もういちど</button>'}<button class="btn main" id="ok" data-noconfirm>${esc(o.name)}へ もどる</button></div></div>`, 'is-page');
      if (!win) $('#re').onclick = () => quizScreen(o);
      $('#ok').onclick = () => onsenScreen(o.id);
      return;
    }
    const q = qs[i];
    show(`<div class="phead"><button id="quit" class="btn sm">✕ やめる</button><b>ご当地クイズ ${i + 1}/${qs.length}</b><span class="pref">${esc(o.name)}</span></div>
      <div class="quiz"><p class="qq">${esc(q.q)}</p>
      <div class="opts">${q.opts.map((t, k) => `<button class="btn opt" data-k="${k}">${esc(t)}</button>`).join('')}</div>
      <div class="qmemo" id="memo" hidden></div></div>`, 'is-page');
    $('#quit').onclick = () => onsenScreen(o.id);
    SE.play('start');
    document.querySelector('.opts').addEventListener('click', e => {
      const b = e.target.closest('.opt'); if (!b || b.disabled) return;
      const ok = q.opts[b.dataset.k] === q.ans;
      if (ok) right++;
      SE.play(ok ? 'ok' : 'ng');
      document.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (q.opts[x.dataset.k] === q.ans) x.classList.add('is-ans'); });
      if (!ok) b.classList.add('is-ng');
      const m = $('#memo'); m.hidden = false;
      m.innerHTML = `<b>${ok ? '⭕ 正かい！' : '❌ ざんねん'}</b><p>${esc(q.memo)}</p><button class="btn main" id="nx">${i + 1 < qs.length ? 'つぎの もんだい' : 'けっかを 見る'}</button>`;
      $('#nx').onclick = () => { i++; next(); };
      m.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  };
  next();
}

// ===== ゲーム
function gameIntro(o) {
  const g = GAMES[o.game.type];
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← もどる</button><b>${g.icon} ${esc(g.name)}</b><span class="pref">${esc(o.name)}</span></div>
    <div class="howto"><div class="hicon">${g.icon}</div><p>${esc(g.how)}</p><p class="lvl">むずかしさ ${'🔥'.repeat(o.game.lv)}</p>
    <button class="btn main big" id="start">スタート！</button></div>`, 'is-page');
  $('#back').onclick = () => onsenScreen(o.id);
  $('#start').onclick = () => { SE.play('start'); playGame(o); };
}
function playGame(o) {
  const opt = Object.assign({ onsen: o }, o.game);
  let finished = false;
  const stop = GAME_IMPL[o.game.type](opt, r => {
    if (finished) return; finished = true;
    setTimeout(() => gameResult(o, r), r.win ? 500 : 300);
  });
  cleanup = stop;
  $('#quit').onclick = () => onsenScreen(o.id);
}
function gameResult(o, r) {
  bump('plays');
  if (r.win) {
    const prev = S.best[o.id] || 0;
    S.best[o.id] = Math.max(prev, r.rank);
    S.stats['type:' + o.game.type] = Math.max(S.stats['type:' + o.game.type] || 0, r.rank);
    mark(o.id, 'game', Math.max((S.done[o.id] || {}).game || 0, r.rank));
    bump('gameClear'); checkAch();
  }
  const box = document.createElement('div');
  box.className = 'modal';
  box.innerHTML = `<div class="mbox">
    <div class="big">${r.win ? '🎉 クリア！' : '😢 ざんねん'}</div>
    ${r.win ? `<div class="stars">${stars(r.rank)}</div>` : ''}
    ${r.note ? `<p>${esc(r.note)}</p>` : ''}
    <div class="row2"><button class="btn" id="re" data-noconfirm>もういちど</button><button class="btn main" id="ok" data-noconfirm>${r.win ? 'つぎへ' : 'もどる'}</button></div></div>`;
  document.body.appendChild(box);
  if (r.win) SE.play('star');
  box.querySelector('#re').onclick = () => { box.remove(); playGame(o); };
  box.querySelector('#ok').onclick = () => { box.remove(); onsenScreen(o.id); };
}

// ===== 入浴
function bathScreen(o) {
  const first = !cleared(o.id);
  const d = S.done[o.id];
  if (first) d.date = today();
  d.visits = (d.visits || 0) + 1;
  S.at = o.id; save(); bump('baths'); checkAch();
  SE.play('perfect');
  const words = ['ふぅ〜、いい湯だな〜', 'あったまる〜', 'ごくらく ごくらく〜', 'ぽかぽか〜'];
  show(`<div class="bath"><div class="bphoto">${photoHtml(o, true)}<span class="steam"></span></div>
    <p class="say">「${words[Math.floor(Math.random() * words.length)]}」</p>
    <p>${esc(o.name)}に 入った！${first ? '<br><b>アルバムに 新しい ページが ふえた！</b>' : ''}</p>
    <button class="btn main big" id="ok">${first ? '📖 アルバムを 見る' : '地図に もどる'}</button></div>`, 'is-page');
  $('#ok').onclick = () => first ? pageScreen(o, () => mapScreen(o.id), true) : mapScreen(o.id);
}

// ===== アルバム
function albumScreen() {
  const n = ONSEN.filter(o => cleared(o.id)).length;
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>旅の アルバム</b><span class="pref">${n}/${ONSEN.length}</span></div>
    <div class="album">${ONSEN.map((o, i) => cleared(o.id)
      ? `<button class="acard" data-id="${o.id}">${photoHtml(o, true)}<b>${esc(o.name)}</b><small>${esc(S.done[o.id].date)}</small></button>`
      : `<div class="acard is-empty"><div class="q">？</div><b>${unlocked(i) ? esc(o.name) : '？？？'}</b><small>${unlocked(i) ? 'まだ 入っていない' : ''}</small></div>`).join('')}</div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
  document.querySelector('.album').addEventListener('click', e => { const b = e.target.closest('.acard[data-id]'); if (b) { SE.play('select'); pageScreen(ONSEN.find(o => o.id === b.dataset.id), albumScreen); } });
}
function pageScreen(o, back, isNew = false) {
  const d = S.done[o.id], g = GAMES[o.game.type];
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← もどる</button><b>旅の アルバム</b><span class="pref">${ONSEN.indexOf(o) + 1}ページ</span></div>
    <article class="page ${isNew ? 'is-new' : ''}">
      <div class="photo">${photoHtml(o, true)}<span class="date">${esc(d.date)}</span></div>
      <h2>${esc(o.name)}</h2><p class="yomi">${esc(o.yomi)}・${esc(o.pref)}</p>
      <p class="memo">${esc(o.memo)}</p>
      <h3>おぼえた こと</h3>
      <ul>${o.quiz.map(q => `<li>${esc(q[5])}</li>`).join('')}</ul>
      <div class="pstat"><span>${g.icon} ${esc(g.name)} ${stars(S.best[o.id] || d.game || 1)}</span><span>♨️ 入った 回数 ${d.visits || 1}</span></div>
      ${PHOTO[o.id] ? `<p class="pcred" data-nofuri>${creditOf(o)}</p>` : ''}
    </article>`, 'is-page');
  $('#back').onclick = back;
}

// ===== 実績
const ACH = [
  ['first', '🎉', 'はじめての 温泉', '温泉に 1つ 入る', () => countDone() >= 1],
  ['hokkaido', '🐻', '北海道の 湯', '北海道の 温泉 4つに ぜんぶ 入る', () => ONSEN.filter(o => o.pref === '北海道').every(o => cleared(o.id))],
  ['tohoku', '🍎', '東北の 湯', '東北の 温泉 7つに ぜんぶ 入る', () => ['sukayu', 'namari', 'nyuto', 'naruko', 'ginzan', 'zao', 'iizaka'].every(cleared)],
  ['kanto', '🗼', '関東の 湯', '那須湯本・伊香保・草津・箱根に 入る', () => ['nasu', 'ikaho', 'kusatsu', 'hakone'].every(cleared)],
  ['chubu', '🏔️', '中部の 湯', '越後湯沢・野沢・渋・宇奈月・山中・下呂・熱海に 入る', () => ['yuzawa', 'nozawa', 'shibu', 'unazuki', 'yamanaka', 'gero', 'atami'].every(cleared)],
  ['kinki', '🦌', '近畿の 湯', '十津川・白浜・有馬・城崎に 入る', () => ['totsukawa', 'shirahama', 'arima', 'kinosaki'].every(cleared)],
  ['chugoku', '🍑', '中国・四国の 湯', '三朝・湯原・祖谷・道後・玉造・湯田に 入る', () => ['misasa', 'yubara', 'iya', 'dogo', 'tamatsukuri', 'yuda'].every(cleared)],
  ['animal', '🐾', 'どうぶつの 伝説', '鹿・白猿・白狐・白狼の 伝説の 温泉に 入る', () => ['nasu', 'namari', 'yuda', 'misasa'].every(cleared)],
  ['basho', '🖌️', '芭蕉の 足あと', '芭蕉ゆかりの 飯坂・山中に 入る', () => ['iizaka', 'yamanaka'].every(cleared)],
  ['five', '🖐️', '5つの 温泉', '温泉に 5つ 入る', () => countDone() >= 5],
  ['sanmeisen', '🏆', '日本三名泉', '草津・下呂・有馬に 入る', () => ['kusatsu', 'gero', 'arima'].every(cleared)],
  ['ten', '🔟', '10の 温泉', '温泉に 10 入る', () => countDone() >= 10],
  ['sankoto', '📜', '日本三古湯', '道後・有馬・白浜に 入る', () => ['dogo', 'arima', 'shirahama'].every(cleared)],
  ['kyushu', '🌋', '九州の 湯', '九州の 温泉 7つに ぜんぶ 入る', () => ['beppu', 'yufuin', 'kurokawa', 'ureshino', 'unzen', 'kirishima', 'ibusuki'].every(cleared)],
  ['twenty', '🎖️', '20の 温泉', '温泉に 20 入る', () => countDone() >= 20],
  ['thirty', '🏅', '30の 温泉', '温泉に 30 入る', () => countDone() >= 30],
  ['all', '👑', '温泉マスター', 'ぜんぶの 温泉に 入る', () => countDone() >= ONSEN.length],
  ['quiz1', '💯', 'ぜんもん 正かい', 'ご当地クイズで 3もん ぜんぶ 正かい', () => (S.stats.quizPerfect || 0) >= 1],
  ['quiz10', '🎓', '温泉はかせ', 'ご当地クイズで ぜんもん正かいを 10回', () => (S.stats.quizPerfect || 0) >= 10],
  ['star3', '⭐', 'パーフェクト', 'どれかの ゲームで ★3つ', () => Object.keys(GAMES).some(k => (S.stats['type:' + k] || 0) >= 3)],
  ['alltypes', '🎮', 'ゲーム名人', '9しゅるい ぜんぶの ゲームを クリア', () => Object.keys(GAMES).every(k => S.stats['type:' + k])],
  ['allstar', '🌟', 'ゲームの 達人', '9しゅるい ぜんぶの ゲームで ★3つ', () => Object.keys(GAMES).every(k => (S.stats['type:' + k] || 0) >= 3)],
  ['bath30', '🛁', '温泉 だいすき', '温泉に のべ 30回 入る', () => (S.stats.baths || 0) >= 30],
  ['cloud', '☁️', 'きろくを まもる', 'ID を きめて きろくを ネットに ほぞんする', () => !!S.id],
  ['play50', '🕹️', 'がんばりや', 'ゲームを 50回 あそぶ', () => (S.stats.plays || 0) >= 50],
];
function countDone() { return ONSEN.filter(o => cleared(o.id)).length; }
function checkAch() {
  for (const [id, icon, name, , ok] of ACH) if (!S.ach[id] && ok()) { S.ach[id] = today(); save(); toast(`🏅 じっせき「${name}」 ${icon}`); SE.play('star'); }
}
function achScreen() {
  const n = ACH.filter(a => S.ach[a[0]]).length;
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>じっせき</b><span class="pref">${n}/${ACH.length}</span></div>
    <div class="ach">${ACH.map(([id, icon, name, how]) => `<div class="arow ${S.ach[id] ? 'is-got' : ''}"><span class="ai">${S.ach[id] ? icon : '🔒'}</span><span><b>${esc(name)}</b><small>${esc(how)}${S.ach[id] ? `(${esc(S.ach[id])})` : ''}</small></span></div>`).join('')}</div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
}
function toast(msg, ms = 2200) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 500);
}

// ---------- 記録のクラウド保存(ひなはるコレクト・げんそラボと同じ方式: 自分で決めた「ID」で もどせる。パスワードなし)
// 場所は Firebase Realtime Database の onsenSaves/<ID>(DigimonCard の firebase.rules.json にルール)
const FB = { key: 'AIzaSyBtHJIu3qhfg0g7gfG64euPs97xSBmLAq8', db: 'https://digimoncard-ia1c84-default-rtdb.firebaseio.com' };
let fbTok = null, fbExp = 0;
async function fbAuth() {
  if (fbTok && Date.now() < fbExp) return fbTok;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FB.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' });
  const j = await r.json(); if (!j.idToken) throw new Error('auth');
  fbTok = j.idToken; fbExp = Date.now() + 50 * 60 * 1000; return fbTok;
}
const CLOUD = (() => {
  const normId = v => String(v || '').normalize('NFKC').trim().toLowerCase();
  const idOk = id => /^[a-z0-9ぁ-んァ-ヶー_-]{2,12}$/.test(id);
  const u = async id => `${FB.db}/onsenSaves/${encodeURIComponent(id)}.json?auth=${await fbAuth()}`;
  let DEV = null, timer = null, last = 0;
  try { DEV = localStorage.getItem('onsen-dev'); if (!DEV) { DEV = Math.random().toString(36).slice(2, 12); localStorage.setItem('onsen-dev', DEV); } } catch (e) { DEV = 'x' + Math.random().toString(36).slice(2, 12); }
  const keep = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 同上 */ } };
  const api = { normId, idOk };
  api.head = async id => { const r = await fetch(await u(id)); if (!r.ok) throw new Error('net'); const d = await r.json(); return d && d.data ? { at: d.at, dev: d.dev || null } : null; };
  api.load = async id => { const r = await fetch(await u(id)); if (!r.ok) throw new Error('net'); const d = await r.json(); return d && d.data ? JSON.parse(d.data) : null; };
  api.save = async force => {
    if (!S.id) return false;
    try {
      if (!force && S.cloudAt) {
        const h = await api.head(S.id);
        // ID が消された・ほかのスマホが あとから保存した → このスマホは その ID を はなれる
        if (!h || (h.dev !== DEV && h.at > S.cloudAt)) { const old = S.id; S.id = null; S.cloudAt = 0; keep(); toast(`ID「${old}」は ほかの スマホで つかわれたので、この スマホの 自動保存を とめたよ`, 4000); return false; }
      }
      const at = Date.now();
      const r = await fetch(await u(S.id), { method: 'PUT', body: JSON.stringify({ data: JSON.stringify(S), at, dev: DEV }) });
      if (!r.ok) return false;
      S.cloudAt = at; last = at; keep(); return true;
    } catch (e) { return false; }
  };
  // 記録が変わったら、少し まとめてから 保存(4秒後。前の 保存から 20秒は あける)
  api.queue = () => { if (!S.id || timer) return; timer = setTimeout(() => { timer = null; api.save(); }, Math.max(4000, 20000 - (Date.now() - last))); };
  api.adopt = (data, id) => { S = fillSave(data); S.id = id; S.cloudAt = 0; keep(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.id) api.save(); });
  return api;
})();

// はい・いいえの 窓
function ask(html, yes, no = 'やめる') {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="mbox">${html}<div class="row2">${no ? `<button class="btn" id="askN" data-noconfirm>${no}</button>` : ''}<button class="btn main" id="askY" data-noconfirm>${yes}</button></div></div>`;
    document.body.appendChild(d);
    const n = d.querySelector('#askN'); if (n) n.onclick = () => { d.remove(); res(false); };
    d.querySelector('#askY').onclick = () => { d.remove(); res(true); };
  });
}
const sumOf = d => `入った 温泉 ${ONSEN.filter(o => d.done && d.done[o.id] && d.done[o.id].date).length}・じっせき ${Object.keys(d.ach || {}).length}・ゲーム ${(d.stats && d.stats.plays) | 0}回`;
const fmtAt = t => new Date(t).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

function keepScreen(note) {
  show(`<div class="phead"><button id="back" class="btn sm" data-noconfirm>← タイトル</button><b>きろくの ほぞん</b></div>
    <div class="keep">
    <div class="kbox c">${S.id
      ? `<b>☁️ ID「<span data-nofuri>${esc(S.id)}</span>」で ほぞん中</b>
        <small>記録は、あそぶたびに 自動で ネットにも ほぞんされる。<br>アプリの データが 消えても、スマホを かえても、この ID で ログインすれば もどせる。</small>
        <small>${S.cloudAt ? 'さいごの ほぞん: ' + fmtAt(S.cloudAt) : 'まだ ネットに ほぞんできていない'}</small>
        <button class="btn main" id="now">☁️ いま ほぞんする</button>`
      : `<b>まだ この スマホの 中だけに ほぞんされている</b>
        <small>ID を きめると、ネットにも ほぞんされる。アプリの データが 消えても、スマホを かえても もどせるよ。</small>`}</div>
    <div class="kbox"><b>${S.id ? 'べつの ID で ほぞんする' : 'ID を きめて ほぞんする'}</b>
      <input class="txt" id="nid" maxlength="12" placeholder="すきな ID(2〜12文字)" autocomplete="off" autocapitalize="off">
      <small>ひらがな・カタカナ・英数字。パスワードは いらない。ほかの 人と 同じ ID は つかえない。</small>
      <button class="btn ${S.id ? '' : 'main'}" id="mkid">この ID で ほぞんする</button></div>
    <div class="kbox"><b>ID で ログイン(記録を よみこむ)</b>
      <input class="txt" id="lid" maxlength="12" placeholder="まえに きめた ID" autocomplete="off" autocapitalize="off">
      <button class="btn" id="login">ログイン</button>
      <small>ログインすると、この スマホの 今の 記録は その ID の 記録に 入れかわる。</small></div>
    <p class="kmsg c" id="kmsg">${note || ''}</p></div>`, 'is-page');
  $('#back').onclick = () => titleScreen();
  const msg = t => { $('#kmsg').textContent = t; SE.play('ng'); };
  const now = $('#now'); if (now) now.onclick = async () => { now.disabled = true; const ok = await CLOUD.save(); keepScreen(ok ? '☁️ ほぞんした!' : S.id ? 'ほぞんできなかった(インターネットを たしかめてね)' : ''); };
  $('#mkid').onclick = async () => {
    const id = CLOUD.normId($('#nid').value);
    if (!CLOUD.idOk(id)) return msg('ID は 2〜12文字。ひらがな・カタカナ・英数字で きめてね');
    if (id === S.id) return msg('いま つかっている ID だよ');
    let used; try { used = await CLOUD.load(id); } catch (e) { return msg('インターネットに つながらない'); }
    if (used) {
      if (!await ask(`<b>ID「${esc(id)}」は もう つかわれている</b><p>${sumOf(used)}</p><p class="kn">自分の ID なら「ログイン」の 方を つかってね。<br>この 記録を 消して、今の 記録で 上書きする?</p>`, '上書きする')) return;
      if (!await ask(`<b>ほんとうに 上書きする?</b><p class="kn">ID「${esc(id)}」に 入っていた 記録(${sumOf(used)})は 消えて、もどせない。</p>`, '消して 上書きする')) return;
    }
    const before = S.id, bAt = S.cloudAt; S.id = id; S.cloudAt = 0;
    if (!await CLOUD.save(true)) { S.id = before; S.cloudAt = bAt; return msg('ほぞんできなかった。もういちど ためしてね'); }
    SE.play('perfect'); checkAch(); keepScreen(`☁️ ID「${id}」で ほぞんした!`);
  };
  $('#login').onclick = async () => {
    const id = CLOUD.normId($('#lid').value);
    if (!CLOUD.idOk(id)) return msg('ID は 2〜12文字。ひらがな・カタカナ・英数字だよ');
    if (id === S.id) return msg('いま つかっている ID だよ');
    let d; try { d = await CLOUD.load(id); } catch (e) { return msg('インターネットに つながらない'); }
    if (!d) return msg(`ID「${id}」の 記録は 見つからなかった`);
    if (!await ask(`<b>ID「${esc(id)}」で ログインする?</b><p>${sumOf(d)}</p><p class="kn">この スマホの 今の 記録(${sumOf(S)})は 入れかわるよ。${S.id ? '' : '<br>今の 記録を のこしたい 時は、先に ID を きめて ほぞんしてね。'}</p>`, 'ログインする')) return;
    CLOUD.adopt(d, id); await CLOUD.save(true); SE.play('perfect'); keepScreen('ログインした!');
  };
}

// ---------- 最新に こうしん(ひなはるコレクトと同じ しくみ)
// 1) この スマホに 保存して 読みなおし、同じか 確かめる 2) 控えを 作る 3) ネットを 確かめる 4) ID が あれば クラウドに 保存して 読みなおす
// ぜんぶ うまくいった 時だけ、ゲームの キャッシュと サービスワーカーを 消して 読みなおす。記録(localStorage)は 消さない
const UPD_BAK = 'onsen-update-backup', UPD_FLAG = 'onsen-relogin';
async function appUpdate() {
  if (!await ask('<b>ゲームを 最新に こうしんする?</b><p class="kn">記録は そのまま のこるよ</p>', '🔄 こうしんする')) return;
  const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = '<div class="mbox"><b>🔄 こうしん中…</b><p class="kn" id="upMsg"></p></div>'; document.body.appendChild(d);
  const msg = t => { const e = d.querySelector('#upMsg'); if (e) e.textContent = t; };
  const fail = t => { d.remove(); SE.play('ng'); ask(`<b>こうしん できなかった</b><p>${t}</p><p class="kn">記録は そのままだよ。あとで もう一度 ためしてね</p>`, 'OK', ''); };
  msg('① この スマホに 保存して たしかめています');
  save();
  const snap = JSON.stringify(S);
  let local = null; try { local = localStorage.getItem(SAVE_KEY); } catch (e) { /* 下で止める */ }
  if (local !== snap) return fail('この スマホに 保存できなかった');
  msg('② 控えを 作っています');
  let bak = false;
  try { localStorage.setItem(UPD_BAK, snap); bak = localStorage.getItem(UPD_BAK) === snap; } catch (e) { bak = false; }
  msg('③ インターネットを たしかめています');
  try { const r = await fetch('index.html?u=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; } catch (e) { return fail('インターネットに つながっていない'); }
  let cloud = false;
  if (S.id) {
    msg(`④ ID「${S.id}」に 保存して たしかめています`);
    if (!await CLOUD.save(true) || !S.id) return fail('ID に 保存できなかった(ほかの スマホで つかわれているかも)');
    try { const c = await CLOUD.load(S.id); cloud = !!c && (c.t || 0) === (S.t || 0); } catch (e) { cloud = false; }
    if (!cloud) return fail('ID の 記録を たしかめられなかった');
  }
  if (!bak && !cloud) return fail('控えが 作れなかった(スマホの 空きが 少ないかも)。ID を きめてから ためしてね');
  msg('⑤ 最新の ゲームを 読みこみます');
  try { localStorage.setItem(UPD_FLAG, JSON.stringify({ id: S.id || '', t: S.t || 0 })); } catch (e) { /* なくても 記録は のこる */ }
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) { /* 消せなくても 読みなおす */ }
  try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) { /* 同じ */ }
  location.replace(location.pathname + '?u=' + Date.now());
}
// 読みなおした 後: 前の 記録の まま 続いているか 確かめる。なければ 控え → ID の 順に もどす
function updateAfter() {
  let f = null; try { f = JSON.parse(localStorage.getItem(UPD_FLAG) || 'null'); } catch (e) { f = null; }
  if (!f) return;
  try { localStorage.removeItem(UPD_FLAG); } catch (e) { /* 次の 起動で また 確かめるだけ */ }
  history.replaceState(null, '', location.pathname);
  const done = () => { toast(`🔄 最新に なったよ${S.id ? `(ID「${S.id}」で ログイン中)` : ''}`, 3000); try { localStorage.removeItem(UPD_BAK); } catch (e) { /* のこっても よい */ } };
  if ((S.t || 0) >= f.t && (S.id || '') === f.id) { done(); return; }
  let b = null; try { b = JSON.parse(localStorage.getItem(UPD_BAK) || 'null'); } catch (e) { b = null; }
  const keep = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 同上 */ } };
  if (b && (b.t || 0) >= f.t) { S = fillSave(b); keep(); titleScreen(); done(); return; }
  if (f.id) CLOUD.load(f.id).then(c => { if (c) { CLOUD.adopt(c, f.id); titleScreen(); done(); } }).catch(() => toast('記録を もどせなかった。「ID で ログイン」を ためしてね', 4000));
}

// ---------- 起動
titleScreen();
updateAfter();
