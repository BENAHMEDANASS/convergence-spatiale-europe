import fs from 'node:fs';
const read = (p) => JSON.parse(fs.readFileSync(new URL(`../public/geo/${p}`, import.meta.url), 'utf8'));
const gj = read('nuts2.geojson');
const panel = read('panel_years.json');
const w = read('weights_knn5.json');
const lisa = read('lisa_clusters.json');
const name = Object.fromEntries(gj.features.map((f) => [f.properties.NUTS_ID, f.properties.NUTS_NAME]));
const years = panel.years;
const i01 = years.indexOf(2001);
const i21 = years.indexOf(2021);
const info = (g) => {
  const r = panel.regions[g];
  const meanG = (r.g.reduce((a, b) => a + b, 0) / r.g.length) * 100;
  const meanGdp = r.gdp.reduce((a, b) => a + b, 0) / r.gdp.length;
  return {
    geo: g,
    name: name[g],
    gdp01: r.gdp[i01],
    gdp21: r.gdp[i21],
    ratio: +(r.gdp[i21] / r.gdp[i01]).toFixed(2),
    meanG: +meanG.toFixed(2),
    meanGdp: Math.round(meanGdp),
    lisaLn: lisa.lnGdp2021[g],
    lisaGr: lisa.growthMean[g],
    neighbors: w.neighbors[g],
  };
};
for (const g of ['LU00', 'IE05', 'IE06', 'IE04', 'RO32', 'LT01', 'BG31', 'DE21', 'NL32', 'DE11', 'DK04', 'FR10', 'PL91', 'SK01', 'CZ01']) {
  console.log(JSON.stringify(info(g)));
}
console.log('--- 2021 extremes');
const all = Object.keys(panel.regions).map(info);
console.log(all.sort((a, b) => b.gdp21 - a.gdp21).slice(0, 8));
console.log(all.sort((a, b) => a.gdp21 - b.gdp21).slice(0, 5));
console.log('--- top mean growth');
console.log(all.sort((a, b) => b.meanG - a.meanG).slice(0, 8));
console.log('--- HH clusters with neighbors all HH or mostly');
for (const r of all.filter((x) => x.lisaLn?.c === 'HH')) {
  const nb = r.neighbors.map((g) => lisa.lnGdp2021[g]?.c);
  const hh = nb.filter((c) => c === 'HH').length;
  if (hh >= 3) console.log(r.geo, r.name, 'HH neighbors', hh, nb.join(','));
}
console.log('--- LL clusters with neighbors all LL');
for (const r of all.filter((x) => x.lisaLn?.c === 'LL')) {
  const nb = r.neighbors.map((g) => lisa.lnGdp2021[g]?.c);
  const ll = nb.filter((c) => c === 'LL').length;
  if (ll >= 4) console.log(r.geo, r.name, 'LL neighbors', ll, nb.join(','));
}
console.log('--- IE05 neighbors', info('IE05').neighbors.map((g) => info(g)));
console.log('--- LU00 neighbors', info('LU00').neighbors.map((g) => info(g)));
console.log('--- RO32 neighbors', info('RO32').neighbors.map((g) => info(g)));
console.log('centroids', panel.centroids.LU00, panel.centroids.IE05, panel.centroids.RO32, panel.centroids.DE21, panel.centroids.NL32);
console.log('counts', gj.features.length, w.edges.length, Object.keys(lisa.lnGdp2021).length, Object.keys(panel.regions).length);
