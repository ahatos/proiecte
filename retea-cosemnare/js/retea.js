// diagrama de rețea: nucleu în centru, benzi k în jur
(() => {
  const X = window.RCX, S = window.RC;
  const GAP = 34, RMIN = 1.4, RMX = 15, EXA = 4.2;
  const rad = (t) => RMIN + (RMX - RMIN) * (Math.exp(EXA * t) - 1) / (Math.exp(EXA) - 1);

  function build(P, M) {
    const nodes = P.map((r) => ({id: +r.id, r0: r, p: r.partid, c: r.camera, k: +r.kcore, dc: +r.centralitate_grad})).sort((a, b) => a.id - b.id);
    const byId = new Map(nodes.map((d, i) => [d.id, i]));
    const E = new Int32Array(M.length * 3);
    M.forEach((m, j) => { E[3 * j] = byId.get(+m.a); E[3 * j + 1] = byId.get(+m.b); E[3 * j + 2] = +m.co_semnari; });
    const kmax = d3.max(nodes, (d) => d.k), dmx = d3.max(nodes, (d) => d.dc) || 1;
    nodes.forEach((d, i) => { d.i = i; d.z = X.band(d.k, kmax); d.r = rad(d.dc / dmx); });
    const adj = nodes.map(() => new Set());
    const nbr = nodes.map(() => []);
    for (let j = 0; j < E.length; j += 3) { adj[E[j]].add(E[j + 1]); adj[E[j + 1]].add(E[j]); nbr[E[j]].push([E[j + 1], E[j + 2]]); nbr[E[j + 1]].push([E[j], E[j + 2]]); }
    const RC0 = Math.sqrt(nodes.filter((d) => d.z === 'n').reduce((a, d) => a + (d.r + 1.6) ** 2, 0)) * 1.3;
    const BAND = {n: [0, RC0]}; let r0 = RC0;
    for (const [z] of X.BANDS.slice(1)) {
      const v = nodes.filter((d) => d.z === z); if (!v.length) { BAND[z] = [r0, r0]; continue; }
      const rin = r0 + GAP, need = v.reduce((a, d) => a + (2 * d.r + 4) ** 2, 0) / (2 * Math.PI * rin) * 1.6;
      BAND[z] = [rin, rin + Math.max(28, need + 2 * d3.max(v, (d) => d.r))]; r0 = BAND[z][1];
    }
    const seen = new Map();
    nbr.forEach((l, i) => { l.sort((a, b) => b[1] - a[1]); for (const [j, w] of l.slice(0, 12)) { const key = i < j ? i * 1000 + j : j * 1000 + i; if (!seen.has(key)) seen.set(key, {s: i, t: j, w}); } });
    const L = [...seen.values()], lm = Math.log1p(d3.max(L, (l) => l.w) || 1); L.forEach((l) => l.f = Math.log1p(l.w) / lm);
    return {nodes, E, adj, nbr, BAND, RC0, ROUT: r0, kmax, L};
  }

  function wall(G) { let ns; const f = () => { for (const d of ns) { const r = Math.hypot(d.x, d.y) || 1e-6, [a, b] = G.BAND[d.z]; let t = null;
    if (a > 0 && r < a + d.r) t = a + d.r; else if (r > b - d.r) t = Math.max(a + d.r, b - d.r);
    if (t != null) { const s = t / r; d.x *= s; d.y *= s; const ur = (d.vx * d.x + d.vy * d.y) / (t * t); d.vx -= ur * d.x; d.vy -= ur * d.y; } } }; f.initialize = (n) => ns = n; return f; }

  function layout(G, onTick, onEnd) {
    const core = G.nodes.filter((d) => d.z === 'n'), ci = new Set(core.map((d) => d.i));
    const lk = (arr) => arr.map((l) => ({source: l.s, target: l.t, f: l.f, w: l.w}));
    const dist = (l) => l.source.r + l.target.r + 10 + 22 * (1 - l.f), str = (l) => 0.04 + 0.5 * l.f * l.f;
    core.forEach((d) => { d.fx = d.fy = null; const a = Math.random() * 2 * Math.PI, r = Math.sqrt(Math.random()) * G.RC0; d.x = r * Math.cos(a); d.y = r * Math.sin(a); d.vx = d.vy = 0; });
    const s1 = d3.forceSimulation(core).stop()
      .force('link', d3.forceLink(lk(G.L.filter((l) => ci.has(l.s) && ci.has(l.t)))).id((d) => d.i).distance(dist).strength(str))
      .force('ch', d3.forceManyBody().strength(-14).distanceMax(220)).force('x', d3.forceX(0).strength(0.02)).force('y', d3.forceY(0).strength(0.02))
      .force('col', d3.forceCollide((d) => d.r + 1).iterations(2));
    for (let i = 0; i < 300; i++) s1.tick();
    const cx = d3.mean(core, (d) => d.x), cy = d3.mean(core, (d) => d.y);
    const q = d3.quantile(core.map((d) => Math.hypot(d.x - cx, d.y - cy)).sort(d3.ascending), 0.99) || 1, sc = G.RC0 * 0.94 / q;
    core.forEach((d) => { d.x = (d.x - cx) * sc; d.y = (d.y - cy) * sc; });
    const s2 = d3.forceSimulation(core).stop().force('col', d3.forceCollide((d) => d.r + 1).iterations(3)).force('w', wall(G));
    for (let i = 0; i < 80; i++) s2.tick();
    core.forEach((d) => { d.fx = d.x; d.fy = d.y; });
    const per = G.nodes.filter((d) => d.z !== 'n');
    per.forEach((d) => { let sx = 0, sy = 0; for (const [o, w] of G.nbr[d.i]) if (ci.has(o)) { sx += G.nodes[o].x * w; sy += G.nodes[o].y * w; }
      const an = (sx || sy) ? Math.atan2(sy, sx) : Math.random() * 2 * Math.PI, [a, b] = G.BAND[d.z], r = (a + b) / 2;
      d.x = r * Math.cos(an + (Math.random() - 0.5) * 0.2); d.y = r * Math.sin(an + (Math.random() - 0.5) * 0.2); d.vx = d.vy = 0; });
    return d3.forceSimulation(G.nodes)
      .force('link', d3.forceLink(lk(G.L.filter((l) => !(ci.has(l.s) && ci.has(l.t))))).id((d) => d.i).distance(dist).strength((l) => 0.6 * str(l)))
      .force('ch', d3.forceManyBody().strength((d) => d.z === 'n' ? 0 : -12).distanceMax(160))
      .force('col', d3.forceCollide((d) => d.r + 1).iterations(2)).force('w', wall(G))
      .alphaDecay(0.02).velocityDecay(0.4).on('tick', onTick).on('end', onEnd);
  }

  const colOf = (d) => S.col === 'partid' ? (X.PCOL[d.p] || '#888') : S.col === 'com' ? X.ccol(d.r0['com_' + S.alg]) : X.BANDS.find((b) => b[0] === d.z)[2];

  dash.draw('retea', {
    mount(el) {
      const cv = document.createElement('canvas'), tip = document.createElement('div'), fit = document.createElement('button');
      tip.className = 'tip'; fit.className = 'btn fitb'; fit.type = 'button'; fit.textContent = '⤢ Încadrează';
      el.append(cv, tip, fit);
      const m = {cv, tip, fit, ctx: cv.getContext('2d'), tr: d3.zoomIdentity, G: null, sim: null, hov: null, W: 0, H: 0, fitted: false};
      m.zoom = d3.zoom().scaleExtent([0.15, 10]).on('zoom', (e) => { m.tr = e.transform; paint(m); });
      d3.select(cv).call(m.zoom).on('dblclick.zoom', null);
      m.doFit = () => { if (!m.G) return; const R = m.G.ROUT + 16, k = Math.max(0.15, (Math.min(m.W, m.H) / 2 - 18) / R); d3.select(cv).transition().duration(500).call(m.zoom.transform, d3.zoomIdentity.scale(k)); };
      fit.addEventListener('click', m.doFit);
      const pick = (ev) => { if (!m.G) return null; const [mx, my] = d3.pointer(ev, cv), x = (mx - m.W / 2 - m.tr.x) / m.tr.k, y = (my - m.H / 2 - m.tr.y) / m.tr.k; let best = null, bd = Infinity;
        for (const d of m.G.nodes) { if (!X.inCam(d.r0)) continue; const dd = (d.x - x) ** 2 + (d.y - y) ** 2, lim = (Math.max(d.r, 2.2 / m.tr.k) + 4 / m.tr.k) ** 2; if (dd < lim && dd < bd) { bd = dd; best = d; } } return best; };
      cv.addEventListener('pointermove', (ev) => { const d = pick(ev); if (d !== m.hov) { m.hov = d; cv.style.cursor = d ? 'pointer' : 'grab'; paint(m); }
        if (d) { const [px, py] = d3.pointer(ev, el); tip.style.display = 'block'; tip.style.left = Math.min(px + 12, m.W - 250) + 'px'; tip.style.top = Math.min(py + 12, m.H - 90) + 'px';
          tip.replaceChildren(); const b = document.createElement('b'); b.textContent = d.r0.parlamentar; tip.append(b, document.createElement('br'),
            d.p + ' · ' + (d.c === 'Senator' ? 'senator' : 'deputat'), document.createElement('br'), 'Comunitate ' + d.r0['com_' + S.alg] + ' · k ' + d.k, document.createElement('br'),
            'grad ' + X.ff(3)(d.dc) + ' · ' + X.fi(+d.r0.propuneri) + ' propuneri'); } else tip.style.display = 'none'; });
      cv.addEventListener('pointerleave', () => { m.hov = null; tip.style.display = 'none'; paint(m); });
      cv.addEventListener('click', (ev) => { const d = pick(ev); S.sel = d ? d.id : null; paint(m); dash.draw('profil'); });
      window.RCX.focus = (id) => { if (!m.G) return; const d = m.G.nodes.find((n) => n.id === id); if (!d) return; S.sel = id; const k = Math.max(m.tr.k, 1.4);
        d3.select(cv).transition().duration(600).call(m.zoom.transform, d3.zoomIdentity.translate(-d.x * k, -d.y * k).scale(k)); dash.draw('profil'); };
      return m;
    },
    update(el, m) {
      const P = dash.data('parlamentari'), M = dash.data('muchii');
      const b = el.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      m.W = b.width; m.H = b.height; m.cv.width = Math.round(m.W * dpr); m.cv.height = Math.round(m.H * dpr); m.dpr = dpr;
      const cs = getComputedStyle(el); m.BG = cs.backgroundColor; m.INK = cs.color;
      m.dark = (() => { const c = d3.color(m.BG); return c ? (c.r + c.g + c.b) / 3 < 110 : false; })();
      el.classList.toggle('dash-skeleton', P.status === 'loading' || M.status === 'loading');
      if (P.status === 'error' || M.status === 'error') { m.msg = 'Datele rețelei nu s-au putut încărca.'; paint(m); return; }
      if (P.status !== 'ok' || M.status !== 'ok') { paint(m); return; }
      if (!m.G) {
        m.G = build(P.data, M.data);
        m.tr = d3.zoomIdentity.scale(Math.max(0.15, (Math.min(m.W, m.H) / 2 - 18) / (m.G.ROUT + 16)));
        d3.select(m.cv).call(m.zoom.transform, m.tr);
        m.sim = layout(m.G, () => paint(m), () => { if (!m.fitted) { m.fitted = true; m.doFit(); } });
      }
      paint(m);
    },
    unmount(el, m) { if (m && m.sim) m.sim.stop(); }
  });

  function paint(m) {
    const {ctx, W, H, dpr} = m; if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (!m.G) { if (m.msg) { ctx.fillStyle = m.INK; ctx.font = '14px sans-serif'; ctx.fillText(m.msg, 16, 28); } return; }
    const G = m.G, k = m.tr.k, dark = m.dark;
    ctx.translate(W / 2 + m.tr.x, H / 2 + m.tr.y); ctx.scale(k, k);
    // benzile
    for (const [z, , c] of X.BANDS) { const [a, b] = G.BAND[z]; if (b <= a) continue;
      ctx.beginPath(); ctx.arc(0, 0, b, 0, 2 * Math.PI); if (a > 0) { ctx.moveTo(a, 0); ctx.arc(0, 0, a, 0, 2 * Math.PI, true); }
      ctx.globalAlpha = dark ? 0.12 : 0.07; ctx.fillStyle = c; ctx.fill('evenodd');
      ctx.globalAlpha = 0.5; ctx.strokeStyle = c; ctx.lineWidth = 1 / k; ctx.setLineDash([4 / k, 5 / k]);
      ctx.beginPath(); ctx.arc(0, 0, b, 0, 2 * Math.PI); ctx.stroke(); if (a > 0) { ctx.beginPath(); ctx.arc(0, 0, a, 0, 2 * Math.PI); ctx.stroke(); }
      ctx.setLineDash([]); ctx.globalAlpha = 1; }
    const vis = G.nodes.map((d) => X.inCam(d.r0)), sel = S.sel != null ? G.nodes.find((d) => d.id === S.sel) : null, selOk = sel && vis[sel.i] ? sel : null;
    // muchiile, grupate pe opacitate
    const grey = dark ? '#b9c3c5' : '#4f585e', B = new Map();
    for (let j = 0; j < G.E.length; j += 3) { const a = G.E[j], b = G.E[j + 1], w = G.E[j + 2]; if (!vis[a] || !vis[b]) continue;
      if (selOk && a !== selOk.i && b !== selOk.i) continue;
      const q = Math.min(4, Math.floor(Math.min(1, Math.log(w) / Math.log(120)) * 5));
      const c = selOk ? colOf(G.nodes[a === selOk.i ? b : a]) : grey, key = c + '|' + q; let arr = B.get(key); if (!arr) B.set(key, arr = []); arr.push(a, b); }
    const base = selOk ? 0.3 : 0.02;
    for (const [key, arr] of B) { const [c, qs] = key.split('|'), q = +qs; ctx.strokeStyle = c; ctx.globalAlpha = Math.min(1, base * (1 + q * (selOk ? 0.8 : 1.6)));
      ctx.lineWidth = (0.35 + q * 0.35) / Math.sqrt(k) * (selOk ? 1.6 : 1); ctx.beginPath();
      for (let j = 0; j < arr.length; j += 2) { const A = G.nodes[arr[j]], Bn = G.nodes[arr[j + 1]]; ctx.moveTo(A.x, A.y); ctx.lineTo(Bn.x, Bn.y); } ctx.stroke(); }
    ctx.globalAlpha = 1;
    const nb = selOk ? G.adj[selOk.i] : null;
    for (const d of G.nodes) { if (!vis[d.i]) continue; const dim = selOk && d !== selOk && !nb.has(d.i);
      ctx.globalAlpha = dim ? 0.15 : 1; ctx.beginPath(); ctx.arc(d.x, d.y, Math.max(d.r, 2.2 / k), 0, 2 * Math.PI);
      if (G.adj[d.i].size === 0) { ctx.lineWidth = 1.4 / k; ctx.strokeStyle = colOf(d); ctx.stroke(); continue; }
      ctx.fillStyle = colOf(d); ctx.fill(); const hi = d === selOk || d === m.hov; ctx.lineWidth = (hi ? 2.4 : 0.7) / k; ctx.strokeStyle = hi ? m.INK : m.BG; ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.textBaseline = 'middle';
    const lab = []; if (k > 2.4) G.nodes.forEach((d) => { if (vis[d.i]) lab.push(d); }); if (selOk) lab.push(selOk); if (m.hov && !lab.includes(m.hov)) lab.push(m.hov);
    ctx.font = (11 / k) + 'px sans-serif';
    for (const d of lab) { const p = d.r0.parlamentar.split(' '), t = p[0] + ' ' + (p[1] || '').split('-')[0], x = d.x + Math.max(d.r, 2.2 / k) + 2.5 / k;
      ctx.lineWidth = 3 / k; ctx.strokeStyle = m.BG; ctx.strokeText(t, x, d.y); ctx.fillStyle = m.INK; ctx.fillText(t, x, d.y); }
    ctx.font = '600 ' + (12 / k) + 'px sans-serif'; ctx.textAlign = 'center';
    for (const [z, name, c] of X.BANDS) { const [a, b] = G.BAND[z]; if (b <= a) continue; if (z !== 'n' && W < 600 && (b - a + GAP) * k < 26) continue;
      const t = z === 'n' ? name + ' (k = ' + G.kmax + ')' : name, y = z === 'n' ? -b - GAP / 2 : -(a + b) / 2;
      ctx.lineWidth = 4 / k; ctx.strokeStyle = m.BG; ctx.strokeText(t, 0, y); ctx.fillStyle = c; ctx.fillText(t, 0, y); }
    ctx.textAlign = 'start';
    // legenda mărimii, în coordonate de ecran
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dmx = d3.max(G.nodes, (d) => d.dc) || 1, it = [0.25, 0.5, 0.75, 0.9].filter((v) => v <= dmx).map((v) => ({v, r: Math.max(2.4, rad(v / dmx) * k)}));
    const gap = Math.max(38, 2 * d3.max(it, (o) => o.r) + 10), y0 = H - 30 - d3.max(it, (o) => o.r);
    ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    it.forEach((o, j) => { const x = W - 12 - gap / 2 - (it.length - 1 - j) * gap; ctx.beginPath(); ctx.arc(x, y0, o.r, 0, 2 * Math.PI); ctx.globalAlpha = 0.8; ctx.fillStyle = dark ? '#9aa6a8' : '#8a949a'; ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = m.INK; ctx.fillText(String(o.v).replace('.', ','), x, H - 12); });
    ctx.textAlign = 'end'; ctx.fillText('centralitate de grad', W - 12, y0 - d3.max(it, (o) => o.r) - 8); ctx.textAlign = 'start';
  }

  dash.draw('legenda', (el) => {
    const P = dash.data('parlamentari'); el.replaceChildren();
    const add = (c, t) => { const s = document.createElement('span'), d = document.createElement('i'); d.className = 'dot'; d.style.background = c; s.append(d, t); el.append(s); };
    if (S.col === 'partid') X.ORDER.forEach((p) => add(X.PCOL[p], p));
    else if (S.col === 'banda') X.BANDS.forEach(([, n, c]) => add(c, n));
    else if (P.status === 'ok') { const seen = new Map(); for (const r of P.data) seen.set(r['com_' + S.alg], r['eticheta_' + S.alg]);
      [...seen.entries()].sort((a, b) => parseInt(a[0].slice(1)) - parseInt(b[0].slice(1))).forEach(([c, l]) => add(X.ccol(c), c + ' · ' + l)); }
  });

  dash.draw('profil', (el) => {
    const P = dash.data('parlamentari'), M = dash.data('muchii'); el.replaceChildren();
    el.classList.toggle('dash-skeleton', P.status === 'loading');
    const t = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
    if (P.status !== 'ok') { el.append(t('p', P.status === 'error' ? 'Datele nu s-au putut încărca.' : '—', P.status === 'error' ? 'err' : 'mut')); return; }
    const r = S.sel != null ? P.data.find((x) => +x.id === S.sel) : null;
    if (!r || !X.inCam(r)) { el.append(t('h3', 'Profil de co-semnare'), t('p', 'Apasă pe un nod din rețea sau pe un nume din topuri.', 'mut')); return; }
    const w = 'id=' + X.enc(r.id), mk = (e, f) => { e.dataset.source = 'parlamentari'; e.dataset.field = f; e.dataset.where = w; return e; };
    const h = t('h3'); h.append(mk(t('span', r.parlamentar), 'parlamentar')); el.append(h);
    const sub = t('p', null, 'mut'); const dot = t('i', null, 'dot'); dot.style.background = X.PCOL[r.partid] || '#888'; dot.style.marginRight = '6px';
    sub.append(dot, mk(t('span', r.partid), 'partid'), ' · ', mk(t('span', r.camera), 'camera')); el.append(sub);
    const cm = t('p', null, 'mut'); const cd = t('i', null, 'dot'); cd.style.background = X.ccol(r['com_' + S.alg]); cd.style.marginRight = '6px';
    cm.append(cd, X.ALGN[S.alg] + ': ', mk(t('span', r['com_' + S.alg]), 'com_' + S.alg), ' · ', mk(t('span', r['eticheta_' + S.alg]), 'eticheta_' + S.alg));
    if (r['iese_' + S.alg] === 'Da') cm.append(t('span', ' — în afara comunității partidului'));
    el.append(cm);
    const figs = t('div', null, 'figs');
    for (const [f, lab, fmt] of [['propuneri', 'propuneri co-semnate', X.fi], ['prim_semnatar', 'ca prim semnatar al expunerii', X.fi], ['vecini', 'parteneri distincți', X.fi], ['centralitate_grad', 'centralitate de grad', X.ff(3)], ['closeness', 'closeness ponderat', X.ff(2)], ['eigenvector', 'eigenvector ponderat', X.ff(4)], ['betweenness', 'betweenness ponderat', X.ff(4)], ['kcore', 'k-core', X.fi], ['strength', 'co-semnări în total', X.fi]]) {
      const c = t('div'); c.append(mk(t('b', fmt(+r[f])), f), t('span', lab, 'mut')); figs.append(c); }
    el.append(figs);
    if (M.status !== 'ok') return;
    const id = String(r.id), part = M.data.filter((m) => m.a === id || m.b === id).sort((a, b) => b.co_semnari - a.co_semnari).slice(0, 10);
    const byId = new Map(P.data.map((x) => [x.id, x]));
    el.append(t('h3', 'Cu cine semnează cel mai des'));
    const ol = t('ol');
    for (const m of part) { const o = byId.get(m.a === id ? m.b : m.a); if (!o) continue; const li = t('li', null, 'pick'); const d = t('i', null, 'dot'); d.style.background = X.PCOL[o.partid] || '#888';
      const v = t('span', X.fi(+m.co_semnari), 'v'); v.dataset.source = 'muchii'; v.dataset.field = 'co_semnari'; v.dataset.where = 'a=' + X.enc(m.a) + '&b=' + X.enc(m.b);
      li.append(d, t('span', o.parlamentar, 'nm'), v); li.addEventListener('click', () => X.focus && X.focus(+o.id)); ol.append(li); }
    el.append(ol);
  });
})();
