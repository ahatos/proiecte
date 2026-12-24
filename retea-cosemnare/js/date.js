// stare comună, culori și calcule
window.RC = window.RC || {cam: '', alg: 'louvain', col: 'partid', sel: null, metp: 'propuneri'};
window.RCX = {
  ORDER: ['PSD', 'PNL', 'USR', 'UDMR', 'Minorități', 'AUR', 'SOS RO', 'POT/UPR', 'Neafiliați'],
  PCOL: {'PSD': '#d62728', 'PNL': '#d4a000', 'USR': '#1f6fd1', 'UDMR': '#2e9e4f', 'Minorități': '#d6609c', 'AUR': '#8a5a30', 'SOS RO': '#8e5bb8', 'POT/UPR': '#159aa8', 'Neafiliați': '#8a8a8a'},
  CCOL: ['#4e79a7', '#f28e2b', '#59a14f', '#e15759', '#76b7b2', '#edc948', '#b07aa1', '#9c755f', '#bab0ac', '#ff9da7'],
  BANDS: [['n', 'Nucleu', '#0b8a8f'], ['s1', 'Semi-periferie I (k ≥ 270)', '#5b9a3c'], ['s2', 'Semi-periferie II (k 250–269)', '#d08f10'], ['p1', 'Periferie I (k 150–249)', '#e0662a'], ['p2', 'Periferie II (k < 150)', '#b0302b']],
  ALGN: {louvain: 'Louvain', greedy: 'Greedy modularity', lp: 'Label propagation'},
  enc: (v) => String(v).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D'),
  fi: d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['', '']}).format(',d'),
  ff: (d) => d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['', '']}).format(',.' + d + 'f'),
  band: (k, kmax) => k >= kmax ? 'n' : k >= 270 ? 's1' : k >= 250 ? 's2' : k >= 150 ? 'p1' : 'p2',
  ccol: (c) => window.RCX.CCOL[(parseInt(String(c).slice(1), 10) - 1) % 10],
  inCam: (r) => !window.RC.cam || r.camera === window.RC.cam,
  ALL: ['k-parl', 'k-mu', 'k-prop', 'k-com', 'k-ies', 'tk-alg', 'tk-n', 'tk-q', 'tk-ies', 'tk-cine', 'retea', 'legenda', 'profil', 'comp', 'legenda-partide', 'top', 'topp', 'tp-met', 'iesiti'],
  MET: {propuneri: 'propuneri co-semnate', prim_semnatar: 'numărul de propuneri ca prim semnatar al expunerii', centralitate_grad: 'centralitatea de grad', closeness: 'closeness ponderat', eigenvector: 'eigenvector ponderat', betweenness: 'betweenness ponderat'},
  fmt: (f) => f === 'centralitate_grad' ? window.RCX.ff(3) : f === 'closeness' ? window.RCX.ff(2) : f === 'eigenvector' || f === 'betweenness' ? window.RCX.ff(4) : window.RCX.fi
};

dash.calc('iesiti', {
  inputs: ['parlamentari'],
  title: 'Parlamentari în afara comunității partidului',
  description: 'Pentru fiecare algoritm, parlamentarii a căror comunitate diferă de comunitatea în care se află majoritatea partidului lor.',
  fn: (parlamentari) => {
    const out = [];
    for (const [a, nume] of [['louvain', 'Louvain'], ['greedy', 'Greedy modularity'], ['lp', 'Label propagation']]) {
      for (const r of parlamentari) {
        if (r['iese_' + a] !== 'Da') continue;
        out.push({
          cheie: a + '-' + r.id, algoritm: nume, id: r.id, parlamentar: r.parlamentar, partid: r.partid, camera: r.camera,
          comunitatea_lui: r['com_' + a] + ' · ' + r['eticheta_' + a],
          comunitatea_partidului: r['com_partid_' + a] + ' · ' + r['eticheta_partid_' + a],
          propuneri: +r.propuneri, vecini: +r.vecini
        });
      }
    }
    return out;
  }
});

dash.calc('pe_camera', {
  inputs: ['parlamentari', 'muchii'],
  title: 'Parlamentari și perechi, pe cameră',
  description: 'Câți parlamentari și câte perechi care au co-semnat sunt în fiecare cameră (perechile dintre doi deputați, respectiv doi senatori).',
  fn: (parlamentari, muchii) => {
    const cam = new Map(parlamentari.map((r) => [String(r.id), r.camera]));
    const rows = {'Toți': {camera: 'Toți', parlamentari: 0, perechi: 0}, 'Deputat': {camera: 'Deputat', parlamentari: 0, perechi: 0}, 'Senator': {camera: 'Senator', parlamentari: 0, perechi: 0}};
    for (const r of parlamentari) { rows['Toți'].parlamentari++; rows[r.camera].parlamentari++; }
    for (const m of muchii) { rows['Toți'].perechi++; const a = cam.get(String(m.a)), b = cam.get(String(m.b)); if (a === b && rows[a]) rows[a].perechi++; }
    return Object.values(rows);
  }
});

// comenzile: schimbă starea și redesenează
for (const seg of document.querySelectorAll('.rc [data-ctl]')) {
  const key = seg.dataset.ctl;
  for (const b of seg.querySelectorAll('button')) {
    b.addEventListener('click', () => {
      window.RC[key] = b.dataset.v;
      for (const x of seg.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      for (const n of window.RCX.ALL) dash.draw(n);
    });
  }
}
