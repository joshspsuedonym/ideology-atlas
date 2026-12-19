global.window = {}; require(require('path').join(__dirname, '..', 'data.js'));
const AX = window.AXES, Q = window.QUESTIONS, AI = Object.fromEntries(AX.map((a, i) => [a.id, i]));
const IDS = window.IDEOLOGIES.map(([name, fam, pos]) => ({ name, fam, p: pos.split(' ').map(v => v === 'x' ? null : +v * 10) }));
const CH = [1, .5, 0, -.5, -1];
const near = x => CH.reduce((b, c) => Math.abs(c - x) < Math.abs(b - x) ? c : b);
function run(mode, noise, trials) {
  const qs = Q.map((q, i) => i).filter(i => mode === 'full' || Q[i][3]);
  let top1 = 0, top3 = 0, top10 = 0, n = 0;
  for (const ide of IDS) for (let t = 0; t < trials; t++) {
    const sum = AX.map(() => 0), cnt = AX.map(() => 0);
    for (const qi of qs) {
      const [ax, dir] = Q[qi], i = AI[ax], p = ide.p[i];
      if (p === null) continue;                       // no position: skip
      let x = p / 100 * dir + (noise ? (Math.random() * 2 - 1) * noise : 0);
      const a = near(Math.max(-1, Math.min(1, x)));
      sum[i] += a * dir; cnt[i]++;
    }
    const sc = sum.map((s, i) => cnt[i] ? s / cnt[i] * 100 : null);
    const r = IDS.map(x => { let tt = 0, m = 0; sc.forEach((u, i) => { if (u === null) return; const d = x.p[i] === null ? 0.3 : Math.abs(u - x.p[i]) / 200; tt += d * d; m++; }); return { name: x.name, s: 1 - Math.sqrt(tt / m) }; }).sort((a, b) => b.s - a.s);
    const k = r.findIndex(x => x.name === ide.name);
    n++; if (k === 0) top1++; if (k < 3) top3++; if (k < 10) top10++;
  }
  return `${mode} noise=${noise}: top1 ${(top1 / n * 100).toFixed(0)}%  top3 ${(top3 / n * 100).toFixed(0)}%  top10 ${(top10 / n * 100).toFixed(0)}%`;
}
for (const m of ['quick', 'full']) for (const nz of [0, 0.25, 0.5]) console.log(run(m, nz, nz ? 20 : 1));
