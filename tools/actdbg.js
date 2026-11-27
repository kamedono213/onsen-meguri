const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  const b = await pw.chromium.launch(); const p = await b.newPage({ viewport: { width: 870, height: 400 } });
  await p.goto('http://localhost:5430/?debug');
  for (let k = 0; k < 6; k++) {
  const r = await p.evaluate(() => new Promise(done => {
    const o = ONSEN.find(x => x.id === 'arima'); if (cleanup) cleanup();
    cleanup = GAME_IMPL.action(Object.assign({ onsen: o }, o.game), () => {});
    const A = window.__act, T = A.T, trace = [];
    const iv = setInterval(() => {
      const P = A.P, front = Math.floor((P.x + P.w) / T);
      trace.push([Math.round(P.x), Math.round(P.y), Math.round(P.vy), A.keys.J ? 1 : 0].join(':'));
      if (trace.length > 30) trace.shift();
      if (P.vy === 0 && A.top[front + 1] === null && A.top[front] !== null && (P.x + P.w) % T > 10) { A.jump(); A.keys.J = true; setTimeout(() => A.keys.J = false, 300); }
      if (A.hitLog.length) { clearInterval(iv); done({ log: A.hitLog[0], trace: trace.join(' '), around: A.top.slice(Math.floor(P.x / T) - 6, Math.floor(P.x / T) + 4).join(',') }); }
    }, 16);
    setTimeout(() => { clearInterval(iv); done('ok'); }, 40000);
  }));
  console.log(JSON.stringify(r));
  }
  await b.close();
})();
