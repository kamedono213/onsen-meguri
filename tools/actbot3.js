// ジャンプだけの ボット: 穴・段・てき・湯けむりが 近づいたら とぶ。人が ふつうに 遊べるかの 目安
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  const b = await pw.chromium.launch(); const p = await b.newPage({ viewport: { width: 870, height: 400 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5430/?debug');
  const tally = {};
  for (let round = 0; round < 6; round++) for (const id of ['dogo']) {
    const res = await p.evaluate(id => new Promise(done => {
      const o = ONSEN.find(x => x.id === id);
      if (cleanup) cleanup();
      let fin = null;
      cleanup = GAME_IMPL.action(Object.assign({ onsen: o }, o.game), r => { fin = r; });
      const A = window.__act, T = A.T;
      const solid = (cx, cy) => A.top[cx] !== null && A.top[cx] !== undefined && cy >= A.top[cx];
      const trace = []; const press = ms => { trace.push('J'); A.jump(); A.keys.J = true; setTimeout(() => A.keys.J = false, ms); };
      const iv = setInterval(() => {
        { const P = A.P; if (A.hitLog.length === 0 || trace.length < 60) { trace.push([Math.round(P.x), Math.round(P.y), Math.round(P.vy), A.top[Math.floor((P.x+7)/T)] === null ? '_' : ''].join(':')); if (trace.length > 60) trace.shift(); } }
        if (fin) { clearInterval(iv); const f = A.hitLog.length ? +A.hitLog[A.hitLog.length - 1].split('@')[1] : 0; return done(Object.assign({ trace: trace.join(' '), log: A.hitLog.join(' '), around: A.top.slice(Math.max(0, f - 8), f + 4).map(v => v === null ? '_' : v).join(',') }, fin)); }
        const P = A.P, front = Math.floor((P.x + P.w) / T), feet = Math.floor((P.y + P.h) / T);
        const edgeGap = A.top[Math.floor((P.x + P.w + 6) / T)] === null && A.top[Math.floor(P.x / T)] !== null;
        if (edgeGap && P.vy >= 0 && P.y + P.h <= A.top[Math.floor(P.x / T)] * T + 2) { press(300); return; }
        if (P.vy !== 0) return;
        const gap = false;
        const wall = solid(front + 1, feet - 1) && (P.x + P.w) % T > 8;
        const foe = A.enemies.find(e => e.alive && e.x > P.x && e.x - P.x < 44);
        const vent = A.vents.find(v => v.x > P.x && v.x - P.x < 30);
        if (gap && (P.x + P.w) % T > 10 || wall || foe || vent) press(gap ? 300 : 220);
      }, 16);
      setTimeout(() => { clearInterval(iv); done(fin || { timeout: true, x: Math.round(A.P.x), L: A.L * T }); }, 90000);
    }), id);
    tally[id] = (tally[id] || '') + (res.win ? 'W' : res.timeout ? 'T' : 'L');
    if (!res.win) console.log(id, JSON.stringify(res));
  }
  console.log(tally, errs.length ? errs : 'エラーなし'); await b.close();
})();
