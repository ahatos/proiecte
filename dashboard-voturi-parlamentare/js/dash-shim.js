/* Runtime minimal pentru versiunea statică a dashboardului.
   Implementează interfața folosită de scripturile paginii:
   dash.colors, dash.draw(nume, fn), dash.draw(nume) (redesenare), dash.calc(nume, {inputs, fn}), dash.data(nume). */
(function () {
  const FILES = {
    parlamentari: 'data/parlamentari.csv',
    proiecte: 'data/proiecte.csv',
    metodologie: 'data/metodologie.csv',
    apr_parlamentari: 'data/apropiere_parlamentari.csv',
    apr_blocuri: 'data/apropiere_blocuri.csv',
    apr_trimestre: 'data/apropiere_trimestre.csv',
    apr_centre: 'data/apropiere_centre.csv',
    scor_parlamentari: 'data/scor_parlamentari.csv',
    scor_prior: 'data/scor_prior.csv',
    profil_legi: 'data/profil_legi.csv',
    profil_divergente: 'data/profil_divergente.csv',
    profil_finale: 'data/profil_finale.csv'
  };
  const store = {};      // nume -> {status, data}
  const calcs = {};      // nume -> {inputs, fn}
  const draws = {};      // nume -> fn
  const loading = {};

  function load(name) {
    if (loading[name]) return;
    loading[name] = true;
    store[name] = { status: 'loading', data: [] };
    d3.csv(FILES[name]).then(rows => {
      store[name] = { status: 'ok', data: rows };
      invalidate();
    }).catch(() => {
      store[name] = { status: 'error', data: [] };
      invalidate();
    });
  }

  function data(name) {
    if (FILES[name]) {
      if (!store[name]) load(name);
      return store[name];
    }
    const c = calcs[name];
    if (!c) return { status: 'error', data: [] };
    if (store[name] && store[name].status === 'ok') return store[name];
    const ins = c.inputs.map(data);
    if (ins.some(d => d.status === 'error')) return { status: 'error', data: [] };
    if (ins.some(d => d.status !== 'ok')) return { status: 'loading', data: [] };
    try {
      store[name] = { status: 'ok', data: c.fn.apply(null, ins.map(d => d.data)) };
    } catch (e) {
      console.error('calc', name, e);
      store[name] = { status: 'error', data: [] };
    }
    return store[name];
  }

  function run(name) {
    const fn = draws[name];
    if (!fn) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach(el => {
      try { fn(el); } catch (e) { console.error('draw', name, e); }
    });
  }

  let pending = false;
  function invalidate() {
    if (pending) return;
    pending = true;
    setTimeout(() => { pending = false; Object.keys(draws).forEach(run); }, 0);
  }

  window.dash = {
    colors: ['#d4a000', '#1f6fd1', '#d62728', '#7b4f2a', '#8e5bb8', '#159aa8', '#7f7f7f', '#d6609c'],
    draw(name, fn) {
      if (fn) { draws[name] = fn; invalidate(); } else run(name);
    },
    calc(name, spec) { calcs[name] = spec; invalidate(); },
    data
  };

  let w = window.innerWidth;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - w) < 20) return;
    w = window.innerWidth;
    invalidate();
  });
})();
