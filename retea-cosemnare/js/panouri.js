// cifrele de sus, comunitățile, topurile și tabelul
(() => {
  const X = window.RCX, S = window.RC;
  const camKey = () => S.cam || 'Toți';
  const algRow = (A) => A.find((r) => r.algoritm === X.ALGN[S.alg]);
  const iesField = () => S.cam === 'Deputat' ? 'iesiti_deputati' : S.cam === 'Senator' ? 'iesiti_senatori' : 'iesiti';
  const mark = (el, src, field, where) => { el.dataset.source = src; el.dataset.field = field; if (where) el.dataset.where = where; else delete el.dataset.where; };
  const fill = (el, d, fn) => { el.classList.toggle('dash-skeleton', d.status === 'loading'); if (d.status !== 'ok') { el.textContent = '—'; return; } fn(); };

  dash.draw('k-parl', (el) => { const d = dash.data('pe_camera'); fill(el, d, () => { const r = d.data.find((x) => x.camera === camKey()); mark(el, 'pe_camera', 'parlamentari', 'camera=' + X.enc(camKey())); el.textContent = X.fi(r.parlamentari); }); });
  dash.draw('k-mu', (el) => { const d = dash.data('pe_camera'); fill(el, d, () => { const r = d.data.find((x) => x.camera === camKey()); mark(el, 'pe_camera', 'perechi', 'camera=' + X.enc(camKey())); el.textContent = X.fi(r.perechi); }); });
  dash.draw('k-prop', (el) => { const d = dash.data('rezumat'); fill(el, d, () => { const r = d.data.find((x) => x.indicator === 'Propuneri unice'); el.textContent = r ? X.fi(+r.valoare) : '—'; }); });
  dash.draw('k-com', (el) => { const d = dash.data('algoritmi'); fill(el, d, () => { const r = algRow(d.data); mark(el, 'algoritmi', 'comunitati', 'algoritm=' + X.enc(r.algoritm)); el.textContent = r.comunitati; }); });
  dash.draw('k-ies', (el) => { const d = dash.data('algoritmi'); fill(el, d, () => { const r = algRow(d.data), f = iesField(); mark(el, 'algoritmi', f, 'algoritm=' + X.enc(r.algoritm)); el.textContent = r[f]; }); });

  dash.draw('tk-alg', (el) => { el.textContent = X.ALGN[S.alg]; });
  dash.draw('tk-n', (el) => { const d = dash.data('algoritmi'); if (d.status !== 'ok') { el.textContent = '—'; return; } const r = algRow(d.data); mark(el, 'algoritmi', 'comunitati', 'algoritm=' + X.enc(r.algoritm)); el.textContent = r.comunitati; });
  dash.draw('tk-q', (el) => { const d = dash.data('algoritmi'); if (d.status !== 'ok') { el.textContent = '—'; return; } const r = algRow(d.data); mark(el, 'algoritmi', 'modularitate', 'algoritm=' + X.enc(r.algoritm)); el.textContent = X.ff(2)(+r.modularitate); });
  dash.draw('tk-ies', (el) => { const d = dash.data('algoritmi'); if (d.status !== 'ok') { el.textContent = '—'; return; } const r = algRow(d.data), f = iesField(); mark(el, 'algoritmi', f, 'algoritm=' + X.enc(r.algoritm)); el.textContent = r[f]; });
  dash.draw('tk-cine', (el) => { el.textContent = S.cam === 'Deputat' ? 'deputați' : S.cam === 'Senator' ? 'senatori' : 'parlamentari'; });

  dash.draw('comp', (el) => {
    const d = dash.data('comunitati'); el.replaceChildren(); el.classList.toggle('dash-skeleton', d.status === 'loading');
    if (d.status === 'error') { const p = document.createElement('p'); p.className = 'err'; p.textContent = 'Comunitățile nu s-au putut încărca.'; el.append(p); return; }
    if (d.status !== 'ok') return;
    const f = S.cam === 'Deputat' ? 'deputati' : S.cam === 'Senator' ? 'senatori' : 'membri';
    const rows = d.data.filter((r) => r.algoritm === X.ALGN[S.alg] && +r.membri > 1);
    const mx = d3.max(rows, (r) => +r.membri) || 1;
    for (const r of rows) {
      const row = document.createElement('div'); row.className = 'r';
      const lab = document.createElement('div'); const dot = document.createElement('i'); dot.className = 'dot'; dot.style.background = X.ccol(r.comunitate); dot.style.marginRight = '6px';
      const c = document.createElement('b'); c.textContent = r.comunitate; mark(c, 'comunitati', 'comunitate', 'cheie=' + X.enc(r.cheie));
      const e = document.createElement('span'); e.textContent = ' · ' + r.eticheta; mark(e, 'comunitati', 'eticheta', 'cheie=' + X.enc(r.cheie));
      lab.append(dot, c, e);
      const bar = document.createElement('div'); bar.className = 'bar'; bar.style.width = (100 * (+r.membri) / mx) + '%';
      bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', r.comunitate + ': ' + X.ORDER.filter((p) => +r[p] > 0).map((p) => p + ' ' + r[p]).join(', '));
      for (const p of X.ORDER) { const v = +r[p]; if (!v) continue; const i = document.createElement('i'); i.style.width = (100 * v / (+r.membri)) + '%'; i.style.background = X.PCOL[p]; i.title = p + ': ' + v; bar.append(i); }
      const n = document.createElement('span'); n.className = 'n'; n.textContent = X.fi(+r[f]); mark(n, 'comunitati', f, 'cheie=' + X.enc(r.cheie));
      row.append(lab, bar, n); el.append(row);
    }
  });

  dash.draw('legenda-partide', (el) => { el.replaceChildren(); for (const p of X.ORDER) { const s = document.createElement('span'), d = document.createElement('i'); d.className = 'dot'; d.style.background = X.PCOL[p]; s.append(d, p); el.append(s); } });

  const BIG = ['AUR', 'PNL', 'PSD', 'USR', 'UDMR'];
  function renderTop(el, f, keep) {
    const d = dash.data('parlamentari'); el.replaceChildren(); el.classList.toggle('dash-skeleton', d.status === 'loading');
    if (d.status === 'error') { const li = document.createElement('li'); li.className = 'err'; li.textContent = 'Datele nu s-au putut încărca.'; el.append(li); return; }
    if (d.status !== 'ok') return;
    const fmt = X.fmt(f);
    const rows = d.data.filter((r) => X.inCam(r) && keep(r)).sort((a, b) => (+b[f]) - (+a[f]) || a.parlamentar.localeCompare(b.parlamentar, 'ro')).slice(0, 10);
    if (!rows.length) { const li = document.createElement('li'); li.className = 'mut'; li.textContent = 'Niciun parlamentar în această selecție.'; el.append(li); return; }
    rows.forEach((r, j) => {
      const li = document.createElement('li'); li.className = 'pick';
      const n = document.createElement('span'); n.className = 'mut'; n.textContent = j + 1;
      const dot = document.createElement('i'); dot.className = 'dot'; dot.style.background = X.PCOL[r.partid] || '#888';
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.parlamentar; mark(nm, 'parlamentari', 'parlamentar', 'id=' + X.enc(r.id));
      const v = document.createElement('span'); v.className = 'v'; v.textContent = fmt(+r[f]); mark(v, 'parlamentari', f, 'id=' + X.enc(r.id));
      li.append(n, dot, nm, v); li.title = r.partid + ' · ' + r.camera;
      li.addEventListener('click', () => { if (X.focus) { X.focus(+r.id); const s = document.getElementById('retea'); if (s) s.scrollIntoView({behavior: 'smooth', block: 'start'}); } });
      el.append(li);
    });
  }
  dash.draw('top', (el) => renderTop(el, el.dataset.metric, () => true));
  dash.draw('topp', (el) => { const g = el.dataset.grup; renderTop(el, S.metp || 'propuneri', (r) => g === 'rest' ? !BIG.includes(r.partid) : r.partid === g); });
  dash.draw('tp-met', (el) => { el.textContent = X.MET[S.metp || 'propuneri']; });

  dash.draw('iesiti', (tb) => {
    const d = dash.data('iesiti'); tb.replaceChildren();
    const msg = (t, cls) => { const tr = document.createElement('tr'), td = document.createElement('td'); td.colSpan = 7; td.textContent = t; if (cls) td.className = cls; tr.append(td); tb.append(tr); };
    if (d.status === 'error') { msg('Datele nu s-au putut încărca.', 'err'); return; }
    if (d.status !== 'ok') { msg('—'); return; }
    const rows = d.data.filter((r) => r.algoritm === X.ALGN[S.alg] && X.inCam(r)).sort((a, b) => a.partid.localeCompare(b.partid, 'ro') || a.parlamentar.localeCompare(b.parlamentar, 'ro'));
    if (!rows.length) { msg('Niciun parlamentar din această selecție nu iese din comunitatea partidului.', 'mut'); return; }
    for (const r of rows) {
      const tr = document.createElement('tr'); tr.dataset.key = X.enc(r.cheie); tr.className = 'pick'; tr.style.cursor = 'pointer';
      for (const [f, n] of [['parlamentar'], ['partid'], ['camera'], ['comunitatea_lui'], ['comunitatea_partidului'], ['propuneri', 1], ['vecini', 1]]) {
        const td = document.createElement('td'); if (n) td.className = 'n'; td.textContent = n ? X.fi(r[f]) : r[f]; tr.append(td); }
      tr.addEventListener('click', () => { if (X.focus) { X.focus(+r.id); const s = document.getElementById('retea'); if (s) s.scrollIntoView({behavior: 'smooth', block: 'start'}); } });
      tb.append(tr);
    }
  });
})();
