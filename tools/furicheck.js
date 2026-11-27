// 画面に 出る 文を ぜんぶ 出して、漢字と 読みの 組を 書き出す(読みまちがいの 点検用)
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  const b = await pw.chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:5430/');
  const out = await p.evaluate(async () => {
    const texts = [];
    for (const o of ONSEN) { texts.push(o.name, o.pref, o.intro, o.memo); for (const q of o.quiz) texts.push(...q); }
    for (const g of Object.values(GAMES)) texts.push(g.name, g.how);
    for (const a of ACH) texts.push(a[2], a[3]);
    const box = document.createElement('div'); document.body.appendChild(box);
    box.innerHTML = texts.map(t => `<p>${t}</p>`).join('');
    await new Promise(r => setTimeout(r, 300));
    const pairs = new Map();
    box.querySelectorAll('p').forEach(pp => pp.querySelectorAll('.rb').forEach(r => { const k = r.textContent + '=' + r.dataset.rt; pairs.set(k, (pairs.get(k) || pp.textContent.slice(0, 18))); }));
    const missing = [];
    box.querySelectorAll('p').forEach(pp => { const c = pp.cloneNode(true); c.querySelectorAll('.rb').forEach(r => r.remove()); if (/[一-龯々]/.test(c.textContent)) missing.push(c.textContent.match(/[一-龯々]+/g).join(' ') + ' ← ' + pp.textContent.slice(0, 20)); });
    return { pairs: [...pairs.entries()].map(([k, v]) => k + ' 〔' + v + '〕'), missing };
  });
  console.log(out.pairs.join('\n')); console.log('--- ふりがな なし ---\n' + out.missing.join('\n'));
  await b.close();
})();
