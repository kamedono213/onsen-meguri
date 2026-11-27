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
