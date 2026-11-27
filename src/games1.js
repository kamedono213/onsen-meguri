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
