// 日本地図(陸地と県境)と、温泉地の位置を src/mapdata.js に書き出す
// 地図のもと: ChiriPuzzle の research/jp-prefs.geojson(Natural Earth)。沖縄・遠い島は描かない
// 実行: node tools/build-map.js
const fs = require('fs'), path = require('path');
const CP = 'C:/Users/user/Desktop/自作ゲーム/3_大型・制作中/ChiriPuzzle';
const req = m => require(path.join(CP, 'node_modules', m));
const d3 = req('d3-geo'), topojson = req('topojson-client'), topoServer = req('topojson-server'), topoSimplify = req('topojson-simplify');
const src = fs.readFileSync(path.join(__dirname, '../src/data.js'), 'utf8');
const { START, ONSEN } = new Function(src + ';return { START, ONSEN };')();

const prefs = JSON.parse(fs.readFileSync(path.join(CP, 'research/jp-prefs.geojson'), 'utf8')).features;
const keep = c => c[1] > 30.2 && !(c[0] > 141.5 && c[1] < 33);
const main = prefs.map(f => {
  const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
    .filter(p => keep(d3.geoCentroid({ type: 'Polygon', coordinates: p })));
  return { type: 'Feature', properties: f.properties, geometry: { type: 'MultiPolygon', coordinates: polys } };
}).filter(f => f.geometry.coordinates.length);

const W = 1000;
const proj = d3.geoConicConformal().parallels([33, 44]).rotate([-137, 0]).fitWidth(W - 60, { type: 'FeatureCollection', features: main });
const [[x0, y0], [, y1]] = d3.geoPath(proj).bounds({ type: 'FeatureCollection', features: main });
proj.translate([proj.translate()[0] + 30 - x0, proj.translate()[1] + 30 - y0]);
const H = Math.ceil(y1 - y0 + 60);

const ring = r => r.map(c => proj(c));
const projected = main.map(f => ({ type: 'Feature', properties: f.properties, geometry: { type: 'MultiPolygon', coordinates: f.geometry.coordinates.map(p => p.map(ring)) } }));
const topo = topoServer.topology({ f: { type: 'FeatureCollection', features: projected } }, 1e6);
const simp = topoSimplify.simplify(topoSimplify.presimplify(topo, topoSimplify.planarTriangleArea), 0.6);
const path2 = d3.geoPath().digits(1);
const land = path2(topojson.merge(simp, simp.objects.f.geometries));
const borders = path2(topojson.mesh(simp, simp.objects.f, (a, b) => a !== b));
const pt = o => proj([o.lon, o.lat]).map(v => Math.round(v * 10) / 10);
const out = {
  w: W, h: H, land, borders,
  start: pt(START),
  pos: Object.fromEntries(ONSEN.map(o => [o.id, pt(o)])),
};
{ // 近すぎる ピンを おしあう(本当の 場所から 少しだけ ずれる)
  const ids = Object.keys(out.pos), P2 = ids.map(id => out.pos[id].slice()), MIN = 24;
  const orig = P2.map(p => p.slice());
  for (let it = 0; it < 400; it++) {
    let moved = false;
    for (let i = 0; i < P2.length; i++) for (let j = i + 1; j < P2.length; j++) {
      const dx = P2[j][0] - P2[i][0], dy = P2[j][1] - P2[i][1], d = Math.hypot(dx, dy) || 0.01;
      if (d < MIN) { const k = (MIN - d) / 2 / d; P2[i][0] -= dx * k; P2[i][1] -= dy * k; P2[j][0] += dx * k; P2[j][1] += dy * k; moved = true; }
    }
    if (!moved) break;
  }
  ids.forEach((id, i) => { out.pos[id] = P2[i].map(v => Math.round(v * 10) / 10); const m = Math.hypot(P2[i][0] - orig[i][0], P2[i][1] - orig[i][1]); if (m > 3) console.log('ずらした', id, m.toFixed(1)); });
}
fs.writeFileSync(path.join(__dirname, '../src/mapdata.js'), '// tools/build-map.js が作る(手で直さない)\nconst MAP = ' + JSON.stringify(out) + ';\n');
console.log('map', W, H, 'land', land.length, 'borders', borders.length);
