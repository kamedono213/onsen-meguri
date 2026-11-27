// 全部の ゲームを 3つの 画面サイズで 開いて、スクショと エラー・はみ出しを 調べる
// 実行: node serve.js を 起動して node tools/shots.js [webkit]
const pw = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../shots'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = [['se-land', 667, 330], ['mid-land', 870, 400], ['se-port', 375, 553]];
const which = process.argv[2] === 'webkit' ? pw.webkit : pw.chromium;
(async () => {
  const b = await which.launch();
  const ids = process.argv[3] === 'all' ? ['jozankei', 'noboribetsu', 'sukayu', 'nyuto', 'ginzan', 'kusatsu', 'nozawa', 'hakone', 'kinosaki', 'ibusuki', 'akan', 'toya', 'naruko', 'zao', 'iizaka', 'ikaho', 'shibu', 'unazuki', 'misasa', 'yubara', 'iya', 'ureshino', 'unzen', 'kirishima'] : ['akan', 'toya', 'naruko', 'zao', 'iizaka', 'ikaho', 'shibu', 'unazuki', 'misasa', 'yubara', 'iya', 'ureshino', 'unzen', 'kirishima'];
  const errors = [];
  for (const [name, w, h] of SIZES) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await p.goto('http://localhost:5430/');
    await p.waitForTimeout(400);
    const fit = async label => {
      const r = await p.evaluate(() => {
        const de = document.documentElement, bad = [];
        document.querySelectorAll('#app *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) bad.push(el.className || el.tagName); });
        return { sh: de.scrollHeight, ih: innerHeight, sw: de.scrollWidth, iw: innerWidth, bad: [...new Set(bad)].slice(0, 5) };
      });
      const over = r.sw > r.iw + 1 || r.bad.length;
      console.log(`${name} ${label}: h ${r.sh}/${r.ih} w ${r.sw}/${r.iw}${over ? ' はみ出し ' + r.bad.join(',') : ''}`);
    };
    await p.screenshot({ path: path.join(OUT, `${name}-title.png`) }); await fit('title');
    await p.evaluate(() => mapScreen()); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, `${name}-map.png`) }); await fit('map');
    await p.evaluate(() => onsenScreen('jozankei')); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `${name}-onsen.png`) }); await fit('onsen');
    for (const id of ids) {
      await p.evaluate(id => playGame(ONSEN.find(o => o.id === id)), id);
      await p.waitForTimeout(900);
      if (id === 'kusatsu') { await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(2500); }
      await p.screenshot({ path: path.join(OUT, `${name}-${id}.png`) }); await fit(id);
    }
    await p.evaluate(() => { S.done.jozankei = { quiz: true, game: 3, date: '2026-11-27', visits: 1 }; albumScreen(); }); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `${name}-album.png`) }); await fit('album');
    await p.evaluate(() => pageScreen(ONSEN[0], albumScreen)); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, `${name}-page.png`) }); await fit('page');
    await p.evaluate(() => { S.done.jozankei.date = null; bathScreen(ONSEN[0]); }); await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(OUT, `${name}-bath.png`) }); await fit('bath');
    await p.evaluate(() => keepScreen()); await p.screenshot({ path: path.join(OUT, `${name}-keep.png`) }); await fit('keep');
    await p.evaluate(() => creditScreen()); await fit('credit');
    await p.evaluate(() => achScreen()); await p.screenshot({ path: path.join(OUT, `${name}-ach.png`) }); await fit('ach');
    await p.close();
  }
  console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : 'エラーなし');
  await b.close();
})();
