window.KD = {
  P: {"neo": {"ds": "samples", "avg": "avg_neo", "sm": "summary_neo", "sec": "neolithic", "main": [{"k": "Zagros_N", "label": "Zagros farmer"}, {"k": "Anatolian_N", "label": "Anatolian farmer"}, {"k": "Levant_N", "label": "Levantine farmer"}, {"k": "Yamnaya", "label": "Steppe Yamnaya"}, {"k": "CHG", "label": "Caucasus hunter-gatherer"}, {"k": "Other", "label": "Other"}], "minor": [{"k": "YellowRiver_N", "label": "Yellow River farmer"}, {"k": "Mongolia_HG", "label": "Mongolian HG"}, {"k": "Amur_HG", "label": "Amur River HG"}, {"k": "AASI", "label": "Ancient South Indian"}]}, "bronze": {"ds": "bronze", "avg": "avg_bronze", "sm": "summary_bronze", "sec": "bronze-age", "main": [{"k": "Hurrian", "label": "Hurrian civilization"}, {"k": "Oxus", "label": "Oxus civilization (BMAC)"}, {"k": "Anatolia_BA", "label": "Bronze Age Anatolia"}, {"k": "Andronovo", "label": "Andronovo culture"}, {"k": "Kura_Araxes", "label": "Kura-Araxes culture"}, {"k": "Other", "label": "Other"}], "minor": [{"k": "Ulaanzukh", "label": "Ulaanzukh culture"}, {"k": "Indus", "label": "Indus Valley civilization"}]}, "iron": {"ds": "iron", "avg": "avg_iron", "sm": "summary_iron", "sec": "iron-age", "main": [{"k": "Pre_Iranic", "label": "Pre-Iranic"}, {"k": "Armenia_Hell", "label": "Armenia Hellenistic"}, {"k": "Yaz_Avestan", "label": "Yaz culture / Avestan"}, {"k": "Assyrian_IA", "label": "Assyrian Iron Age"}, {"k": "Anatolia_IA", "label": "Anatolia IA–Hellenistic"}, {"k": "Other", "label": "Other"}], "minor": [{"k": "Gandhara", "label": "Gandhara Grave culture"}, {"k": "Proto_Turkic", "label": "Proto-Turkic-Mongolic EIA"}]}, "medieval": {"ds": "medieval", "avg": "avg_medieval", "sm": "summary_medieval", "sec": "medieval", "main": [{"k": "Iranian_Plateau", "label": "Iranian Plateau"}, {"k": "Armenian", "label": "Armenian"}, {"k": "Assyrian", "label": "Assyrian"}, {"k": "Byzantine_Anatolian", "label": "Byzantine Anatolian"}, {"k": "Kartvelian", "label": "Kartvelian"}, {"k": "Other", "label": "Other"}], "minor": [{"k": "Turkic", "label": "Turkic"}, {"k": "Khorasan", "label": "Khorasan"}, {"k": "Indian_Subcontinent", "label": "Indian Subcontinent"}]}},
  sort: {},
  color: (i) => i < 5 ? dash.colors[i % dash.colors.length] : 'var(--cds-chart-muted)'
};
window.KD.cfg = (el) => { const s = el.closest('[data-p]'); return s ? window.KD.P[s.dataset.p] : null; };
window.KD.val = (c, r, k) => k === 'Other' ? c.minor.reduce((s, m) => s + (+r[m.k] || 0), 0) : (+r[k] || 0);
window.KD.sorted = (c, rows) => {
  const k = window.KD.sort[c.ds] || '';
  const out = rows.slice();
  if (k === 'distance') out.sort((a, b) => +a.distance - +b.distance);
  else if (k) out.sort((a, b) => window.KD.val(c, b, k) - window.KD.val(c, a, k));
  return out;
};
window.KD.tip = (host) => { const t = document.createElement('div'); t.className = 'kd-tip'; t.hidden = true; host.appendChild(t); return t; };
window.KD.place = (host, tip, ev) => {
  const b = host.getBoundingClientRect();
  let x = ev.clientX - b.left + 12, y = ev.clientY - b.top + 12;
  tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  if (x + w > host.clientWidth) x = Math.max(0, ev.clientX - b.left - w - 12);
  if (y + h > host.clientHeight) y = Math.max(0, ev.clientY - b.top - h - 12);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
};
window.KD.line = (tip, label, value, bold) => {
  const d = document.createElement('div');
  const a = document.createElement('span'); a.className = 'muted'; a.textContent = label + ' ';
  const v = document.createElement(bold ? 'b' : 'span'); v.textContent = value;
  d.append(a, v); tip.appendChild(d);
};

document.querySelectorAll('[data-sw]').forEach((el) => { el.style.background = window.KD.color(+el.dataset.sw); });
document.querySelectorAll('.kd-sort').forEach((sel) => {
  sel.addEventListener('change', () => {
    const c = window.KD.cfg(sel); if (!c) return;
    window.KD.sort[c.ds] = sel.value; dash.draw('bars'); dash.draw('tbody');
  });
});
window.KD.show = (id) => {
  const tabs = document.querySelectorAll('.kd-tab');
  if (!Array.from(tabs).some((t) => t.id === id)) return;
  tabs.forEach((t) => { t.hidden = t.id !== id; });
  document.querySelectorAll('.kd-tabbtn').forEach((b) => { b.setAttribute('aria-selected', String(b.dataset.tab === id)); });
  document.querySelectorAll('#sample-lookup').forEach((c) => { c.hidden = !['neolithic', 'bronze-age', 'iron-age', 'medieval'].includes(id); });
};
window.KD.periodNames = {neo: 'Neolithic', bronze: 'Bronze Age', iron: 'Iron Age', medieval: 'Medieval'};
// G25 admixture engine (Vahaduo-style "single" mode) and distances.
window.KDG = (() => {
  // Parse lines of "Name,c1,...,c25" (comma, tab or semicolon). Blank lines skipped.
  const parse = (text) => {
    const out = [], bad = [];
    String(text || '').split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim(); if (!line) return;
      const p = line.split(/[,\t;]/).map((s) => s.trim());
      const name = p[0], nums = p.slice(1).filter((s) => s !== '').map(Number);
      if (!name || nums.length !== 25 || nums.some((x) => !isFinite(x))) { bad.push(i + 1); return; }
      out.push({name, v: nums});
    });
    return {rows: out, bad};
  };
  const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); };
  // Euclidean projection onto the probability simplex
  const proj = (y) => {
    const u = [...y].sort((a, b) => b - a); let css = 0, rho = -1, th = 0;
    for (let j = 0; j < u.length; j++) { css += u[j]; const t = (css - 1) / (j + 1); if (u[j] - t > 0) { rho = j; th = t; } }
    return y.map((v) => Math.max(0, v - th));
  };
  // Best non-negative weights summing to 1 so that the mix of sources is closest to the target (projected gradient, exact to ~1e-10).
  const fit = (target, sources) => {
    const n = sources.length, d = target.length;
    const S = sources.map((s) => s.v);
    const G = Array.from({length: n}, (_, i) => Array.from({length: n}, (_, j) => { let s = 0; for (let k = 0; k < d; k++) s += S[i][k] * S[j][k]; return s; }));
    const b = S.map((s) => { let x = 0; for (let k = 0; k < d; k++) x += s[k] * target[k]; return x; });
    let L = 0; for (let i = 0; i < n; i++) { let r = 0; for (let j = 0; j < n; j++) r += Math.abs(G[i][j]); L = Math.max(L, r); }
    const step = 1 / (L || 1);
    let w = new Array(n).fill(1 / n), z = w.slice(), t = 1;
    for (let it = 0; it < 20000; it++) {
      const g = z.map((_, i) => { let s = -b[i]; for (let j = 0; j < n; j++) s += G[i][j] * z[j]; return s; });
      const wn = proj(z.map((v, i) => v - step * g[i]));
      const tn = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
      z = wn.map((v, i) => v + ((t - 1) / tn) * (v - w[i]));
      let ch = 0; for (let i = 0; i < n; i++) ch = Math.max(ch, Math.abs(wn[i] - w[i]));
      w = wn; t = tn;
      if (ch < 1e-12 && it > 50) break;
    }
    // Vahaduo reports weights in steps of 0.2% (500 units): round to that grid, then move single units while the fit improves.
    const U = 500, mixOf = (u) => target.map((_, k) => S.reduce((a, s, i) => a + (u[i] / U) * s[k], 0));
    let u = w.map((x) => Math.round(x * U)); let diff = U - u.reduce((a, x) => a + x, 0);
    while (diff !== 0) { const i = u.indexOf(diff > 0 ? Math.max(...u) : Math.max(...u)); u[i] += Math.sign(diff); diff -= Math.sign(diff); }
    let best = dist(mixOf(u), target), improved = true;
    while (improved) {
      improved = false;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (i === j || u[i] === 0) continue;
        u[i]--; u[j]++; const dd = dist(mixOf(u), target);
        if (dd < best - 1e-12) { best = dd; improved = true; } else { u[i]++; u[j]--; }
      }
    }
    return {weights: u.map((x) => x / U), distance: best};
  };
  // Group results by the part of the source name before the first ':'
  const group = (sources, weights) => {
    const g = new Map();
    sources.forEach((s, i) => { const k = s.name.split(':')[0]; g.set(k, (g.get(k) || 0) + weights[i]); });
    return [...g.entries()].map(([name, w]) => ({name, pct: w * 100})).sort((a, b) => b.pct - a.pct);
  };
  return {parse, dist, fit, group};
})();

// --- G25 calculator: paste coordinates, model them with the four calculators, find the closest samples ---
// Everything is computed in the browser from the source files and the samples' own coordinates; pasted
// coordinates are never saved.
window.KD.G25 = {
  periods: [
    {p: 'neo', src: 'src_neo', map: {Anatolian_Neolithic_Farmer: 'Anatolian_N', Levantine_Neolithic_Farmer: 'Levant_N', 'Caucasian_Hunter-Gatherer': 'CHG', Zagrosian_Neolithic_Farmer: 'Zagros_N', Steppe_Yamnaya_Pastoralist: 'Yamnaya', 'Mongolian_Hunter-Gatherer': 'Mongolia_HG', 'Amur_River_Hunter-Gatherer': 'Amur_HG', Yellow_River_Neolithic_Farmer: 'YellowRiver_N', Ancient_Ancestral_South_Indian: 'AASI'}},
    {p: 'bronze', src: 'src_bronze', map: {Andronovo_Culture: 'Andronovo', Oxus_Civilization: 'Oxus', Hurrian_Civilization: 'Hurrian', 'Kura-Araxes_Culture': 'Kura_Araxes', Bronze_Age_Anatolia: 'Anatolia_BA', Ulaanzukh_Culture: 'Ulaanzukh', Indus_Valley_Civilization: 'Indus'}},
    {p: 'iron', src: 'src_iron', map: {'Yaz_Culture/Avestan': 'Yaz_Avestan', 'Anatolia_IA-Hellenistic': 'Anatolia_IA', Armenia_Hellenistic: 'Armenia_Hell', Assyrian_IA: 'Assyrian_IA', 'Pre-Iranic': 'Pre_Iranic', Gandhara_Grave_Culture: 'Gandhara', 'Proto_Turkic-Mongolic_EIA': 'Proto_Turkic'}},
    {p: 'medieval', src: 'src_medieval', map: {Turkic: 'Turkic', Byzantine_Anatolian: 'Byzantine_Anatolian', Iranian_Plateau: 'Iranian_Plateau', Armenian: 'Armenian', Assyrian: 'Assyrian', Kartvelian: 'Kartvelian', Indian_Subcontinent: 'Indian_Subcontinent', Khorasan: 'Khorasan'}}
  ],
  text: '', pick: 0, cache: {}
};
window.KD.g25Label = (p, k) => {
  const c = window.KD.P[p];
  const m = c.main.find((x) => x.k === k) || c.minor.find((x) => x.k === k);
  return m ? m.label : k;
};
window.KD.g25Color = (p, k) => {
  const i = window.KD.P[p].main.findIndex((x) => x.k === k);
  return window.KD.color(i >= 0 && i < 5 ? i : 5);
};

document.querySelectorAll('#g25-run').forEach((btn) => {
  btn.addEventListener('click', () => {
    const ta = document.getElementById('g25-input');
    window.KD.G25.text = ta ? ta.value : '';
    window.KD.G25.pick = 0;
    document.querySelectorAll('#g25-clear').forEach((b) => { b.disabled = !window.KD.G25.text.trim(); });
    dash.draw('g25out');
  });
});
document.querySelectorAll('#g25-clear').forEach((btn) => {
  btn.addEventListener('click', () => {
    window.KD.G25.text = ''; window.KD.G25.pick = 0; window.KD.G25.cache = {};
    document.querySelectorAll('#g25-input').forEach((ta) => { ta.value = ''; ta.focus(); });
    btn.disabled = true;
    dash.draw('g25out');
  });
});
document.querySelectorAll('#g25-input').forEach((ta) => {
  ta.addEventListener('input', () => { document.querySelectorAll('#g25-clear').forEach((b) => { b.disabled = !ta.value.trim() && !window.KD.G25.text.trim(); }); });
});

// Model one person with every period's calculator; cached per name and coordinates.
window.KD.g25Model = (person, srcs) => {
  const key = person.name + '|' + person.v.join(',');
  if (window.KD.G25.cache[key]) return window.KD.G25.cache[key];
  const out = {};
  window.KD.G25.periods.forEach((per) => {
    const sources = srcs[per.p];
    const f = window.KDG.fit(person.v, sources);
    const cols = {};
    window.KDG.group(sources, f.weights).forEach((g) => {
      const k = per.map[g.name] || g.name;
      cols[k] = (cols[k] || 0) + g.pct;
    });
    Object.keys(cols).forEach((k) => { cols[k] = Math.round(cols[k] * 10) / 10; });
    out[per.p] = {distance: f.distance, cols};
  });
  window.KD.G25.cache[key] = out;
  return out;
};

dash.draw('g25out', (el) => {
  const G = window.KD.G25, KD = window.KD;
  el.replaceChildren();
  const p = (txt, cls) => { const e = document.createElement('p'); e.className = cls || 'kd-sub'; e.textContent = txt; el.appendChild(e); return e; };
  if (!G.text.trim()) { p('Paste one or more lines of G25 coordinates above and press Calculate.'); return; }
  const parsed = window.KDG.parse(G.text);
  if (!parsed.rows.length) { p('No usable lines found. Each line needs a name followed by 25 numbers, separated by commas (the format G25 coordinates come in).', 'kd-caveat'); return; }
  const need = G.periods.map((x) => x.src).concat(['g25samples']);
  const st = need.map((id) => dash.data(id));
  if (st.some((s) => s.status === 'error')) { p('Some of the calculator files could not be loaded.'); return; }
  if (st.some((s) => s.status !== 'ok')) { p('Loading the calculators…'); return; }
  const srcs = {};
  G.periods.forEach((per, i) => { srcs[per.p] = window.KDG.parse(st[i].data).rows; });
  const samples = window.KDG.parse(st[st.length - 1].data).rows;
  const people = parsed.rows;
  if (G.pick >= people.length) G.pick = 0;
  if (parsed.bad.length) p(`Skipped line${parsed.bad.length === 1 ? '' : 's'} ${parsed.bad.join(', ')}: ${parsed.bad.length === 1 ? 'it does' : 'they do'} not have a name and exactly 25 numbers.`, 'kd-caveat');

  if (people.length > 1) {
    const pk = document.createElement('div'); pk.className = 'kd-pick';
    const lab = document.createElement('div'); lab.className = 'kd-picklab'; lab.id = 'g25-picklab';
    lab.textContent = `You pasted ${people.length} people. Tap a name to see their results:`;
    const row = document.createElement('div'); row.className = 'kd-pills'; row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-labelledby', 'g25-picklab');
    people.forEach((x, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'kd-pill' + (i === G.pick ? ' kd-pillon' : '');
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(i === G.pick));
      const n = document.createElement('span'); n.className = 'kd-pillnum'; n.textContent = i + 1;
      b.append(n, x.name);
      b.addEventListener('click', () => { if (G.pick !== i) { G.pick = i; dash.draw('g25out'); } });
      row.appendChild(b);
    });
    pk.append(lab, row); el.appendChild(pk);
  }
  const me = people[G.pick];
  let model;
  try { model = KD.g25Model(me, srcs); } catch (e) { p('The calculation failed: ' + (e && e.message || e), 'kd-caveat'); return; }

  const h = (txt) => { const e = document.createElement('h2'); e.textContent = txt; el.appendChild(e); return e; };
  h(`Ancient ancestry of ${me.name}`);
  G.periods.forEach((per) => {
    const r = model[per.p];
    const box = document.createElement('div'); box.className = 'kd-lookper';
    const head = document.createElement('div'); head.className = 'kd-lookhead';
    const dist = document.createElement('span'); dist.textContent = 'fit distance ' + r.distance.toFixed(4);
    head.append(KD.periodNames[per.p], dist); box.appendChild(head);
    const ks = Object.keys(r.cols).filter((k) => r.cols[k] > 0).sort((a, b) => r.cols[b] - r.cols[a]);
    const bar = document.createElement('div'); bar.className = 'kd-lookbar'; bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', `${KD.periodNames[per.p]} breakdown for ${me.name}: ` + ks.map((k) => `${KD.g25Label(per.p, k)} ${r.cols[k].toFixed(1)}%`).join(', '));
    ks.forEach((k) => { const s = document.createElement('div'); s.style.width = r.cols[k] + '%'; s.style.background = KD.g25Color(per.p, k); s.title = `${KD.g25Label(per.p, k)} ${r.cols[k].toFixed(1)}%`; bar.appendChild(s); });
    box.appendChild(bar);
    const vals = document.createElement('div'); vals.className = 'kd-lookvals';
    ks.forEach((k) => {
      const s = document.createElement('span'); const sw = document.createElement('i'); sw.style.background = KD.g25Color(per.p, k);
      const b = document.createElement('b'); b.textContent = r.cols[k].toFixed(1);
      s.append(sw, KD.g25Label(per.p, k) + ' ', b, '%'); vals.appendChild(s);
    });
    box.appendChild(vals);
    el.appendChild(box);
  });

  const byCoord = samples.map((s) => ({name: s.name, d: window.KDG.dist(me.v, s.v)})).sort((a, b) => a.d - b.d);
  h('Distances');
  p('Straight-line (Euclidean) distance between the 25 coordinates, as on Vahaduo\'s Distance tab. Lower is closer.');
  // Vahaduo-style list: green for the closest through blue to purple for the furthest
  const vlist = (target, items, first) => {
    const box = document.createElement('div'); box.className = 'kd-vd'; el.appendChild(box);
    const h1 = document.createElement('div'); h1.className = 'kd-vdhead'; h1.textContent = 'Distance to:';
    const h2 = document.createElement('div'); h2.className = 'kd-vdhead'; h2.textContent = target;
    box.append(h1, h2);
    const lo = items.length ? items[0].d : 0, hi = items.length ? items[items.length - 1].d : 1;
    let shown = 0;
    const more = document.createElement('button'); more.type = 'button'; more.className = 'kd-linkbtn kd-vdmore';
    const add = (n) => {
      items.slice(shown, n).forEach((x) => {
        const t = hi > lo ? Math.min(1, (x.d - lo) / (hi - lo)) : 0;
        const num = document.createElement('div'); num.className = 'kd-vdnum'; num.textContent = x.d.toFixed(8);
        num.style.background = `hsl(${Math.round(110 + t * 175)}, ${Math.round(85 - t * 25)}%, ${Math.round(48 + t * 4)}%)`;
        num.style.color = t > 0.35 ? '#fff' : '#111';
        const nm = document.createElement('div'); nm.className = 'kd-vdname';
        if (x.prefix) { const s = document.createElement('small'); s.textContent = x.prefix; nm.appendChild(s); }
        nm.append(x.name);
        box.insertBefore(num, more.isConnected ? more : null); box.insertBefore(nm, more.isConnected ? more : null);
      });
      shown = Math.min(n, items.length);
      if (shown < items.length) { more.textContent = `Show all ${items.length} ▾`; if (!more.isConnected) box.appendChild(more); } else more.remove();
    };
    more.addEventListener('click', () => add(items.length));
    add(first);
  };
  vlist(me.name, byCoord.map((x) => ({...x, prefix: 'Kurdish_Turkey.DG:'})), 25);

  const ds = G.periods.map((per) => dash.data(KD.P[per.p].ds));
  if (ds.every((d) => d.status === 'ok')) {
    const keysOf = (per) => Object.values(per.map).filter((k, i, a) => a.indexOf(k) === i);
    // overlap = the share of the breakdown two results have in common (sum of the smaller value per component); 100% = identical
    const scored = ds[0].data.map((row) => {
      const parts = G.periods.map((per, i) => {
        const r = ds[i].data.find((x) => x.sample === row.sample); if (!r) return null;
        const m = model[per.p].cols, ks = keysOf(per);
        const tm = ks.reduce((a, k) => a + (m[k] || 0), 0) || 100, tr = ks.reduce((a, k) => a + (+r[k] || 0), 0) || 100;
        return ks.reduce((a, k) => a + Math.min((m[k] || 0) * 100 / tm, (+r[k] || 0) * 100 / tr), 0);
      });
      const ok = parts.filter((x) => x != null);
      return {name: row.sample, parts, avg: ok.reduce((a, x) => a + x, 0) / (ok.length || 1)};
    }).sort((a, b) => b.avg - a.avg);
    h(`Samples with the most similar results to ${me.name}`);
    p('Similarity is how much of the ancestry breakdown matches: 100% would be identical percentages, 80% means four fifths of the breakdown is the same. The coloured boxes show each period on its own; the darker the box, the closer the match.');
    const list = document.createElement('div'); list.className = 'kd-sim'; el.appendChild(list);
    const head = document.createElement('div'); head.className = 'kd-simrow kd-simhead';
    ['#', 'Sample', 'Overall similarity', 'By period'].forEach((t) => { const c = document.createElement('div'); c.textContent = t; head.appendChild(c); });
    list.appendChild(head);
    const short = {neo: 'Neolithic', bronze: 'Bronze', iron: 'Iron', medieval: 'Medieval'};
    scored.slice(0, 10).forEach((x, i) => {
      const row = document.createElement('div'); row.className = 'kd-simrow' + (i === 0 ? ' kd-simtop' : '');
      const rk = document.createElement('div'); rk.className = 'kd-simrank'; rk.textContent = i + 1;
      const nm = document.createElement('div'); nm.className = 'kd-simname'; nm.textContent = x.name;
      const bw = document.createElement('div'); bw.className = 'kd-simbarwrap';
      const tr = document.createElement('div'); tr.className = 'kd-simtrack';
      const fl = document.createElement('div'); fl.className = 'kd-simfill'; fl.style.width = Math.max(0, x.avg) + '%'; tr.appendChild(fl);
      const pc = document.createElement('div'); pc.className = 'kd-simpct'; pc.textContent = Math.round(x.avg) + '%';
      bw.append(tr, pc);
      bw.setAttribute('role', 'img'); bw.setAttribute('aria-label', `${x.name}: ${Math.round(x.avg)}% similar overall`);
      const chips = document.createElement('div'); chips.className = 'kd-chips';
      G.periods.forEach((per, j) => {
        const v = x.parts[j];
        const c = document.createElement('div'); c.className = 'kd-chip';
        const s = document.createElement('small'); s.textContent = short[per.p];
        const b = document.createElement('b'); b.textContent = v == null ? '—' : Math.round(v) + '%';
        if (v != null) c.style.background = `color-mix(in srgb, var(--kd-rel) ${Math.round(Math.max(0, Math.min(1, (v - 50) / 50)) * 55)}%, transparent)`;
        c.title = `${KD.periodNames[per.p]}: ${v == null ? 'not in this model' : v.toFixed(1) + '% of the breakdown matches'}`;
        c.append(s, b); chips.appendChild(c);
      });
      row.append(rk, nm, bw, chips); list.appendChild(row);
      // the sample's own results, next to the pasted person's, per period
      G.open = G.open || {};
      const key = me.name + '|' + x.name;
      if (G.open[key] === undefined) G.open[key] = i === 0;
      const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'kd-linkbtn kd-simtoggle';
      const det = document.createElement('div'); det.className = 'kd-simdetail';
      const sync = () => { det.hidden = !G.open[key]; tg.textContent = G.open[key] ? 'Hide results ▴' : 'Show results ▾'; tg.setAttribute('aria-expanded', String(!!G.open[key])); };
      tg.addEventListener('click', () => { G.open[key] = !G.open[key]; sync(); });
      nm.append(document.createElement('br'), tg);
      G.periods.forEach((per, j) => {
        const r = ds[j].data.find((y) => y.sample === x.name);
        const box = document.createElement('div'); box.className = 'kd-simper';
        const hd = document.createElement('div'); hd.className = 'kd-lookhead';
        const sp = document.createElement('span'); sp.textContent = x.parts[j] == null ? '' : `${Math.round(x.parts[j])}% similar`;
        hd.append(KD.periodNames[per.p], sp); box.appendChild(hd);
        const ks = keysOf(per);
        const line = (who, vals) => {
          const wrap = document.createElement('div'); wrap.className = 'kd-simline';
          const lab = document.createElement('div'); lab.className = 'kd-simwho'; lab.textContent = who;
          const bar = document.createElement('div'); bar.className = 'kd-lookbar'; bar.setAttribute('role', 'img');
          const on = ks.filter((k) => vals[k] > 0).sort((a, b) => KD.P[per.p].main.findIndex((m) => m.k === a) - KD.P[per.p].main.findIndex((m) => m.k === b));
          const tot = on.reduce((a, k) => a + vals[k], 0) || 100;
          on.forEach((k) => { const s = document.createElement('div'); s.style.width = (vals[k] * 100 / tot) + '%'; s.style.background = KD.g25Color(per.p, k); s.title = `${KD.g25Label(per.p, k)} ${vals[k].toFixed(1)}%`; bar.appendChild(s); });
          bar.setAttribute('aria-label', `${who}, ${KD.periodNames[per.p]}: ` + on.map((k) => `${KD.g25Label(per.p, k)} ${vals[k].toFixed(1)}%`).join(', '));
          const txt = document.createElement('div'); txt.className = 'kd-lookvals';
          on.slice().sort((a, b) => vals[b] - vals[a]).forEach((k) => { const s = document.createElement('span'); const sw = document.createElement('i'); sw.style.background = KD.g25Color(per.p, k); s.append(sw, `${KD.g25Label(per.p, k)} ${vals[k].toFixed(1)}%`); txt.appendChild(s); });
          wrap.append(lab, bar, txt); box.appendChild(wrap);
        };
        if (!r) { const n = document.createElement('p'); n.className = 'kd-sub'; n.textContent = 'Not in this model.'; box.appendChild(n); det.appendChild(box); return; }
        const sv = {}; ks.forEach((k) => { sv[k] = +r[k] || 0; });
        line(me.name, model[per.p].cols);
        line(x.name, sv);
        det.appendChild(box);
      });
      sync();
      list.appendChild(det);
    });
  }

  p('Results follow Vahaduo\'s single mode: weights are non-negative, add up to 100% and are reported in 0.2% steps; sources are added up by group. Pasted coordinates stay in your browser and are never saved.', 'kd-note');
});

document.querySelectorAll('.kd-tabbtn').forEach((b) => {
  b.addEventListener('click', () => { window.KD.show(b.dataset.tab); dash.setLink(b.dataset.tab); });
});
if (location.hash) {
  const h = location.hash.slice(1);
  const sec = document.getElementById(h);
  const tab = sec ? sec.closest('.kd-tab') : null;
  if (tab) window.KD.show(tab.id);
}
window.addEventListener('beforeprint', () => { document.querySelectorAll('.kd-tab').forEach((t) => { t.hidden = false; }); dash.redrawAll(); });
window.addEventListener('afterprint', () => {
  const cur = document.querySelector('.kd-tabbtn[aria-selected="true"]');
  window.KD.show(cur ? cur.dataset.tab : 'neolithic');
});

// average / min / max per component, and sample count + fit distances, for each period
Object.entries(window.KD.P).forEach(([p, c]) => {
  const minor = c.minor.map((m) => m.k), keys = c.main.map((m) => m.k);
  const get = (r, k) => k === 'Other' ? minor.reduce((s, m) => s + (+r[m] || 0), 0) : (+r[k] || 0);
  const r1 = (x) => Math.round(x * 10) / 10, r4 = (x) => Math.round(x * 10000) / 10000;
  dash.calc(c.avg, {inputs: [c.ds], fn: (samples) => keys.map((key) => {
    const v = samples.map((r) => get(r, key));
    return {key, mean: r1(v.reduce((a, b) => a + b, 0) / v.length), min: r1(Math.min(...v)), max: r1(Math.max(...v))};
  })});
  dash.calc(c.sm, {inputs: [c.ds], fn: (samples) => {
    const d = samples.map((r) => +r.distance);
    return [{n: samples.length, meanDist: r4(d.reduce((a, b) => a + b, 0) / d.length), bestDist: r4(Math.min(...d)), worstDist: r4(Math.max(...d))}];
  }});
});

dash.draw('n', (el) => {
  const c = window.KD.cfg(el); const s = c ? dash.data(c.sm) : null;
  el.textContent = s && s.status === 'ok' && s.data && s.data[0] ? String(s.data[0].n) : '—';
});
dash.draw('dist', (el) => {
  const c = window.KD.cfg(el); const s = c ? dash.data(c.sm) : null;
  el.textContent = s && s.status === 'ok' && s.data && s.data[0] ? d3.format('.4f')(s.data[0][el.dataset.f]) : '—';
});
dash.draw('avgval', (el) => {
  const c = window.KD.cfg(el); const a = c ? dash.data(c.avg) : null;
  const row = a && a.status === 'ok' && a.data ? a.data.find((r) => r.key === el.dataset.k) : null;
  el.textContent = row ? d3.format('.1f')(row[el.dataset.f || 'mean']) : '—';
});

dash.draw('avgbar', (el) => {
  const c = window.KD.cfg(el); if (!c) return;
  const a = dash.data(c.avg);
  if (a.status !== 'loading') el.classList.remove('dash-skeleton');
  if (a.status !== 'ok' || !a.data) { el.textContent = a.status === 'error' ? 'Could not load the data.' : '—'; return; }
  el.replaceChildren();
  const W = el.clientWidth, H = 34;
  const total = d3.sum(a.data, (r) => r.mean);
  const x = d3.scaleLinear().domain([0, total]).range([0, W]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', 'Stacked bar of the average share of each ancestry component');
  const tip = window.KD.tip(el);
  let acc = 0;
  c.main.forEach((m, i) => {
    const row = a.data.find((r) => r.key === m.k); if (!row) return;
    const x0 = x(acc), w = x(row.mean); acc += row.mean;
    const g = svg.append('g');
    g.append('rect').attr('x', x0).attr('y', 0).attr('width', Math.max(0, w - 1)).attr('height', H).attr('rx', 3).style('fill', window.KD.color(i));
    if (w > 38) g.append('text').attr('x', x0 + w / 2).attr('y', H / 2 + 4).attr('text-anchor', 'middle').style('fill', '#fff').style('font-weight', 600).text(Math.round(row.mean) + '%');
    g.on('pointermove', (ev) => { tip.replaceChildren(); window.KD.line(tip, m.label, d3.format('.1f')(row.mean) + '%', true); window.KD.place(el, tip, ev); })
     .on('pointerleave', () => { tip.hidden = true; });
  });
});

dash.draw('strip', (el) => {
  const c = window.KD.cfg(el); if (!c) return;
  const s = dash.data(c.ds), a = dash.data(c.avg);
  if (s.status !== 'loading') el.classList.remove('dash-skeleton');
  if (s.status !== 'ok' || a.status !== 'ok' || !a.data) { el.textContent = s.status === 'error' ? 'Could not load the data.' : '—'; return; }
  el.replaceChildren();
  const rows = s.data, cats = c.main;
  const W = el.clientWidth, rowH = 40;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', 'Dot strips showing every sample\'s percentage for each ancestry component');
  const labels = svg.append('g');
  const lt = cats.map((m) => labels.append('text').text(m.label));
  const lw = Math.min(W * 0.4, d3.max(lt, (t) => t.node().getComputedTextLength()) + 10);
  const M = {l: lw, r: 14, t: 6, b: 24};
  const H = M.t + rowH * cats.length + M.b;
  svg.attr('height', H);
  const max = d3.max(rows, (r) => d3.max(cats, (m) => window.KD.val(c, r, m.k)));
  const x = d3.scaleLinear().domain([0, Math.ceil(max / 5) * 5]).range([M.l, W - M.r]);
  const nt = Math.max(2, Math.floor((W - M.l) / 60));
  svg.insert('g', ':first-child').selectAll('line').data(x.ticks(nt)).join('line')
    .attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', M.t).attr('y2', H - M.b).style('stroke', 'var(--cds-chart-grid)');
  svg.append('g').attr('transform', `translate(0,${H - M.b})`).call(d3.axisBottom(x).ticks(nt).tickFormat((d) => d + '%'))
    .call((g) => { g.selectAll('line, path').style('stroke', 'var(--cds-chart-axis)'); });
  lt.forEach((t, i) => t.attr('x', 0).attr('y', M.t + rowH * i + rowH / 2 + 4));
  const tip = window.KD.tip(el);
  cats.forEach((m, i) => {
    const cy = M.t + rowH * i + rowH / 2;
    const g = svg.append('g');
    g.selectAll('circle').data(rows).join('circle')
      .attr('cx', (r) => x(window.KD.val(c, r, m.k)))
      .attr('cy', (r, j) => cy + (((j * 37) % 17) - 8) * 1.1)
      .attr('r', 3.5).style('fill', window.KD.color(i)).style('fill-opacity', 0.6)
      .on('pointermove', (ev, r) => {
        tip.replaceChildren();
        window.KD.line(tip, 'Sample', r.sample, true);
        window.KD.line(tip, m.label, d3.format('.1f')(window.KD.val(c, r, m.k)) + '%', true);
        window.KD.place(el, tip, ev);
      })
      .on('pointerleave', () => { tip.hidden = true; });
    const mm = a.data.find((r) => r.key === m.k);
    if (mm) g.append('line').attr('x1', x(mm.mean)).attr('x2', x(mm.mean)).attr('y1', cy - 14).attr('y2', cy + 14)
      .style('stroke', 'var(--color-fg)').style('stroke-width', 2.5);
  });
});

dash.draw('bars', (el) => {
  const c = window.KD.cfg(el); if (!c) return;
  const s = dash.data(c.ds);
  if (s.status !== 'loading') el.classList.remove('dash-skeleton');
  if (s.status !== 'ok') { el.textContent = s.status === 'error' ? 'Could not load the data.' : '—'; return; }
  el.replaceChildren();
  const rows = window.KD.sorted(c, s.data), cats = c.main;
  const W = el.clientWidth, rh = 14, gap = 3;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', 'One stacked bar per sample showing its ancestry components');
  const longest = rows.reduce((a, r) => (r.sample || '').length > a.length ? r.sample : a, '');
  const probe = svg.append('text').text(longest);
  const lw = Math.min(W * 0.35, probe.node().getComputedTextLength() + 8);
  probe.remove();
  const dt = svg.append('text').text('0.0000');
  const dw = dt.node().getComputedTextLength() + 8; dt.remove();
  const M = {l: lw, r: dw, t: 2};
  svg.attr('height', M.t + rows.length * (rh + gap));
  const x = d3.scaleLinear().domain([0, 100]).range([M.l, W - M.r]);
  const tip = window.KD.tip(el);
  rows.forEach((r, i) => {
    const y = M.t + i * (rh + gap);
    const g = svg.append('g');
    g.append('text').attr('x', 0).attr('y', y + rh - 3).text(r.sample);
    let acc = 0;
    const tot = d3.sum(cats, (m) => window.KD.val(c, r, m.k)) || 100;
    cats.forEach((m, j) => {
      const v = window.KD.val(c, r, m.k) * 100 / tot;
      g.append('rect').attr('x', x(acc)).attr('y', y).attr('width', Math.max(0, x(acc + v) - x(acc))).attr('height', rh).style('fill', window.KD.color(j));
      acc += v;
    });
    g.append('text').attr('x', W).attr('y', y + rh - 3).attr('text-anchor', 'end').text(d3.format('.4f')(+r.distance));
    g.append('rect').attr('x', 0).attr('y', y - gap / 2).attr('width', W).attr('height', rh + gap).style('fill', 'transparent')
      .on('pointermove', (ev) => {
        tip.replaceChildren();
        window.KD.line(tip, 'Sample', r.sample, true);
        window.KD.line(tip, 'Distance', d3.format('.4f')(+r.distance));
        cats.slice(0, -1).concat(c.minor).forEach((m) => {
          const v = +r[m.k] || 0; if (v > 0) window.KD.line(tip, m.label, d3.format('.1f')(v) + '%');
        });
        window.KD.place(el, tip, ev);
      })
      .on('pointerleave', () => { tip.hidden = true; });
  });
});

dash.draw('tbody', (el) => {
  const c = window.KD.cfg(el); if (!c) return;
  const s = dash.data(c.ds);
  el.replaceChildren();
  if (s.status !== 'ok') return;
  const cols = ['distance'].concat(c.main.slice(0, -1).map((m) => m.k), c.minor.map((m) => m.k));
  window.KD.sorted(c, s.data).forEach((r) => {
    const tr = document.createElement('tr');
    const td0 = document.createElement('td'); td0.textContent = r.sample; tr.appendChild(td0);
    cols.forEach((k) => { const td = document.createElement('td'); td.textContent = r[k]; tr.appendChild(td); });
    el.appendChild(tr);
  });
});
// In-browser matching: an uploaded 23andMe-style .txt kit against the Kurdish Turkey reference.
// Same method as the Python run: unphased half-identical segments, opposite homozygotes break a
// segment, an isolated opposite homozygote (none within 100 SNPs either side) is ignored as an error,
// reference hets count as compared SNPs (the reference has no missing calls at these positions);
// segments need >= 7 cM and >= 500 SNPs; "reliable" leaves out segments crossing a centromere or in
// the chr15 (20-29 Mb) and HLA (chr6 28-34 Mb) hotspots.
window.KDM = (() => {
  const MIN_CM = 7, MIN_SNPS = 500, BUNCH = 100, SMALL_CM = 3;
  const CEN = {1:[121.5,142.6],2:[90.5,96.8],3:[87.9,93.9],4:[48.2,52.7],5:[46.1,50.7],6:[58.5,63.0],7:[57.9,62.0],8:[43.6,48.1],9:[38.0,71.0],10:[38.0,42.4],11:[51.6,55.8],12:[33.3,38.2],13:[0,19.5],14:[0,19.1],15:[0,20.7],16:[35.3,46.5],17:[22.2,25.8],18:[15.4,19.0],19:[24.4,28.6],20:[25.6,29.4],21:[0,14.3],22:[0,17.9]};
  const HOT = [[15, 20.0, 29.0, 'chr15 hotspot'], [6, 28.0, 34.0, 'HLA region']];
  const flag = (c, a, b) => {
    const A = a / 1e6, B = b / 1e6, z = CEN[c];
    if (z && A < z[0] && B > z[1]) return 'crosses centromere';
    for (const [hc, x, y, n] of HOT) if (c === hc && A < y && B > x) return n;
    return '';
  };

  // Turn the decoded reference bytes into typed arrays.
  const parseRef = (bytes) => {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (magic !== 'KDR1') throw new Error('Reference file has an unknown format.');
    const hl = dv.getUint32(4, true);
    const hdr = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + hl)));
    const n = hdr.n, bps = hdr.bps; let o = 8 + hl;
    const chrom = bytes.subarray(o, o + n); o += n;
    const pos = new Uint32Array(n); for (let i = 0; i < n; i++) pos[i] = dv.getUint32(o + 4 * i, true); o += 4 * n;
    const cm = new Float32Array(n); for (let i = 0; i < n; i++) cm[i] = dv.getFloat32(o + 4 * i, true); o += 4 * n;
    const al = bytes.subarray(o, o + n); o += n;
    const codes = bytes.subarray(o, o + n * bps);
    return {names: hdr.names, n, bps, chrom, pos, cm, al, codes};
  };

  // Read a 23andMe-format text (rsid, chromosome, position, genotype; tab or comma separated).
  const parseKit = (text, ref) => {
    const key = new Map();
    for (let i = 0; i < ref.n; i++) key.set(ref.chrom[i] * 1e9 + ref.pos[i], i);
    const g1 = new Int8Array(ref.n).fill(-1), g2 = new Int8Array(ref.n).fill(-1);
    const L = {A: 0, C: 1, G: 2, T: 3};
    let lines = 0, used = 0, build = null;
    for (const raw of text.split(/\r?\n/)) {
      if (!raw || raw[0] === '#') { if (/build 38|GRCh38/i.test(raw)) build = 38; continue; }
      const p = raw.split(/[\t,]/).map((s) => s.trim().replace(/^"|"$/g, ''));
      if (p.length < 4) continue;
      let gt = p[3]; if (p.length >= 5 && p[3].length === 1 && p[4].length === 1) gt = p[3] + p[4]; // AncestryDNA allele1, allele2
      const c = parseInt(p[1], 10), ps = parseInt(p[2], 10);
      if (!(c >= 1 && c <= 22) || !ps) continue;
      lines++;
      const i = key.get(c * 1e9 + ps); if (i === undefined) continue;
      if (gt.length !== 2 || L[gt[0]] === undefined || L[gt[1]] === undefined) continue;
      g1[i] = L[gt[0]]; g2[i] = L[gt[1]]; used++;
    }
    return {g1, g2, lines, used, build};
  };

  const compare = (ref, kit) => {
    const out = [];
    const ia = new Int8Array(ref.n), ib = new Int8Array(ref.n);
    for (let i = 0; i < ref.n; i++) { const v = ref.al[i]; ia[i] = Math.floor(v / 5) - 1; ib[i] = (v % 5) - 1; }
    for (let s = 0; s < ref.names.length; s++) {
      const byte = s >> 2, shift = (s & 3) * 2;
      const segs = [];
      let c = -1, list = [], mm = [];
      const flush = () => {
        if (list.length < MIN_SNPS) return;
        // drop isolated mismatches
        const keepMM = mm.filter((m, k) => {
          const prev = k > 0 ? m - mm[k - 1] : Infinity, next = k < mm.length - 1 ? mm[k + 1] - m : Infinity;
          return !(prev > BUNCH && next > BUNCH);
        });
        const bounds = [-1, ...(mm.length > 2 ? keepMM : mm), list.length];
        for (let b = 0; b < bounds.length - 1; b++) {
          const st = bounds[b] + 1, en = bounds[b + 1] - 1;
          if (en - st + 1 < MIN_SNPS) continue;
          const L = ref.cm[list[en]] - ref.cm[list[st]];
          if (L >= SMALL_CM) segs.push({chr: c, start: ref.pos[list[st]], end: ref.pos[list[en]], cM: Math.round(L * 100) / 100, snps: en - st + 1});
        }
      };
      for (let i = 0; i < ref.n; i++) {
        if (kit.g1[i] < 0) continue;
        const code = (ref.codes[i * ref.bps + byte] >> shift) & 3;
        if (ref.chrom[i] !== c) { flush(); c = ref.chrom[i]; list = []; mm = []; }
        const k1 = kit.g1[i], k2 = kit.g2[i];
        if (k1 === k2 && code !== 0) {
          const sa = code === 1 ? ia[i] : ib[i];
          if (sa !== k1) mm.push(list.length);
        }
        list.push(i);
      }
      flush();
      const big = segs.filter((x) => x.cM >= MIN_CM).map((x) => ({...x, flag: flag(x.chr, x.start, x.end)}));
      const r1 = (x) => Math.round(x * 10) / 10;
      out.push({
        sample: ref.names[s],
        total: r1(big.reduce((a, x) => a + x.cM, 0)),
        reliable: r1(big.filter((x) => !x.flag).reduce((a, x) => a + x.cM, 0)),
        segments: big.length,
        largest: big.reduce((a, x) => Math.max(a, x.cM), 0),
        small: r1(segs.filter((x) => x.cM < MIN_CM).reduce((a, x) => a + x.cM, 0)),
        segs: big.sort((a, b) => b.cM - a.cM)
      });
    }
    return out.sort((a, b) => b.reliable - a.reliable || b.total - a.total);
  };

  return {parseRef, parseKit, compare, MIN_CM, MIN_SNPS};
})();

// --- Check your own DNA: a visitor's .txt kit is read in their browser only, never uploaded ---
window.KD.kit = null;          // {name, text}
window.KD.kitState = {};       // {busy, result, error}
window.KD.refBytes = null;     // decoded reference, cached per page load

document.querySelectorAll('#kit-file').forEach((inp) => {
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    window.KD.setResetEnabled(true);
    if (!/\.txt$/i.test(f.name)) {
      window.KD.kit = {name: f.name, bad: 'Only .txt files can be checked. Download your raw DNA as a .txt file (23andMe, AncestryDNA, MyHeritage, FTDNA or a WGS Extract kit) and pick that.'};
      window.KD.kitState = {};
      inp.value = '';
      dash.draw('kitcheck');
      return;
    }
    if (f.size > 300 * 1024 * 1024) {
      window.KD.kit = {name: f.name, bad: 'That file is larger than 300 MB, which is too big for a raw DNA text file.'};
      window.KD.kitState = {};
      dash.draw('kitcheck');
      return;
    }
    const rd = new FileReader();
    rd.onload = () => { window.KD.kit = {name: f.name, text: String(rd.result)}; window.KD.kitState = {}; dash.draw('kitcheck'); };
    rd.onerror = () => { window.KD.kit = {name: f.name, bad: 'The file could not be read.'}; dash.draw('kitcheck'); };
    rd.readAsText(f);
  });
});

// Clear: forget the chosen file and its results (the decoded reference stays cached for the next file)
window.KD.setResetEnabled = (on) => document.querySelectorAll('#kit-reset').forEach((b) => { b.disabled = !on; });
document.querySelectorAll('#kit-reset').forEach((btn) => {
  btn.addEventListener('click', () => {
    window.KD.kit = null;
    window.KD.kitState = {};
    document.querySelectorAll('#kit-file').forEach((inp) => { inp.value = ''; });
    window.KD.setResetEnabled(false);
    dash.draw('kitcheck');
    document.querySelectorAll('#kit-choose').forEach((l) => l.focus && l.focus());
  });
});

window.KD.decodeRef = async (b64) => {
  if (window.KD.refBytes) return window.KD.refBytes;
  const bin = atob(b64.trim());
  const gz = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) gz[i] = bin.charCodeAt(i);
  const buf = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  window.KD.refBytes = window.KDM.parseRef(new Uint8Array(buf));
  return window.KD.refBytes;
};
// --- Relationship model and family tree, out to 6th cousins and 5th great-grandparents (full and half) ---
// Averages and ranges follow the Shared cM Project v4 (Bettinger, March 2020), grouped by how many generations
// (meioses) separate the two people; a half relationship shares about as much as a full one with one more meiosis.
// Each relationship is a normal curve (sd = range / 5), all with equal prior weight. A rough guide only.
window.KD.REL_M = {2: [2613, 1613, 3488], 3: [1741, 1201, 2282], 4: [866, 396, 1397], 5: [433, 102, 980], 6: [229, 41, 592], 7: [122, 14, 353], 8: [73, 0, 234], 9: [48, 0, 192], 10: [35, 0, 139], 11: [28, 0, 126], 12: [25, 0, 117], 13: [21, 0, 92], 14: [18, 0, 71], 15: [15, 0, 60]};
window.KD.relNames = (() => {
  const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];
  const ANC = ['Parent', 'Grandparent', 'Great-grandparent', 'Great-great-grandparent', '3rd great-grandparent', '4th great-grandparent', '5th great-grandparent'];
  const UNC = ['Uncle/aunt', 'Great-uncle/aunt', 'Great-grand uncle/aunt', 'Great-great-grand uncle/aunt', '3rd great-grand uncle/aunt', '4th great-grand uncle/aunt'];
  const low = (s) => s[0].toLowerCase() + s.slice(1);
  // j = generations up to the common ancestor(s); g = the match's generation above yours (0 = your generation)
  const label = (j, g, half) => {
    if (g === 0) return j === 1 ? (half ? 'Half sibling' : 'Sibling') : `${half ? 'Half ' : ''}${ORD[j - 1]} cousin`;
    const deg = j - 1 - g;
    if (deg === 0) return half ? 'Half ' + low(UNC[g - 1]) : UNC[g - 1];
    return `${ANC[g - 1]}'s ${half ? 'half ' : ''}${ORD[deg]} cousin`;
  };
  const anc = (j, plural) => ANC[j - 1] + (plural ? 's' : '');
  return {label, anc};
})();
window.KD.RELS = (() => {
  const N = window.KD.relNames, M = window.KD.REL_M, out = [];
  out.push({k: 'pc', label: 'Parent / child', mean: 3485, min: 2376, max: 3720, mrca: '— (direct line)', gen: 0, node: 'a1'});
  out.push({k: 'gp', label: 'Grandparent / grandchild', mean: 1754, min: 984, max: 2462, mrca: '— (direct line)', gen: 0, node: 'a2'});
  out.push({k: 'ggp', label: 'Great-grandparent / great-grandchild', mean: 887, min: 485, max: 1486, mrca: '— (direct line)', gen: 0, node: 'a3'});
  for (let j = 1; j <= 7; j++) {
    for (let g = 0; g <= j - 1; g++) {
      [false, true].forEach((half) => {
        const m = Math.min(15, 2 * j - g + (half ? 1 : 0)), s = M[m];
        out.push({k: `s${j}_${g}${half ? 'h' : ''}`, label: N.label(j, g, half), half, mean: s[0], min: s[1], max: s[2],
          mrca: N.anc(j, !half), gen: j, node: `s${j}_${g}`});
      });
    }
  }
  return out;
})();
window.KD.treeView = 'all';
window.KD.treeGenOn = true;

window.KD.renderRelationships = (box, match) => {
  box.replaceChildren();
  const KD = window.KD, N = KD.relNames;
  const probs = KD.relProbs(match.reliable);
  // list
  const h = document.createElement('h2'); h.textContent = `Possible relationships with ${match.sample}`; box.appendChild(h);
  const sub = document.createElement('p'); sub.className = 'kd-sub';
  sub.textContent = `Based on ${match.reliable} cM of reliable shared DNA in ${match.segments} segment${match.segments === 1 ? '' : 's'}.`;
  box.appendChild(sub);
  const list = document.createElement('div'); list.className = 'kd-rel';
  const head = document.createElement('div'); head.className = 'kd-relrow kd-relhead';
  ['Relationship', 'Probability', '', 'Most recent common ancestor(s)'].forEach((t) => { const c = document.createElement('div'); c.textContent = t; head.appendChild(c); });
  list.appendChild(head);
  const rows = probs.map((r) => {
    const row = document.createElement('div'); row.className = 'kd-relrow';
    const a = document.createElement('div'); a.textContent = r.label; if (r.half) { const q = document.createElement('span'); q.className = 'kd-halfdot'; q.textContent = 'half'; a.append(' ', q); }
    const b = document.createElement('div'); b.className = 'kd-relpct'; b.textContent = (r.p * 100).toFixed(1) + '%';
    const c = document.createElement('div'); c.className = 'kd-reltrack'; const f = document.createElement('div'); f.className = 'kd-relfill' + (r.half ? ' kd-half' : ''); f.style.width = Math.max(1.5, r.p * 100) + '%'; c.appendChild(f);
    const d = document.createElement('div'); d.className = 'kd-relmrca'; d.textContent = r.mrca;
    row.append(a, b, c, d); list.appendChild(row); return row;
  });
  box.appendChild(list);
  const SHOW = 5;
  if (rows.length > SHOW) {
    rows.slice(SHOW).forEach((r) => { r.hidden = true; });
    const more = document.createElement('button'); more.type = 'button'; more.className = 'kd-linkbtn';
    let open = false;
    const lab = () => { more.textContent = open ? 'Show fewer possible relationships ▴' : `Show ${rows.length - SHOW} more possible relationships ▾`; };
    lab();
    more.addEventListener('click', () => { open = !open; rows.slice(SHOW).forEach((r) => { r.hidden = !open; }); lab(); });
    box.appendChild(more);
  }

  // tree controls
  const ctl = document.createElement('div'); ctl.className = 'kd-treectl';
  const cl = document.createElement('label'); cl.className = 'kd-treechk';
  const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = KD.treeGenOn;
  cl.append(cb, ' Show probabilities for most recent common ancestor');
  const vl = document.createElement('label'); vl.className = 'kd-treeview';
  const vs = document.createElement('select'); vs.className = 'dash-select';
  [['all', 'All relationships'], ['full', 'Full relationships'], ['half', 'Half relationships']].forEach(([v, t]) => vs.appendChild(new Option(t, v)));
  vs.value = KD.treeView;
  const vb = document.createElement('b'); vb.textContent = 'View:';
  vl.append(vb, vs);
  ctl.append(cl, vl); box.appendChild(ctl);
  const wrap = document.createElement('div'); wrap.className = 'kd-treewrap'; box.appendChild(wrap);
  const note = document.createElement('p'); note.className = 'kd-sub';
  note.textContent = 'Percentages on the left add up the odds for each generation of most recent common ancestor in the chosen view. Purple lines trace the likeliest relationship; slate badges are half relationships. Odds follow Shared cM Project v4 ranges and are a rough guide: in a population with much shared old ancestry, distant matches can look closer than they are.';
  box.appendChild(note);
  cb.addEventListener('change', () => { KD.treeGenOn = cb.checked; draw(); });
  vs.addEventListener('change', () => { KD.treeView = vs.value; draw(); });

  // layout: column c, row r (row 7 = your generation, row 0 = 5th great-grandparents)
  const NS = 'http://www.w3.org/2000/svg';
  const CW = 205, X0 = 150, RH = 132, Y0 = 46, W = X0 + 8 * CW + 210, H = Y0 + 7 * RH + 50;
  const px = (c) => X0 + c * CW, py = (r) => Y0 + r * RH;
  const pos = {YOU: [0, 7]};
  for (let j = 1; j <= 7; j++) { pos['a' + j] = [j, 7 - j]; for (let g = 0; g < j; g++) pos[`s${j}_${g}`] = [j + 1, 7 - g]; }
  const up = {};
  up.a1 = 'YOU';
  for (let j = 1; j <= 7; j++) { if (j > 1) up['a' + j] = 'a' + (j - 1); up[`s${j}_${j - 1}`] = 'a' + j; for (let g = 0; g < j - 1; g++) up[`s${j}_${g}`] = `s${j}_${g + 1}`; }
  // edges drawn parent -> child; 'parentOf' maps child -> parent for drawing
  const parentOf = {YOU: 'a1'};
  for (let j = 1; j <= 7; j++) { if (j < 7) parentOf['a' + j] = 'a' + (j + 1); parentOf[`s${j}_${j - 1}`] = 'a' + j; for (let g = 0; g < j - 1; g++) parentOf[`s${j}_${g}`] = `s${j}_${g + 1}`; }
  delete parentOf.YOU; parentOf.YOU = 'a1';
  const pathTo = (node) => {
    const s = new Set(['YOU']); if (!node) return s;
    let m = /^a(\d)$/.exec(node);
    if (m) { for (let k = 1; k <= +m[1]; k++) s.add('a' + k); return s; }
    m = /^s(\d)_(\d)$/.exec(node); const j = +m[1], g = +m[2];
    for (let k = 1; k <= j; k++) s.add('a' + k);
    for (let q = g; q <= j - 1; q++) s.add(`s${j}_${q}`);
    return s;
  };
  const defaultLabel = (n, half) => {
    if (n === 'YOU') return 'You';
    let m = /^a(\d)$/.exec(n); if (m) return N.anc(+m[1], !half);
    m = /^s(\d)_(\d)$/.exec(n); return N.label(+m[1], +m[2], half);
  };
  // wrap text, also breaking after hyphens, so a label never runs into the next column
  const wrapTxt = (s, max) => {
    const toks = s.match(/[^\s-]+-?|-/g) || [s]; const lines = []; let line = '';
    let k = 0; const parts = []; s.replace(/[^\s-]+-?/g, (t, i) => { parts.push({t, sp: i > 0 && s[i - 1] === ' '}); return t; }); void toks; void k;
    parts.forEach(({t, sp}) => { const cand = line ? line + (sp ? ' ' : '') + t : t; if (line && cand.length > max) { lines.push(line); line = t; } else line = cand; });
    lines.push(line); return lines;
  };
  const clip = (s, max) => s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;

  const draw = () => {
    wrap.replaceChildren();
    const view = KD.treeView, inView = (r) => view === 'all' || (view === 'half' ? r.half : !r.half);
    const vp = probs.filter(inView);
    const byNode = {}; vp.forEach((r) => { if (r.node) (byNode[r.node] = byNode[r.node] || []).push(r); });
    const top = vp.find((r) => r.node);
    const path = pathTo(top && top.node);
    const genP = {}; vp.forEach((r) => { if (r.gen >= 1) genP[r.gen] = (genP[r.gen] || 0) + r.p; });
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'kd-tree');
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Family tree showing where the likeliest relationships sit: ' + vp.filter((r) => r.node).slice(0, 4).map((r) => `${r.label} ${(r.p * 100).toFixed(1)}%`).join(', '));
    wrap.appendChild(svg);
    const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; svg.appendChild(e); return e; };
    // generation odds
    if (KD.treeGenOn) {
      const genMax = Math.max(0, ...Object.values(genP));
      for (let j = 1; j <= 7; j++) {
        const p = genP[j] || 0; if (p < 0.005) continue;
        const [c, r] = pos['a' + j], y = py(r);
        el('text', {x: 14, y: y + 6, class: 'kd-tgen' + (p === genMax ? ' kd-tgenmax' : '')}, (p * 100).toFixed(1) + '%');
        el('line', {x1: 84, y1: y, x2: px(c) - 28, y2: y, class: 'kd-tdash'});
      }
    }
    // edges
    Object.entries(parentOf).forEach(([child, parent]) => {
      const on = path.has(child) && path.has(parent);
      const [pc, pr] = pos[parent], [cc, cr] = pos[child];
      const x1 = px(pc), y1 = py(pr), x2 = px(cc), y2 = py(cr), mid = y1 + RH / 2;
      const d = x1 === x2 ? `M${x1},${y1 + 20} L${x2},${y2 - 20}` : `M${x1},${y1 + 20} L${x1},${mid} L${x2},${mid} L${x2},${y2 - 20}`;
      el('path', {d, class: on ? 'kd-tedge kd-ton' : 'kd-tedge'});
    });
    // nodes
    Object.keys(pos).forEach((n) => {
      const [c, r] = pos[n], x = px(c), y = py(r), rels = (byNode[n] || []).slice().sort((a, b) => b.p - a.p), isYou = n === 'YOU';
      if (rels.length) el('circle', {cx: x, cy: y, r: 30, class: 'kd-tglow'});
      el('circle', {cx: x, cy: y, r: isYou ? 30 : 18, class: isYou ? 'kd-tyou' : (top && top.node === n ? 'kd-tnode kd-ttop' : 'kd-tnode')});
      if (isYou) { el('text', {x, y: y + 6, 'text-anchor': 'middle', class: 'kd-tyoutxt'}, 'YOU'); return; }
      if (!rels.length) {
        const lines = wrapTxt(defaultLabel(n, view === 'half'), 17);
        lines.forEach((ln, i) => el('text', {x: x + 30, y: y - (lines.length - 1) * 9 + i * 18 + 5, class: 'kd-tlabel'}, ln));
        return;
      }
      // one relationship: badge + wrapped label; two or more: badge + one clipped line each (full name on hover)
      const blocks = rels.map((rr) => rels.length > 1 ? [clip(rr.label, 21)] : wrapTxt(rr.label, 17));
      const bh = blocks.reduce((a, l) => a + 26 + l.length * 18 + 6, 0);
      let ty = y - Math.min(bh / 2, 54) + 22;
      rels.forEach((rr, k) => {
        const t = (rr.p * 100).toFixed(1) + '%', bw = 14 + t.length * 8.2;
        const g = document.createElementNS(NS, 'g'); svg.appendChild(g);
        const tt = document.createElementNS(NS, 'title'); tt.textContent = `${rr.label}: ${t}`; g.appendChild(tt);
        const add = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([a, v]) => e.setAttribute(a, v)); if (text != null) e.textContent = text; g.appendChild(e); };
        add('rect', {x: x + 36, y: ty - 22, width: bw, height: 22, rx: 11, class: rr.half ? 'kd-tbadge kd-half' : 'kd-tbadge'});
        add('text', {x: x + 36 + bw / 2, y: ty - 6, 'text-anchor': 'middle', class: 'kd-tbadgetxt'}, t);
        blocks[k].forEach((ln, i) => add('text', {x: x + 36, y: ty + 16 + i * 18, class: 'kd-tlabel' + (top === rr ? ' kd-tbold' : '')}, ln));
        ty += 26 + blocks[k].length * 18 + 6;
      });
    });
  };
  draw();
};

// --- Shared cM results: summary, possible relationships and an easy-to-read list of matches ---
window.KD.renderKit = (el, res, info) => {
  const KD = window.KD;
  el.replaceChildren();
  const p = (txt, cls) => { const e = document.createElement('p'); e.className = cls || 'kd-lede'; e.textContent = txt; el.appendChild(e); return e; };
  const top = res[0];
  const strong = res.filter((r) => r.reliable >= 7);
  p(`Compared ${info.used.toLocaleString()} SNPs from ${info.name} with all ${res.length} Kurdish Turkey samples.` +
    (top && top.reliable > 0 ? ` Your strongest match is ${top.sample}: ${top.reliable} cM reliable (${top.total} cM total) in ${top.segments} segment${top.segments === 1 ? '' : 's'}. ${strong.length} sample${strong.length === 1 ? '' : 's'} share 7 cM or more of reliable DNA with you.` : ' None of them share a reliable segment of 7 cM or more with you.'));
  if (info.used < 100000) p('Only a small part of your file overlaps the reference, so matches will be missed. This usually means the file is in build 38 (GRCh38) or not in 23andMe-style text format.', 'kd-caveat');
  if (top && top.reliable >= 400) p('One sample shares a lot of DNA with you, at the level of a close relative, or the same person tested twice.', 'kd-caveat');

  // possible relationships
  const relMatches = res.filter((r) => r.reliable > 0);
  let sel = null, relbox = null, relsec = null;
  if (relMatches.length) {
    relsec = document.createElement('div'); relsec.className = 'kd-relsec'; el.appendChild(relsec);
    const bar = document.createElement('div'); bar.className = 'kd-kitbar';
    const lab = document.createElement('label'); lab.textContent = 'Possible relationships for'; lab.className = 'kd-sub'; lab.htmlFor = 'rel-pick';
    sel = document.createElement('select'); sel.className = 'dash-select'; sel.id = 'rel-pick';
    relMatches.forEach((r) => sel.appendChild(new Option(`${r.sample} — ${r.reliable} cM`, r.sample)));
    const pick = relMatches.find((r) => r.sample === KD.relPick) || relMatches[0];
    sel.value = pick.sample;
    bar.append(lab, sel); relsec.appendChild(bar);
    relbox = document.createElement('div'); relbox.className = 'kd-relbox'; relsec.appendChild(relbox);
    KD.renderRelationships(relbox, pick);
    sel.addEventListener('change', () => { KD.relPick = sel.value; KD.renderRelationships(relbox, relMatches.find((r) => r.sample === sel.value)); });
  }

  // match list
  const rows = res.filter((r) => r.total > 0).sort((a, b) => b.reliable - a.reliable || b.total - a.total);
  const sec = document.createElement('div'); sec.className = 'kd-relsec'; el.appendChild(sec);
  const h = document.createElement('h2'); h.className = 'kd-mth'; h.textContent = 'Your top matches'; sec.appendChild(h);
  if (!rows.length) { const n = document.createElement('p'); n.className = 'kd-sub'; n.textContent = 'No shared segments of 7 cM or more with any sample.'; sec.appendChild(n); return; }
  const leg = document.createElement('div'); leg.className = 'kd-mtleg';
  const li = (cls, txt) => { const s = document.createElement('span'); const i = document.createElement('i'); i.className = cls; s.append(i, txt); leg.appendChild(s); };
  li('kd-mtsw', 'Reliable shared DNA (counts towards the relationship)');
  li('kd-mtsw kd-mtsw2', 'Probably false (crosses a centromere or a known hotspot)');
  sec.appendChild(leg);
  const list = document.createElement('div'); list.className = 'kd-mt'; sec.appendChild(list);
  const max = Math.max(...rows.map((r) => r.total)) || 1;
  const SHOW = 10; let shown = 0;
  const fmt = (s) => `chr${s.chr} · ${(s.start / 1e6).toFixed(1)}–${(s.end / 1e6).toFixed(1)} Mb · ${s.cM} cM`;
  const addRow = (r, i) => {
    const row = document.createElement('div'); row.className = 'kd-mtrow' + (i === 0 ? ' kd-mttop' : '');
    const rk = document.createElement('div'); rk.className = 'kd-mtrank'; rk.textContent = i + 1;
    const main = document.createElement('div'); main.className = 'kd-mtmain';
    const line1 = document.createElement('div'); line1.className = 'kd-mtline1';
    const nm = document.createElement('span'); nm.className = 'kd-mtname'; nm.textContent = r.sample;
    const cm = document.createElement('span'); cm.className = 'kd-mtcm';
    const big = document.createElement('b'); big.textContent = `${r.reliable} cM`;
    cm.append(big, r.total > r.reliable ? ` reliable · ${r.total} cM total` : ' shared');
    line1.append(nm, cm);
    const track = document.createElement('div'); track.className = 'kd-mttrack'; track.setAttribute('role', 'img');
    track.setAttribute('aria-label', `${r.sample}: ${r.reliable} cM reliable of ${r.total} cM total`);
    const f1 = document.createElement('div'); f1.className = 'kd-mtfill'; f1.style.width = (r.reliable * 100 / max) + '%';
    const f2 = document.createElement('div'); f2.className = 'kd-mtfill kd-mtfill2'; f2.style.width = ((r.total - r.reliable) * 100 / max) + '%';
    track.append(f1, f2);
    const line3 = document.createElement('div'); line3.className = 'kd-mtline3';
    const best = KD.relProbs(r.reliable)[0];
    if (r.reliable > 0 && best) {
      const chip = document.createElement('span'); chip.className = 'kd-mtrel' + (best.half ? ' kd-half' : '');
      chip.textContent = `Likely ${best.label[0].toLowerCase() + best.label.slice(1)} or similar`; chip.title = `${best.label}: ${(best.p * 100).toFixed(1)}%. Pick See relationships for all the options.`;
      line3.appendChild(chip);
    } else {
      const chip = document.createElement('span'); chip.className = 'kd-mtrel kd-mtrel0'; chip.textContent = 'Probably not a real match'; line3.appendChild(chip);
    }
    const meta = document.createElement('span'); meta.className = 'kd-mtmeta';
    meta.textContent = `${r.segments} segment${r.segments === 1 ? '' : 's'} · largest ${r.largest} cM` + (r.small ? ` · ${r.small} cM in small (3–7 cM) pieces` : '');
    line3.appendChild(meta);
    const btns = document.createElement('span'); btns.className = 'kd-mtbtns';
    const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'kd-linkbtn kd-simtoggle';
    const segs = document.createElement('div'); segs.className = 'kd-mtsegs'; segs.hidden = true;
    r.segs.forEach((s) => { const c = document.createElement('span'); c.className = 'kd-mtseg' + (s.flag ? ' kd-mtsegbad' : ''); c.textContent = fmt(s) + (s.flag ? ` · likely false: ${s.flag}` : ''); segs.appendChild(c); });
    const sync = () => { tg.textContent = segs.hidden ? 'Show segments ▾' : 'Hide segments ▴'; tg.setAttribute('aria-expanded', String(!segs.hidden)); };
    tg.addEventListener('click', () => { segs.hidden = !segs.hidden; sync(); }); sync();
    btns.appendChild(tg);
    if (sel && r.reliable > 0) {
      const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'kd-linkbtn kd-simtoggle'; rb.textContent = 'See relationships ↑';
      rb.addEventListener('click', () => { sel.value = r.sample; KD.relPick = r.sample; KD.renderRelationships(relbox, r); relsec.scrollIntoView({behavior: 'smooth', block: 'start'}); });
      btns.appendChild(rb);
    }
    line3.appendChild(btns);
    main.append(line1, track, line3, segs);
    row.append(rk, main);
    list.insertBefore(row, more.isConnected ? more : null);
  };
  const more = document.createElement('button'); more.type = 'button'; more.className = 'kd-linkbtn kd-mtmore';
  const fill = (n) => { rows.slice(shown, n).forEach((r, k) => addRow(r, shown + k)); shown = Math.min(n, rows.length); if (shown < rows.length) { more.textContent = `Show all ${rows.length} matches ▾`; if (!more.isConnected) list.appendChild(more); } else more.remove(); };
  more.addEventListener('click', () => fill(rows.length));
  fill(SHOW);
  const nt = document.createElement('p'); nt.className = 'kd-sub';
  nt.textContent = 'Reliable cM leaves out segments that cross a centromere or sit in the chr15 or HLA hotspots, which often match by chance. The relationship shown is only the single likeliest one; pick a sample above for the full list.';
  sec.appendChild(nt);
};

// --- Weighted relationship odds (closer to how MyHeritage ranks them) ---
// Adds the "downward" relationships (cousin's child, cousin's grandchild, nephew/niece) and gives each
// relationship a prior weight. Densities follow the Shared cM Project v4 averages and ranges for the number
// of meioses. Weights fitted to MyHeritage's published odds for a 10 cM and a 78.8 cM match. A rough guide only.
window.KD.REL_M[16] = [13, 0, 50];
window.KD.REL_PRIOR = {2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1.42, 8: 1.35, 9: 1.16, 10: 0.67, 11: 1.05, 12: 1.42, 13: 1.1, 14: 0.67, 15: 0.7, 16: 0.52};
window.KD.REL_REMOVAL = [1, 1, 0.385, 0.086, 0.03, 0.02, 0.01];
window.KD.REL_HALF = 0.106;
window.KD.REL_MAX = 13;  // like MyHeritage: show at most 13 options, odds re-scaled to add up to 100%
window.KD.RELS = (() => {
  const KD = window.KD, N = KD.relNames, M = KD.REL_M, out = [];
  const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'];
  const pr = (m, rem, half) => (KD.REL_PRIOR[m] || 1) * (KD.REL_REMOVAL[rem] || 0.02) * (half ? KD.REL_HALF : 1);
  out.push({k: 'pc', label: 'Parent / child', mean: 3485, min: 2376, max: 3720, mrca: '— (direct line)', gen: 0, node: 'a1', prior: 1});
  out.push({k: 'gp', label: 'Grandparent / grandchild', mean: 1754, min: 984, max: 2462, mrca: '— (direct line)', gen: 0, node: 'a2', prior: 1});
  out.push({k: 'ggp', label: 'Great-grandparent / great-grandchild', mean: 887, min: 485, max: 1486, mrca: '— (direct line)', gen: 0, node: 'a3', prior: 1});
  for (let j = 1; j <= 7; j++) {
    for (let g = 0; g <= j - 1; g++) {
      [false, true].forEach((half) => {
        const m = Math.min(16, 2 * j - g + (half ? 1 : 0)), s = M[m];
        out.push({k: `s${j}_${g}${half ? 'h' : ''}`, label: N.label(j, g, half), half, mean: s[0], min: s[1], max: s[2],
          mrca: N.anc(j, !half), gen: j, node: `s${j}_${g}`, prior: pr(m, g, half)});
      });
    }
    for (let d = 1; d <= 2; d++) {
      [false, true].forEach((half) => {
        const m = 2 * j + d + (half ? 1 : 0); if (m > 16 || j + d > 7) return;
        const s = M[m];
        let label;
        if (j === 1) label = (half ? 'Half ' : '') + (d === 1 ? (half ? 'nephew/niece' : 'Nephew/niece') : (half ? 'great-nephew/niece' : 'Great-nephew/niece'));
        else label = `${half ? 'Half ' : ''}${ORD[j - 1]} cousin's ${d === 1 ? 'child' : 'grandchild'}`;
        out.push({k: `d${j}_${d}${half ? 'h' : ''}`, label, half, mean: s[0], min: s[1], max: s[2], mrca: N.anc(j, !half), gen: j, node: null, prior: pr(m, d, half)});
      });
    }
  }
  return out;
})();
window.KD.relProbs = (cm) => {
  const L = window.KD.RELS.map((g) => {
    const sd = Math.max(5, (g.max - g.min) / 5), z = (cm - g.mean) / sd;
    const ok = cm >= g.min - sd && cm <= g.max + sd / 2;
    return {...g, w: ok ? (g.prior || 1) * Math.exp(-0.5 * z * z) / sd : 0};
  });
  const tot = L.reduce((a, x) => a + x.w, 0) || 1;
  const keep = L.map((x) => ({...x, p: x.w / tot})).filter((x) => x.p >= 0.005).sort((a, b) => b.p - a.p).slice(0, window.KD.REL_MAX || 13);
  const kt = keep.reduce((a, x) => a + x.p, 0) || 1;
  return keep.map((x) => ({...x, p: x.p / kt}));
};

dash.draw('kitcheck', (el) => {
  const K = window.KD.kit, S = window.KD.kitState;
  if (!K) { el.textContent = 'No file chosen yet.'; return; }
  if (K.bad) { el.textContent = K.bad; return; }
  const ref = dash.data('ref');
  if (ref.status === 'loading') { el.textContent = `Loading the reference samples (about 23 MB) before checking ${K.name}…`; return; }
  if (ref.status !== 'ok') { el.textContent = ref.status === 'error' ? 'The reference samples could not be loaded.' : '—'; return; }
  if (S.error) { el.textContent = S.error; return; }
  if (S.result) { window.KD.renderKit(el, S.result, S.info); return; }
  if (S.busy) return;
  S.busy = true;
  el.textContent = `Comparing ${K.name} with 116 samples… this takes a few seconds.`;
  setTimeout(async () => {
    try {
      const R = await window.KD.decodeRef(ref.data);
      const kit = window.KDM.parseKit(K.text, R);
      if (kit.used === 0) throw new Error('No usable SNPs were found in this file. It needs to be a raw DNA text file with rsid, chromosome, position and genotype columns (build 37).');
      const res = window.KDM.compare(R, kit);
      if (window.KD.kit !== K) return;
      window.KD.kitState = {result: res, info: {used: kit.used, name: K.name}};
    } catch (e) {
      if (window.KD.kit !== K) return;
      window.KD.kitState = {error: String(e && e.message || e)};
    }
    dash.draw('kitcheck');
  }, 30);
});

// --- Look up one sample across the four periods ---
window.KD.lookupQuery = '';
document.querySelectorAll('#lookup-input').forEach((inp) => {
  inp.addEventListener('input', () => { window.KD.lookupQuery = inp.value; dash.draw('lookup'); });
});
document.querySelectorAll('#lookup-clear').forEach((btn) => {
  btn.addEventListener('click', () => {
    window.KD.lookupQuery = '';
    document.querySelectorAll('#lookup-input').forEach((inp) => { inp.value = ''; inp.focus(); });
    dash.draw('lookup');
  });
});

dash.draw('lookuplist', (el) => {
  const d = dash.data('samples');
  el.replaceChildren(...(d.status === 'ok' ? d.data : []).map((r) => { const o = document.createElement('option'); o.value = r.sample; return o; }));
});

dash.draw('lookup', (el) => {
  const q = (window.KD.lookupQuery || '').trim().toUpperCase();
  el.replaceChildren();
  if (!q) return;
  const base = dash.data('samples');
  if (base.status !== 'ok') { el.textContent = base.status === 'error' ? 'The samples could not be loaded.' : 'Loading samples…'; return; }
  const ids = base.data.map((r) => r.sample);
  let id = ids.find((s) => s.toUpperCase() === q);
  const partial = id ? [id] : ids.filter((s) => s.toUpperCase().includes(q));
  if (!id && partial.length === 1) id = partial[0];
  if (!id) {
    const p = document.createElement('p'); p.className = 'kd-sub';
    p.textContent = partial.length ? `${partial.length} samples match “${window.KD.lookupQuery.trim()}”. Keep typing or pick one from the list: ${partial.slice(0, 8).join(', ')}${partial.length > 8 ? ', …' : ''}` : `No sample matches “${window.KD.lookupQuery.trim()}”.`;
    el.appendChild(p);
    return;
  }
  const title = document.createElement('p'); title.className = 'kd-lede';
  const b = document.createElement('b'); b.textContent = id; title.append('Results for ', b);
  el.appendChild(title);
  ['neo', 'bronze', 'iron', 'medieval'].forEach((p) => {
    const c = window.KD.P[p], d = dash.data(c.ds);
    const box = document.createElement('div'); box.className = 'kd-lookper';
    const head = document.createElement('div'); head.className = 'kd-lookhead';
    head.append(window.KD.periodNames[p]);
    el.appendChild(box); box.appendChild(head);
    if (d.status !== 'ok') { const s = document.createElement('span'); s.textContent = d.status === 'error' ? 'could not load' : 'loading…'; head.appendChild(s); return; }
    const r = d.data.find((x) => x.sample === id);
    if (!r) { const s = document.createElement('span'); s.textContent = 'not in this model'; head.appendChild(s); return; }
    const dist = document.createElement('span');
    const dv = document.createElement('b'); dv.textContent = r.distance;
    dist.append('fit distance ', dv); head.appendChild(dist);
    const bar = document.createElement('div'); bar.className = 'kd-lookbar';
    bar.setAttribute('role', 'img');
    const tot = c.main.reduce((a, m) => a + window.KD.val(c, r, m.k), 0) || 100;
    c.main.forEach((m, i) => {
      const v = window.KD.val(c, r, m.k); if (v <= 0) return;
      const seg = document.createElement('div'); seg.style.width = (v * 100 / tot) + '%'; seg.style.background = window.KD.color(i);
      seg.title = `${m.label} ${d3.format('.1f')(v)}%`;
      bar.appendChild(seg);
    });
    bar.setAttribute('aria-label', `${window.KD.periodNames[p]} breakdown for ${id}: ` + c.main.map((m) => `${m.label} ${d3.format('.1f')(window.KD.val(c, r, m.k))}%`).join(', '));
    box.appendChild(bar);
    const vals = document.createElement('div'); vals.className = 'kd-lookvals';
    c.main.slice(0, -1).forEach((m, i) => {
      const s = document.createElement('span'); const sw = document.createElement('i'); sw.style.background = window.KD.color(i);
      const v = document.createElement('b'); v.textContent = r[m.k];
      s.append(sw, m.label + ' ', v, '%'); vals.appendChild(s);
    });
    c.minor.forEach((m) => {
      if (!(+r[m.k] > 0)) return;
      const s = document.createElement('span'); const sw = document.createElement('i'); sw.style.background = window.KD.color(5);
      const v = document.createElement('b'); v.textContent = r[m.k];
      s.append(sw, m.label + ' ', v, '%'); vals.appendChild(s);
    });
    box.appendChild(vals);
  });
});
