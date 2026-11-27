// WebKit(iPhone)で、ボタンが 指で おせるか(上に ほかの 物が かぶっていないか)を 調べ、実際に タップして 画面が かわるかを 見る
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  const b = await pw.webkit.launch();
  const c = await b.newContext({ viewport: { width: 375, height: 553 }, hasTouch: true, isMobile: true });
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5430/');
  const cover = async name => {
    const bad = await p.evaluate(() => [...document.querySelectorAll('#app button, #app .pin')].filter(el => { const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return false; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (y > innerHeight || x > innerWidth) return false; const t = document.elementFromPoint(x, y); return t && !el.contains(t); }).map(el => el.id || el.className));
    console.log(name, bad.length ? 'かぶり: ' + bad.join(',') : 'OK');
  };
  await cover('title');
  await p.tap('#go'); await p.waitForTimeout(300); await cover('map');
  await p.tap('.pin[data-id=jozankei]'); await p.waitForTimeout(300); await cover('onsen');
  await p.tap('#sq'); await p.waitForTimeout(300); await cover('quiz');
  await p.tap('.opt'); await p.waitForTimeout(300); await p.tap('#nx'); await p.waitForTimeout(200);
  console.log('quiz 2問目:', await p.textContent('.phead b'));
  await p.tap('#quit'); await p.waitForTimeout(200);
  console.log('やめる確認:', await p.isVisible('#leave-confirm'));
  await p.tap('#leave-confirm [data-a=yes]'); await p.waitForTimeout(300);
  await p.tap('#sg'); await p.waitForTimeout(200); await p.tap('#start'); await p.waitForTimeout(500);
  await cover('treasure');
  await p.evaluate(() => playGame(ONSEN[1])); await p.waitForTimeout(500);
  const y0 = await p.evaluate(() => 0);
  await p.tap('.abtn.jump'); await p.waitForTimeout(150);
  await cover('action');
  await p.evaluate(() => playGame(ONSEN[2])); await p.waitForTimeout(300);
  await p.tap('.mcard[data-i="0"]'); await p.waitForTimeout(400);
  console.log('カードが めくれた:', await p.evaluate(() => document.querySelector('.mcard[data-i="0"]').classList.contains('is-open')));
  await p.evaluate(() => { S.done.jozankei = { quiz: true, game: 2 }; save(); onsenScreen('jozankei'); }); await p.waitForTimeout(200);
  await p.tap('#bath'); await p.waitForTimeout(300); await cover('bath');
  await p.tap('#ok'); await p.waitForTimeout(300); console.log('入浴→アルバム:', await p.textContent('.page h2'));
  await p.tap('#back'); await p.waitForTimeout(300); await cover('map2');
  console.log('つぎの 温泉:', await p.textContent('.mapfoot'));
  console.log(errs.length ? errs : 'エラーなし'); await b.close();
})();
