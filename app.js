// Ideology atlas: quiz flow, scoring, matching and drawing.
{
const AX = window.AXES, Q = window.QUESTIONS;
const IDS = window.IDEOLOGIES.map(([name, fam, pos, desc]) => ({ name, fam, desc, p: pos.split(' ').map(v => v === 'x' ? null : +v * 10) }));
const AI = Object.fromEntries(AX.map((a, i) => [a.id, i]));
const KEY = 'ideology-atlas.v1';
const CHOICES = [[1, 'Strongly agree', 2], [0.5, 'Agree', 1], [0, 'Neutral', 0], [-0.5, 'Disagree', -1], [-1, 'Strongly disagree', -2]];
const UNSURE = 0.3;                   // distance used where an ideology has no defined position (0 = same, 1 = opposite)

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n));

let st = { view: 'start', mode: null, order: [], ans: {}, idx: 0 };
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && Array.isArray(o.order) && o.order.every(i => Number.isInteger(i) && i >= 0 && i < Q.length) && o.ans && typeof o.ans === 'object') {
      const ans = {};
      for (const [k, v] of Object.entries(o.ans)) if (+k >= 0 && +k < Q.length && (v === null || CHOICES.some(c => c[0] === v))) ans[k] = v;
      st = { view: ['start', 'quiz', 'results'].includes(o.view) ? o.view : 'start', mode: o.mode === 'full' ? 'full' : 'quick', order: o.order, ans, idx: Math.min(Math.max(0, o.idx | 0), o.order.length) };
    }
  } catch (e) { /* no saved test */ }
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage unavailable */ } };

// ---------- scoring
function scores() {
  const sum = AX.map(() => 0), n = AX.map(() => 0);
  for (const [k, v] of Object.entries(st.ans)) {
    if (v === null) continue;
    const [ax, dir] = Q[k], i = AI[ax];
    sum[i] += v * dir; n[i]++;
  }
  return sum.map((s, i) => n[i] ? s / n[i] * 100 : null);
}
function match(sc, ide) {
  let t = 0, m = 0;
  sc.forEach((u, i) => {
    if (u === null) return;
    const d = ide.p[i] === null ? UNSURE : Math.abs(u - ide.p[i]) / 200;
    t += d * d; m++;
  });
  return m ? Math.round(100 * (1 - Math.sqrt(t / m))) : 0;
}
const ranked = sc => IDS.map(x => ({ ...x, m: match(sc, x) })).sort((a, b) => b.m - a.m || a.name.localeCompare(b.name));

// ---------- map (economy across, civil liberty up)
function drawMap(svg, sc, top) {
  const W = Math.max(280, svg.clientWidth || 600), H = Math.round(W * 0.72), pad = 30;
  const X = v => pad + (v + 100) / 200 * (W - 2 * pad), Y = v => H - pad - (v + 100) / 200 * (H - 2 * pad);
  const pos = x => [x.p[0] ?? 0, x.p[2] ?? 0];
  const topSet = new Set((top || []).map(t => t.name));
  let h = `<line class="ax" x1="${X(0)}" y1="${pad - 8}" x2="${X(0)}" y2="${H - pad + 8}"/><line class="ax" x1="${pad - 8}" y1="${Y(0)}" x2="${W - pad + 8}" y2="${Y(0)}"/>`;
  const r = top || W < 420 ? 3.5 : 5;
  IDS.forEach((x, i) => { if (!topSet.has(x.name)) { const [a, b] = pos(x); h += `<circle class="d" cx="${X(a).toFixed(1)}" cy="${Y(b).toFixed(1)}" r="${r}" data-i="${i}"><title>${esc(x.name)}</title></circle>`; } });
  // Axis names go on top of the dots, with a halo so they stay readable where dots cluster.
  h += `<text class="axl" x="${pad - 8}" y="${Y(0) - 8}">Collective</text><text class="axl" x="${W - pad + 8}" y="${Y(0) - 8}" text-anchor="end">Market</text>
    <text class="axl" x="${X(0) + 8}" y="${pad - 12}">Liberty</text><text class="axl" x="${X(0) + 8}" y="${H - pad + 20}">Order</text>`;
  const boxes = [];
  const place = (x, y, w) => {               // try each side of the dot, then step up and down, until the label is clear
    const pref = x + w + 8 > W ? -1 : 1, fits = bx => bx >= 2 && bx + w <= W - 2;
    for (let k = 0; k < 13; k++) {
      const yy = y + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 14;
      for (const side of [pref, -pref]) {
        const bx = side > 0 ? x + 9 : x - 9 - w;
        if (!fits(bx) || yy < 14 || yy > H - 4) continue;
        if (!boxes.some(b => bx < b[0] + b[2] + 4 && bx + w + 4 > b[0] && yy - 11 < b[1] + 3 && yy + 3 > b[1] - 11)) { boxes.push([bx, yy, w]); return [bx, yy]; }
      }
    }
    return null;                              // no clear spot: leave this one unlabelled (the dot still names itself on tap)
  };
  if (sc) { const ux = X(sc[0] ?? 0), uy = Y(sc[2] ?? 0); boxes.push([ux - 12, uy + 8, 24], [ux - 15, uy + 27, 30]); }
  // Draw every highlighted dot first and keep labels off them, then place the labels.
  const tops = (top || []).map(x => { const [a, b] = pos(x); return { x, cx: X(a), cy: Y(b), w: x.name.length * 6.6 }; });
  tops.forEach(t => { boxes.push([t.cx - 7, t.cy + 5, 14]); h += `<circle class="top" cx="${t.cx.toFixed(1)}" cy="${t.cy.toFixed(1)}" r="6" data-i="${IDS.findIndex(y => y.name === t.x.name)}"><title>${esc(t.x.name)}</title></circle>`; });
  tops.forEach(t => { const at = place(t.cx, t.cy + 4, t.w); if (!at) return; const [lx, ly] = at; h += `<text class="lab" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${esc(t.x.name)}</text>`; });
  if (sc) { const ux = X(sc[0] ?? 0), uy = Y(sc[2] ?? 0); h += `<circle class="you" cx="${ux.toFixed(1)}" cy="${uy.toFixed(1)}" r="10"/><text class="youlab" x="${ux.toFixed(1)}" y="${(uy + 27).toFixed(1)}" text-anchor="middle">You</text>`; }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = h;
  svg._geo = { X, Y, W, pos };
  applyFind(svg);
}

// ---------- find an ideology on a map
const FIND = { map0: '', map1: '' };
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[–-]/g, ' ').trim();
function findHits(q) {
  q = norm(q);
  if (!q) return null;
  const exact = IDS.map((x, i) => i).filter(i => norm(IDS[i].name) === q);
  if (exact.length) return new Set(exact);
  return new Set(IDS.map((x, i) => i).filter(i => norm(IDS[i].name).includes(q) || norm(IDS[i].fam).includes(q)));
}
function applyFind(svg) {
  const tip = svg.closest('.mapbox').querySelector('.maptip'), g = svg._geo;
  if (!tip.dataset.def) tip.dataset.def = tip.textContent;
  svg.querySelectorAll('.hitlab').forEach(n => n.remove());
  const hits = findHits(FIND[svg.id] || '');
  svg.classList.toggle('finding', !!hits);
  svg.querySelectorAll('circle[data-i]').forEach(c => {
    const on = hits && hits.has(+c.dataset.i);
    if (!c.dataset.r) c.dataset.r = c.getAttribute('r');
    c.classList.toggle('hit', !!on);
    c.classList.toggle('dim', !!hits && !on);
    c.setAttribute('r', on ? 8 : c.dataset.r);
    if (on) svg.appendChild(c);                       // draw found dots on top
  });
  if (!hits) { tip.textContent = tip.dataset.def; return; }
  const list = [...hits];
  if (g && list.length <= 8) list.forEach(i => {
    if (svg.querySelector(`circle.top[data-i="${i}"]`)) return;   // already labelled
    const x = IDS[i], [a, b] = g.pos(x), cx = g.X(a), cy = g.Y(b), w = x.name.length * 7;
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('class', 'hitlab');
    t.setAttribute('x', (cx + w + 14 > g.W ? cx - 12 - w : cx + 12).toFixed(1));
    t.setAttribute('y', (cy + 4).toFixed(1));
    t.textContent = x.name;
    svg.appendChild(t);
  });
  tip.textContent = !list.length ? 'No ideology matches that search.'
    : list.length === 1 ? `${IDS[list[0]].name} (${IDS[list[0]].fam}): ${IDS[list[0]].desc}`
    : `${list.length} ideologies match, highlighted on the map. Tap a dot to read about it.`;
}
function setFind(mapId, q) {
  FIND[mapId] = q;
  const inp = document.querySelector(`.mapfind[data-map="${mapId}"]`);
  if (inp && inp.value !== q) inp.value = q;
  applyFind($(mapId));
}
function mapTip(svg, tip, ev) {
  const c = ev.target.closest('circle[data-i]');
  if (!c) return;
  if (FIND[c.closest('svg').id] && !c.classList.contains('hit') && ev.type === 'mouseover') return;
  const x = IDS[+c.dataset.i];
  tip.textContent = `${x.name} (${x.fam}): ${x.desc}`;
}

// ---------- views
function show(view) {
  st.view = view;
  $('start').style.display = view === 'start' ? '' : 'none';
  $('quiz').style.display = view === 'quiz' ? 'block' : 'none';
  $('results').style.display = view === 'results' ? 'block' : 'none';
  save();
  if (view === 'start') renderStart();
  if (view === 'quiz') renderQ();
  if (view === 'results') renderResults();
  window.scrollTo(0, 0);
}
function renderStart() {
  drawMap($('map0'), null, null);
  const left = st.order.length - st.idx;
  $('resume').innerHTML = st.order.length && left > 0 && Object.keys(st.ans).length
    ? `<button class="btn ghost" id="go-resume">Continue your ${st.mode} test (${left} left)</button>` : '';
}
function begin(mode) {
  const pool = Q.map((q, i) => i).filter(i => mode === 'full' || Q[i][3]);
  st = { view: 'quiz', mode, order: shuffle(pool), ans: {}, idx: 0 };
  show('quiz');
}
function renderQ() {
  if (st.idx >= st.order.length) return show('results');
  const qi = st.order[st.idx], cur = st.ans[qi];
  const pct = Math.round(st.idx / st.order.length * 100);
  $('q-fill').style.width = pct + '%';
  $('q-bar').setAttribute('aria-valuenow', pct);
  $('q-count').textContent = `${st.idx + 1} / ${st.order.length}`;
  $('q-num').textContent = `Statement ${st.idx + 1} of ${st.order.length}`;
  $('q-text').textContent = Q[qi][2];
  $('q-ans').innerHTML = CHOICES.map(([v, label, pips], i) => `<button class="ans ${cur === v ? 'sel' : ''}" data-v="${v}"><kbd>${i + 1}</kbd>${label}<span class="pip" aria-hidden="true">${[-2, -1, 0, 1, 2].map(k => `<u class="${(pips > 0 && k > 0 && k <= pips) || (pips < 0 && k < 0 && k >= pips) || (pips === 0 && k === 0) ? 'on' : ''}"></u>`).join('')}</span></button>`).join('');
  $('q-back').style.visibility = st.idx ? 'visible' : 'hidden';
}
function answer(v) {
  st.ans[st.order[st.idx]] = v;
  st.idx++;
  save();
  if (st.idx >= st.order.length) show('results'); else renderQ();
}

let lastRank = [];
function renderResults() {
  const sc = scores(), r = ranked(sc), best = r[0];
  lastRank = r;
  $('r-fam').textContent = best.fam;
  $('r-name').textContent = best.name;
  $('r-pct').textContent = `${best.m}% match`;
  $('r-desc').textContent = best.desc;
  $('r-full').hidden = st.mode === 'full';
  $('r-them').textContent = best.name;
  $('r-them2').textContent = best.name;
  drawMap($('map1'), sc, r.slice(0, 8));
  const row = (x, i, open) => `<li class="m"><span class="rk">${i + 1}</span><b>${esc(x.name)} <span class="muted small">· ${esc(x.fam)}</span></b><span class="pc">${x.m}%</span><span class="mb"><i style="width:${Math.max(0, (x.m - 40) / 60 * 100)}%"></i></span><details ${open ? 'open' : ''}><summary>What is it?</summary><p>${esc(x.desc)}</p></details></li>`;
  $('r-top').innerHTML = r.slice(0, 10).map((x, i) => row(x, i, false)).join('');
  $('r-axes').innerHTML = AX.map((a, i) => {
    const u = sc[i], t = best.p[i];
    if (u === null) return `<div class="axr"><div class="lbl"><b>${a.name}</b><span>No answers</span></div></div>`;
    const lean = Math.abs(u) < 10 ? 'Balanced' : `${Math.abs(u) >= 60 ? 'Strongly ' : ''}${u < 0 ? a.neg : a.pos}`;
    const L = Math.min(50, 50 + u / 2), Wd = Math.abs(u / 2);
    return `<div class="axr"><div class="lbl"><b>${a.name}</b><span>${lean} · ${sign(u)}</span></div>
      <div class="track" title="${esc(a.hint)}"><span class="fill" style="left:${L}%;width:${Wd}%"></span>${t === null ? '' : `<span class="them" style="left:${50 + t / 2}%"></span>`}<span class="me" style="left:${50 + u / 2}%"></span></div>
      <div class="poles"><span>${a.neg}</span><span>${a.pos}</span></div></div>`;
  }).join('');
  const diffs = AX.map((a, i) => ({ a, u: sc[i], t: best.p[i] })).filter(d => d.u !== null && d.t !== null).map(d => ({ ...d, gap: Math.abs(d.u - d.t) })).sort((x, y) => y.gap - x.gap).slice(0, 3).filter(d => d.gap >= 25);
  $('r-diffs').innerHTML = diffs.length ? diffs.map(d => `<p class="diff"><b>${d.a.name}:</b> you are at ${sign(d.u)}, closer to “${d.u > d.t ? d.a.pos : d.a.neg}” than typical ${esc(best.name)} at ${sign(d.t)}.</p>`).join('') : '<p class="diff">You are close to it on every axis.</p>';
  renderAll();
}
function renderAll() {
  const q = $('r-search').value.trim().toLowerCase();
  const list = lastRank.map((x, i) => ({ x, i })).filter(({ x }) => !q || x.name.toLowerCase().includes(q) || x.fam.toLowerCase().includes(q) || x.desc.toLowerCase().includes(q));
  $('r-all').innerHTML = list.length ? list.map(({ x, i }) => `<li class="m"><span class="rk">${i + 1}</span><b>${esc(x.name)} <span class="muted small">· ${esc(x.fam)}</span></b><span class="pc">${x.m}%</span><span class="mb"><i style="width:${Math.max(0, (x.m - 40) / 60 * 100)}%"></i></span><details><summary>What is it?</summary><p>${esc(x.desc)}</p><button class="showmap" data-show="${IDS.findIndex(y => y.name === x.name)}">Show on the map</button></details></li>`).join('') : '<li class="muted" style="padding:12px 0">No ideology matches that search.</li>';
}
function resultText() {
  const sc = scores();
  return `My Ideology atlas results (${st.mode} test)\n\nClosest ideologies:\n${lastRank.slice(0, 5).map((x, i) => `${i + 1}. ${x.name}: ${x.m}%`).join('\n')}\n\nAxes (−100 to +100):\n${AX.map((a, i) => `${a.name}: ${sc[i] === null ? 'no answers' : `${sign(sc[i])} (${a.neg} ↔ ${a.pos})`}`).join('\n')}`;
}

// ---------- events
document.addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (ev.target.closest('svg.map')) { mapTip(null, ev.target.closest('.mapbox').querySelector('.maptip'), ev); return; }
  if (!b) return;
  if (b.dataset.show !== undefined) { setFind('map1', IDS[+b.dataset.show].name); $('map1').closest('.mapbox').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); return; }
  if (b.classList.contains('findclear')) { setFind(b.dataset.map, ''); b.previousElementSibling.focus(); return; }
  if (b.id === 'go-full') return begin('full');
  if (b.id === 'go-quick') return begin('quick');
  if (b.id === 'go-resume') return show('quiz');
  if (b.dataset.v !== undefined) return answer(+b.dataset.v);
  if (b.id === 'q-skip') return answer(null);
  if (b.id === 'q-back') { if (st.idx > 0) { st.idx--; save(); renderQ(); } return; }
  if (b.id === 'q-quit') return show('start');
  if (b.id === 'r-again') { st = { view: 'start', mode: null, order: [], ans: {}, idx: 0 }; return show('start'); }
  if (b.id === 'r-full') {
    const done = new Set(st.order);
    const rest = shuffle(Q.map((q, i) => i).filter(i => !done.has(i)));
    st.mode = 'full'; st.idx = st.order.length; st.order = st.order.concat(rest);
    return show('quiz');
  }
  if (b.id === 'r-copy') {
    const out = $('r-copied');
    Promise.resolve().then(() => navigator.clipboard.writeText(resultText())).then(() => { out.textContent = 'Copied'; }, () => { out.textContent = 'Copy is blocked here: select the results and copy them yourself.'; });
  }
});
document.addEventListener('mouseover', ev => { if (ev.target.matches?.('svg.map circle[data-i]')) mapTip(null, ev.target.closest('.mapbox').querySelector('.maptip'), ev); });
document.addEventListener('keydown', ev => {
  if (st.view !== 'quiz' || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (/^[1-5]$/.test(ev.key)) { ev.preventDefault(); answer(CHOICES[+ev.key - 1][0]); }
  else if (ev.key === 's' || ev.key === 'S') answer(null);
  else if (ev.key === 'Backspace' || ev.key === 'ArrowLeft') { if (st.idx > 0) { ev.preventDefault(); st.idx--; save(); renderQ(); } }
});
$('r-search').addEventListener('input', renderAll);
document.querySelectorAll('.mapfind').forEach(inp => inp.addEventListener('input', () => setFind(inp.dataset.map, inp.value)));
$('ideo-names').innerHTML = IDS.map(x => `<option value="${esc(x.name)}">`).join('');
addEventListener('claude:export', e => e.detail.setRows('#r-all', lastRank.map((x, i) => ({ Rank: i + 1, Ideology: x.name, Family: x.fam, Match: x.m + '%', Description: x.desc }))));
const ro = new ResizeObserver(() => { if (st.view === 'start') drawMap($('map0'), null, null); if (st.view === 'results') drawMap($('map1'), scores(), lastRank.slice(0, 8)); });
ro.observe(document.body);

window.claude?.hot?.snapshot?.(() => st);
const boot = data => { load(); if (data && Array.isArray(data.order)) { try { localStorage.setItem(KEY, JSON.stringify(data)); load(); } catch (e) { /* ignore */ } } show(st.view === 'results' && !Object.keys(st.ans).length ? 'start' : st.view); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? null);
window.__IA = { scores, ranked, IDS, get st() { return st; } };
}
