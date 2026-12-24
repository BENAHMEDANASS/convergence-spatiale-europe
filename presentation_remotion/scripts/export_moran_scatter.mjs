// Export compact Moran scatter data (centered z and spatial lag Wz) from the
// real geo files, so the Remotion scatter is 100% vector and data-driven.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', 'public', 'geo');
const panel = JSON.parse(fs.readFileSync(path.join(root, 'panel_years.json'), 'utf8'));
const weights = JSON.parse(fs.readFileSync(path.join(root, 'weights_knn5.json'), 'utf8'));
const lisa = JSON.parse(fs.readFileSync(path.join(root, 'lisa_clusters.json'), 'utf8'));

const ids = Object.keys(panel.regions);
const n = ids.length;

const standardize = (vals) => {
  const mean = vals.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  return vals.map((v) => (v - mean) / sd);
};

const lag = (z) => {
  const out = {};
  ids.forEach((id, i) => {
    const nb = weights.neighbors[id] ?? [];
    out[id] = nb.reduce((a, nid) => a + z[ids.indexOf(nid)], 0) / nb.length;
  });
  return out;
};

// ln PIB/hab. 2021
const lnGdpVals = ids.map((id) => {
  const arr = panel.regions[id].gdp;
  const v = arr[arr.length - 1];
  return Math.log(v);
});
const zGdp = standardize(lnGdpVals);
const wzGdp = lag(zGdp);

// Croissance moyenne 2001–2021 (moyenne par région puis standardisation)
const gVals = ids.map((id) => {
  const arr = panel.regions[id].g.map((v) => (v == null ? 0 : v));
  return arr.reduce((a, b) => a + b, 0) / arr.length;
});
const zG = standardize(gVals);
const wzG = lag(zG);

const I = (z, wzMap) => {
  const zg = Object.fromEntries(ids.map((id, i) => [id, z[i]]));
  let s = 0;
  ids.forEach((id, i) => {
    s += zg[id] * wzMap[id];
  });
  return s / n;
};

const pts = ids.map((id, i) => ({
  id,
  gz: +zGdp[i].toFixed(4),
  gwz: +wzGdp[id].toFixed(4),
  gg: +zG[i].toFixed(4),
  ggwz: +wzG[id].toFixed(4),
  cGdp: lisa.lnGdp2021[id]?.c ?? 'NS',
  cGrowth: lisa.growthMean[id]?.c ?? 'NS',
}));

const payload = {
  n,
  I: { lnGdp: +I(zGdp, wzGdp).toFixed(6), growth: +I(zG, wzG).toFixed(6) },
  points: pts,
};
fs.writeFileSync(path.join(root, 'moran_scatter.json'), JSON.stringify(payload));
const srcOut = path.resolve(import.meta.dirname, '..', 'src', 'moranScatter.ts');
fs.writeFileSync(
  srcOut,
  `// Généré par scripts/export_moran_scatter.mjs — ne pas modifier à la main.\nexport type ScatterPoint = { id: string; gz: number; gwz: number; gg: number; ggwz: number; cGdp: string; cGrowth: string };\nexport const MORAN_SCATTER: { n: number; I: { lnGdp: number; growth: number }; points: ScatterPoint[] } = ${JSON.stringify(payload)};\n`,
);
console.log(payload.I, JSON.stringify(pts.find((p) => p.id === 'LU00')), JSON.stringify(pts.find((p) => p.id === 'IE05')), JSON.stringify(pts.find((p) => p.id === 'RO32')));
