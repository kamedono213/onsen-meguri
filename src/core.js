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
