// 温泉地の 本物の 写真を Wikimedia Commons から取り、app/img/photo/<id>.jpg に保存する(アルバム・入浴の 写真)。
// 日本語版ウィキペディアの記事の代表画像(または photo-force.json で手で指定した Commons のファイル)を使う。
// ライセンスは PD / CC0 / CC BY / CC BY-SA / FAL だけ。作者・ライセンスは src/photocredits.js に書き出し、アプリの「しゃしんについて」で出す。
// 実行: node tools/fetch-photos.js   (途中から再開できる)
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/data.js'), 'utf8');
const { ONSEN } = new Function(src + ';return { ONSEN };')();
const UA = { 'User-Agent': 'onsen-meguri-pwa/1.0 (educational kids app)' };
const OUT = path.join(__dirname, '../app/img/photo');
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const OK = /^(Public domain|PD|CC0|FAL|CC BY(-SA)? [0-9.]+( [a-z]+)?)/i;
const BAD = /(map|地図|logo|\.svg$|location|位置)/i;
const TITLE = { hakone: '箱根温泉', nasu: '那須湯本温泉', shibu: '渋温泉', iya: '祖谷温泉', kirishima: '霧島温泉郷', unzen: '雲仙温泉', yufuin: '由布院温泉', akan: '阿寒湖温泉', toya: '洞爺湖温泉' };
const FORCE = fs.existsSync(path.join(__dirname, 'photo-force.json')) ? require('./photo-force.json') : {};
async function getJson(u) {
  for (let i = 0; i < 6; i++) {
    try { const t = await (await fetch(u, { headers: UA })).text(); if (t.startsWith('{')) return JSON.parse(t); } catch (e) { /* もう一度 */ }
    await sleep(10000);
  }
  throw new Error('API: ' + u.slice(0, 80));
}
async function getBin(u) {
  for (let i = 0; i < 6; i++) {
    try { const r = await fetch(u, { headers: UA }); if (r.ok) return Buffer.from(await r.arrayBuffer()); await sleep(r.status === 429 ? 60000 : 5000); } catch (e) { await sleep(5000); }
  }
  throw new Error('download failed ' + u);
}
(async () => {
  const stateFile = path.join(__dirname, 'photo-state.json');
  const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
  for (const o of ONSEN) if (FORCE[o.id] && S[o.id] && S[o.id].file !== FORCE[o.id]) delete S[o.id];
  // 1) 記事の 代表画像
  const need = ONSEN.filter(o => !(o.id in S));
  for (let i = 0; i < need.length; i += 20) {
    const chunk = need.slice(i, i + 20), t = o => TITLE[o.id] || o.name;
    const j = await getJson('https://ja.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=name&redirects=1&titles=' + encodeURIComponent(chunk.map(t).join('|')));
    const back = {}; (j.query.normalized || []).forEach(n => back[n.to] = n.from); (j.query.redirects || []).forEach(n => back[n.to] = back[n.from] || n.from);
    for (const p of Object.values(j.query.pages || {})) { const o = chunk.find(x => t(x) === (back[p.title] || p.title)); if (o) S[o.id] = { file: FORCE[o.id] || p.pageimage || null }; }
    for (const o of chunk) if (!(o.id in S)) S[o.id] = { file: FORCE[o.id] || null };
    await sleep(1000);
  }
  // 2) ライセンスと 作者
  const files = ONSEN.filter(o => S[o.id].file && !S[o.id].license).map(o => o.id);
  for (let i = 0; i < files.length; i += 30) {
    const chunk = files.slice(i, i + 30);
    const j = await getJson('https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json&titles=' + encodeURIComponent(chunk.map(n => 'File:' + S[n].file).join('|')));
    const norm = {}; (j.query.normalized || []).forEach(n => norm[n.to] = n.from);
    for (const q of Object.values(j.query.pages)) {
      const name = (norm[q.title] || q.title).replace(/^File:/, '');
      const n = chunk.find(k => S[k].file.replace(/_/g, ' ') === name.replace(/_/g, ' ')), ii = q.imageinfo && q.imageinfo[0];
      if (!n) continue;
      if (!ii) { S[n].skip = 'no imageinfo (Commons にない?)'; continue; }
      const md = ii.extmetadata || {};
      Object.assign(S[n], { license: md.LicenseShortName ? md.LicenseShortName.value : '', artist: md.Artist ? md.Artist.value.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) : '', page: ii.descriptionurl, thumb: ii.thumburl });
    }
    await sleep(1000);
  }
  // 3) ダウンロード
  const credits = {};
  for (const o of ONSEN) {
    const s = S[o.id];
    if (!s.file) { s.skip = 'no image'; continue; }
    if (!FORCE[o.id] && BAD.test(s.file)) { s.skip = 'not a photo: ' + s.file; continue; }
    if (!OK.test(s.license || '')) { s.skip = 'license: ' + s.license; continue; }
    delete s.skip;
    const target = path.join(OUT, o.id + '.jpg');
    if (!fs.existsSync(target) || s.saved !== s.file) { fs.writeFileSync(target, await getBin(s.thumb)); s.saved = s.file; await sleep(1500); fs.writeFileSync(stateFile, JSON.stringify(S, null, 1)); }
    credits[o.id] = { license: s.license, artist: s.artist || '(作者の記載なし)', page: s.page, file: s.file };
  }
  fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
  fs.writeFileSync(path.join(__dirname, '../src/photocredits.js'), '// tools/fetch-photos.js が作る(手で直さない)\nconst PHOTO = ' + JSON.stringify(credits) + ';\n');
  console.log('photos', Object.keys(credits).length, '/', ONSEN.length);
  for (const o of ONSEN) if (S[o.id].skip) console.log('SKIP', o.id, o.name, S[o.id].skip, S[o.id].file || '');
})().catch(e => { console.error(e.message); process.exit(1); });
