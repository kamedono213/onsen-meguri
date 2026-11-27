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
