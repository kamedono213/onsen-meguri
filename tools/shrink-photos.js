// app/img/photo の 写真を 横640ピクセル・JPEG(画質0.8)に 小さくする。fetch-photos.js の あとに 実行
const fs = require('fs'), path = require('path');
const { chromium } = require('C:/Users/user/Desktop/自作ゲーム/2_カードゲーム/DigimonCard/node_modules/playwright');
const DIR = path.join(__dirname, '../app/img/photo');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.jpg'))) {
    const file = path.join(DIR, f), buf = fs.readFileSync(file);
    const out = await p.evaluate(async b64 => {
      const im = new Image(); im.src = 'data:image/jpeg;base64,' + b64; await im.decode();
      if (im.width <= 640) return null;
      const w = 640, h = Math.round(im.height * 640 / im.width), c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(im, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.8).split(',')[1];
    }, buf.toString('base64'));
    if (out) { const nb = Buffer.from(out, 'base64'); if (nb.length < buf.length) fs.writeFileSync(file, nb); }
  }
  await b.close();
})();
