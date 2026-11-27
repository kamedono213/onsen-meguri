// アクションを 右おしっぱなし+ジャンプ連打で 進めて、どこまで 行けるかを 見る
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
(async () => {
  const b = await pw.chromium.launch(); const p = await b.newPage({ viewport: { width: 870, height: 400 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:5430/');
  for (const id of ['noboribetsu', 'ginzan', 'arima', 'dogo']) {
    let res = null;
    await p.exposeFunction('__res_' + id, r => { res = r; }).catch(() => {});
    await p.evaluate(id => { const o = ONSEN.find(x => x.id === id); cleanup = GAME_IMPL.action(Object.assign({ onsen: o }, o.game), r => window['__res_' + id](r)); }, id);
    await p.keyboard.down('ArrowRight');
    for (let i = 0; i < 160 && !res; i++) { await p.keyboard.down(' '); await p.waitForTimeout(260); await p.keyboard.up(' '); await p.waitForTimeout(120); }
    await p.keyboard.up('ArrowRight');
    await p.screenshot({ path: `shots/bot-${id}.png` });
    console.log(id, JSON.stringify(res), await p.textContent('#hud'));
  }
  console.log(errs.length ? errs : 'エラーなし'); await b.close();
})();
