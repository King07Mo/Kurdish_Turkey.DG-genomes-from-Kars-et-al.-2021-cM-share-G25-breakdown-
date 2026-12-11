// Small stand-in for the dashboard runtime, so the page runs as a plain static website.
// Datasets are loaded from the data/ folder; drawings re-run whenever their data arrives or the window resizes.
(() => {
  const SOURCES = {
    samples: {url: 'data/neolithic.csv', kind: 'csv'},
    bronze: {url: 'data/bronze.csv', kind: 'csv'},
    iron: {url: 'data/iron.csv', kind: 'csv'},
    medieval: {url: 'data/medieval.csv', kind: 'csv'},
    src_neo: {url: 'data/src_neolithic.txt', kind: 'text'},
    src_bronze: {url: 'data/src_bronze.txt', kind: 'text'},
    src_iron: {url: 'data/src_iron.txt', kind: 'text'},
    src_medieval: {url: 'data/src_medieval.txt', kind: 'text'},
    g25samples: {url: 'data/kurdish_turkey_g25.txt', kind: 'text'},
    ref: {url: 'data/reference.b64.txt', kind: 'text', lazy: true}
  };
  const state = {};      // id -> {status, data}
  const calcs = {};      // id -> {inputs, fn}
  const draws = {};      // name -> fn
  const loading = {};

  const load = (id) => {
    const s = SOURCES[id];
    if (!s || loading[id]) return;
    loading[id] = true;
    state[id] = {status: 'loading'};
    fetch(s.url).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((t) => { state[id] = {status: 'ok', data: s.kind === 'csv' ? d3.csvParse(t) : t}; refresh(id); })
      .catch(() => { state[id] = {status: 'error'}; refresh(id); });
  };
  const data = (id) => {
    if (calcs[id]) {
      const c = calcs[id], ins = c.inputs.map(data);
      if (ins.some((x) => x.status === 'error')) return {status: 'error'};
      if (ins.some((x) => x.status !== 'ok')) return {status: 'loading'};
      if (!c.cache || c.cache.src.some((d, i) => d !== ins[i].data)) {
        try { c.cache = {src: ins.map((x) => x.data), out: {status: 'ok', data: c.fn(...ins.map((x) => x.data))}}; }
        catch (e) { console.error(e); c.cache = {src: ins.map((x) => x.data), out: {status: 'error'}}; }
      }
      return c.cache.out;
    }
    if (!state[id]) load(id);
    return state[id] || {status: 'loading'};
  };
  const runDraw = (name) => {
    const fn = draws[name]; if (!fn) return;
    document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
      if (el.closest('[hidden]') && !el.closest('#sample-lookup')) return;  // draw tabs when they are shown
      try { fn(el); } catch (e) { console.error(name, e); }
    });
  };
  const refresh = () => Object.keys(draws).forEach(runDraw);
  window.dash = {
    colors: ['#4f8ff7', '#f2a33a', '#3fbf8f', '#e5616b', '#9b7bea'],
    data,
    calc: (id, def) => { calcs[id] = def; },
    draw: (name, fn) => { if (fn) { draws[name] = fn; } else runDraw(name); },
    setLink: (id) => { history.replaceState(null, '', '#' + id); },
    redrawAll: refresh
  };
  // the reference (about 23 MB) only loads when someone opens Shared cM and picks a file
  Object.keys(SOURCES).forEach((id) => { if (!SOURCES[id].lazy) load(id); });
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(refresh, 150); });
  document.addEventListener('click', (e) => { if (e.target.closest('.kd-tabbtn')) setTimeout(refresh, 0); });
  window.addEventListener('DOMContentLoaded', refresh);
})();
