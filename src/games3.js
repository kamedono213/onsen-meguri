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
