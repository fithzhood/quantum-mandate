// Quantum Mandate: the invented world.
// The 20 factions keep their slots in the game (ids, people, traits, cultures), but the
// map is generated from a seed, and countries and faiths get invented names. Everything is
// rebuilt from state.world.seed, so a save only needs the seed.
// Loaded after quantum-mandate-data.js, -map.js and -leaders.js, before quantum-mandate.js.

const FICTION = (function () {
  'use strict';

  // ---------------------------------------------------------------- the real world, kept aside
  const REAL = {
    map: { w: WORLD_MAP.w, h: WORLD_MAP.h, neutral: WORLD_MAP.neutral, grat: WORLD_MAP.grat, regions: WORLD_MAP.regions },
    names: {}, codes: {}, neighbors: {}, faiths: {}
  };
  REGIONS.forEach(r => { REAL.names[r.id] = r.name; REAL.codes[r.id] = r.code; });
  for (const k in NEIGHBORS) REAL.neighbors[k] = NEIGHBORS[k].slice();
  TRADITIONS.forEach(x => { REAL.faiths[x.id] = x.name; });

  const FAITHS = {
    chr: { it: 'Chiesa del Faro', en: 'Church of the Beacon' },
    isl: { it: 'Via del Sigillo', en: 'Way of the Seal' },
    hin: { it: 'Cerchio delle Mille Forme', en: 'Circle of a Thousand Forms' },
    bud: { it: 'Sentiero Quieto', en: 'Quiet Path' }
  };

  // invented country names, one sound per culture of the leaders' name pools
  const SOUNDS = {
    anglo: [['Ash', 'Bram', 'Calder', 'Dun', 'Elm', 'Har', 'Kes', 'Mor', 'Wex', 'Thorn', 'Gale', 'Pell'], ['mere', 'wick', 'vale', 'moor', 'hollow', 'reach', 'fold', 'ford', 'stead']],
    latam: [['Val', 'San', 'Cor', 'Mira', 'Sol', 'Ri', 'Mon', 'Ve', 'Ta', 'Lu', 'Ara', 'Que'], ['doria', 'vera', 'lena', 'rada', 'quero', 'mar', 'nilla', 'basco', 'tierra']],
    europe: [['Vel', 'Ost', 'Bran', 'Kar', 'Ar', 'Gra', 'Tir', 'Sel', 'Dra', 'Lor', 'Vis', 'Hal'], ['enia', 'avia', 'heim', 'burg', 'ovia', 'ania', 'ica', 'mark', 'eny']],
    mena: [['Qa', 'Ze', 'Su', 'Ha', 'Ma', 'Ba', 'Ka', 'Na', 'Ra', 'Ya', 'Sa', 'Ta'], ['rim', 'dar', 'sar', 'hal', 'mira', 'zan', 'qir', 'bah', 'ruun']],
    africa: [['Ko', 'Ma', 'Nya', 'Zu', 'Ta', 'Ba', 'Ki', 'Lo', 'Mbe', 'Ou', 'Se', 'Wa'], ['ndu', 'lawi', 'tanga', 'bari', 'mbe', 'goro', 'kesi', 'dama', 'runi']],
    southasia: [['Ra', 'Su', 'Vi', 'Ka', 'Ma', 'Pa', 'Dha', 'Na', 'Sri', 'Ha', 'Ja', 'Te'], ['pur', 'desh', 'vati', 'garh', 'lanka', 'nadu', 'shara', 'mala', 'kot']],
    eastasia: [['Han', 'Shi', 'Yo', 'Ka', 'Ryu', 'Mei', 'Ten', 'Sei', 'Lan', 'Kou', 'Jin', 'Hoa'], ['ren', 'zhou', 'sho', 'kai', 'ning', 'gawa', 'shan', 'tou', 'mon']],
    seasia: [['Ta', 'Su', 'Ma', 'Lu', 'Pa', 'Si', 'Ba', 'Ke', 'Ra', 'Wa', 'Da', 'Nu'], ['nao', 'wesi', 'laya', 'pura', 'mbang', 'tara', 'kong', 'sari', 'buan']]
  };

  // ---------------------------------------------------------------- random numbers from the seed
  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------------------------------------------------------- the map
  // the grid: generation 1 (saves made before v68) used 250 x 112, generation 2 a finer one
  const W = 1000, H = 453.7;
  let C = 250, R = 112, CS = 4, OY = (H - R * CS) / 2, N = C * R;
  function grid(gen) {
    if (gen >= 2) { C = 320; R = 145; } else { C = 250; R = 112; }
    CS = W / C; OY = (H - R * CS) / 2; N = C * R;
  }

  function valueNoise(rnd, scale) {
    const gw = Math.ceil(C / scale) + 2, gh = Math.ceil(R / scale) + 2;
    const g = new Float32Array(gw * gh);
    for (let i = 0; i < g.length; i++) g[i] = rnd();
    return function (x, y) {
      const fx = x / scale, fy = y / scale, x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const v = (i, j) => g[j * gw + i];
      const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx;
      const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx;
      return a + (b - a) * sy;
    };
  }

  function components(mask, value) {
    const comp = new Int32Array(N).fill(-1);
    const list = [];
    for (let i = 0; i < N; i++) {
      if (mask[i] !== value || comp[i] >= 0) continue;
      const cells = [i];
      comp[i] = list.length;
      for (let k = 0; k < cells.length; k++) {
        const c = cells[k], x = c % C, y = (c - x) / C;
        const nb = [x > 0 ? c - 1 : -1, x < C - 1 ? c + 1 : -1, y > 0 ? c - C : -1, y < R - 1 ? c + C : -1];
        for (const n of nb) if (n >= 0 && mask[n] === value && comp[n] < 0) { comp[n] = list.length; cells.push(n); }
      }
      list.push(cells);
    }
    return { comp: comp, list: list };
  }

  function makeLand(rnd, frac) {
    const n1 = valueNoise(rnd, 22), n2 = valueNoise(rnd, 9), n3 = valueNoise(rnd, 4);
    const bumps = [];
    const conts = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < conts; k++) {
      const cx = C * (0.1 + 0.8 * (k + 0.15 + rnd() * 0.7) / conts), cy = R * (0.22 + 0.56 * rnd()), s = 10 + rnd() * 10;
      const parts = 3 + Math.floor(rnd() * 4);
      for (let j = 0; j < parts; j++) bumps.push({ x: cx + (rnd() - 0.5) * s * 2.6, y: cy + (rnd() - 0.5) * s * 2.2, r: s * (0.45 + rnd() * 0.45) });
    }
    // a scatter of islands
    for (let j = 0; j < 4; j++) bumps.push({ x: C * (0.08 + 0.84 * rnd()), y: R * (0.15 + 0.7 * rnd()), r: 3 + rnd() * 3 });
    const f = new Float32Array(N);
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
      let v = 0;
      for (const b of bumps) { const dx = x - b.x, dy = y - b.y; v += Math.exp(-(dx * dx + dy * dy) / (2 * b.r * b.r)); }
      v = Math.min(v, 1) + (n1(x, y) - 0.5) * 0.9 + (n2(x, y) - 0.5) * 0.45 + (n3(x, y) - 0.5) * 0.2;
      const ex = Math.min(x, C - 1 - x) / (C * 0.07), ey = Math.min(y, R - 1 - y) / (R * 0.13);
      v -= Math.max(0, 1 - Math.min(ex, ey)) * 2;
      f[y * C + x] = v;
    }
    const sorted = Array.from(f).sort((a, b) => a - b);
    const thr = sorted[Math.floor(N * (1 - frac))];
    const land = new Uint8Array(N);
    for (let i = 0; i < N; i++) land[i] = f[i] > thr ? 1 : 0;
    // no specks of land, no small lakes
    components(land, 1).list.forEach(cells => { if (cells.length < 45) cells.forEach(c => { land[c] = 0; }); });
    components(land, 0).list.forEach(cells => {
      const edge = cells.some(c => { const x = c % C, y = (c - x) / C; return x === 0 || y === 0 || x === C - 1 || y === R - 1; });
      if (!edge && cells.length < 120) cells.forEach(c => { land[c] = 1; });
    });
    return land;
  }

  // ---------------------------------------------------------------- generation 2: continents
  // gradient noise, smoother than the value noise above
  function perlin(rnd) {
    const perm = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256);
    const p = []; for (let i = 0; i < 256; i++) p.push(i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    for (let i = 0; i < 256; i++) { const a = rnd() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
    return function (x, y) {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
      const g = (i, j, dx, dy) => { const k = perm[perm[(xi + i) & 255] + ((yi + j) & 255)]; return gx[k] * dx + gy[k] * dy; };
      const a = g(0, 0, xf, yf), b = g(1, 0, xf - 1, yf), c = g(0, 1, xf, yf - 1), d = g(1, 1, xf - 1, yf - 1);
      return 1.4 * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
    };
  }
  function fbm(n, x, y, oct) {
    let s = 0, amp = 0.5, f = 1;
    for (let o = 0; o < oct; o++) { s += amp * n(x * f, y * f); f *= 2.03; amp *= 0.5; }
    return s;
  }
  // Plates: the sea floor and the continents are plates grown from scattered seeds. A few
  // neighbouring plates make a continent; where plates meet rise mountains (between two
  // continental ones, and along a coast) or island arcs (between two oceanic ones).
  function neighbours4(c) { const x = c % C; return [x > 0 ? c - 1 : -1, x < C - 1 ? c + 1 : -1, c >= C ? c - C : -1, c + C < N ? c + C : -1]; }
  function blur(f, r) {
    const tmp = new Float32Array(N), out = new Float32Array(N);
    for (let y = 0; y < R; y++) { let s = 0, n = 0; for (let x = -r; x < C + r; x++) { if (x + r < C) { s += f[y * C + x + r]; n++; } if (x - r - 1 >= 0) { s -= f[y * C + x - r - 1]; n--; } if (x >= 0 && x < C) tmp[y * C + x] = s / n; } }
    for (let x = 0; x < C; x++) { let s = 0, n = 0; for (let y = -r; y < R + r; y++) { if (y + r < R) { s += tmp[(y + r) * C + x]; n++; } if (y - r - 1 >= 0) { s -= tmp[(y - r - 1) * C + x]; n--; } if (y >= 0 && y < R) out[y * C + x] = s / n; } }
    return out;
  }
  function distFrom(mark, max) {
    const d = new Float32Array(N).fill(max), q = [];
    for (let c = 0; c < N; c++) if (mark[c]) { d[c] = 0; q.push(c); }
    for (let i = 0; i < q.length; i++) { const c = q[i]; if (d[c] >= max - 1) continue; for (const m of neighbours4(c)) if (m >= 0 && d[m] > d[c] + 1) { d[m] = d[c] + 1; q.push(m); } }
    return d;
  }
  function makeContinents(rnd) {
    const nW = perlin(rnd), nV = perlin(rnd), nD = perlin(rnd), nP = perlin(rnd);
    // the plates
    const P = 34 + Math.floor(rnd() * 10);
    const seeds = [];
    for (let tries = 0; seeds.length < P && tries < 5000; tries++) {
      const x = Math.floor(rnd() * C), y = Math.floor(rnd() * R);
      if (seeds.some(s => { const sx = s % C, sy = (s - sx) / C; return Math.hypot(sx - x, (sy - y) * 1.3) < 24; })) continue;
      seeds.push(y * C + x);
    }
    const all = new Uint8Array(N).fill(1);
    const plate = grow(all, seeds, (x, y) => (fbm(nP, x * 0.04, y * 0.04, 3) + 0.5) * 1.4, seeds.map(() => 0.6 + rnd() * 0.8));
    const n = seeds.length, area = new Array(n).fill(0), adj = [];
    for (let k = 0; k < n; k++) adj.push(new Set());
    for (let c = 0; c < N; c++) { area[plate[c]]++; for (const m of neighbours4(c)) if (m >= 0 && plate[m] !== plate[c]) adj[plate[c]].add(plate[m]); }
    const cen = seeds.map(s => [s % C, Math.floor(s / C)]);
    // plates that reach the edge of the map stay sea: no continent is cut by the frame
    const rim = new Array(n).fill(false);
    for (let c = 0; c < N; c++) { const x = c % C, y = (c - x) / C; if (x < 12 || y < 11 || x >= C - 12 || y >= R - 11) rim[plate[c]] = true; }
    // continents: three to five cores far apart, then neighbouring plates join them
    const k = 4 + Math.floor(rnd() * 3);
    const target = N * (0.27 + rnd() * 0.04);
    let bridged = false;
    const cont = new Array(n).fill(-1);
    const inner = i => cen[i][0] > C * 0.12 && cen[i][0] < C * 0.88 && cen[i][1] > R * 0.2 && cen[i][1] < R * 0.8;
    let cores = [];
    let pool = cen.map((c, i) => i).filter(i => inner(i) && !rim[i]);
    if (pool.length < 3) pool = cen.map((c, i) => i).filter(inner);
    cores.push(pool[Math.floor(rnd() * pool.length)]);
    while (cores.length < k) {
      let best = -1, bd = -1;
      pool.forEach(i => { if (cores.indexOf(i) >= 0) return; const d = Math.min.apply(null, cores.map(j => Math.hypot(cen[i][0] - cen[j][0], (cen[i][1] - cen[j][1]) * 1.6))) * (0.6 + rnd() * 0.8); if (d > bd) { bd = d; best = i; } });
      if (best < 0) break;
      cores.push(best);
    }
    let land = 0;
    cores.forEach((p, i) => { cont[p] = i; land += area[p]; });
    const grab = cores.map((c, i) => (i === 0 ? 2.4 : i === 1 ? 1.3 : 0.4 + rnd() * 0.8));   // continents grow at different speeds
    for (let guard = 0; land < target && guard < 200; guard++) {
      let tot = grab.reduce((a, b) => a + b, 0), r = rnd() * tot, ci = 0;
      while (r > grab[ci]) { r -= grab[ci]; ci++; }
      const cand = [];
      for (let p = 0; p < n; p++) {
        if (cont[p] >= 0 || rim[p]) continue;
        const mine = [...adj[p]].some(q => cont[q] === ci), other = [...adj[p]].some(q => cont[q] >= 0 && cont[q] !== ci);
        if (mine && (!other || !bridged && rnd() < 0.03)) cand.push(p);   // seas between continents, one isthmus at most
      }
      if (!cand.length) { grab[ci] = 0.05; continue; }
      const p = cand[Math.floor(rnd() * cand.length)];
      if ([...adj[p]].some(q => cont[q] >= 0 && cont[q] !== ci)) bridged = true;
      cont[p] = ci; land += area[p];
    }
    // plate motion decides what rises at each border
    const mv = seeds.map(() => { const a = rnd() * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; });
    const mount = new Uint8Array(N), arc = new Uint8Array(N);
    const arcPair = {};
    for (let c = 0; c < N; c++) {
      const a = plate[c];
      for (const m of neighbours4(c)) {
        if (m < 0 || plate[m] === a) continue;
        const b = plate[m];
        const dx = cen[b][0] - cen[a][0], dy = cen[b][1] - cen[a][1], L = Math.hypot(dx, dy) || 1;
        const conv = ((mv[a][0] - mv[b][0]) * dx + (mv[a][1] - mv[b][1]) * dy) / L;   // > 0: they push together
        if (conv < 0.15) continue;
        if (cont[a] >= 0 || cont[b] >= 0) mount[c] = 1;
        else { const key = Math.min(a, b) + '-' + Math.max(a, b); if (arcPair[key] == null) arcPair[key] = rnd() < 0.45; if (arcPair[key]) arc[c] = 1; }
      }
    }
    const dM = distFrom(mount, 8), dA = distFrom(arc, 6);
    const base = new Float32Array(N);
    for (let c = 0; c < N; c++) base[c] = cont[plate[c]] >= 0 ? 1 : 0;
    const soft = blur(blur(base, 4), 3);
    const f = new Float32Array(N), ridge = new Float32Array(N);
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
      const c = y * C + x;
      // the coast: the continental plates, blurred, sampled on warped coordinates, broken by noise
      const wx = Math.round(x + 12 * fbm(nW, x * 0.025, y * 0.025, 4)), wy = Math.round(y + 9 * fbm(nV, x * 0.025 + 40, y * 0.025 + 9, 4));
      const sc = soft[Math.max(0, Math.min(R - 1, wy)) * C + Math.max(0, Math.min(C - 1, wx))];
      let v = sc + 0.4 * fbm(nD, x * 0.05, y * 0.05, 6) + 0.12 * fbm(nP, x * 0.18 + 11, y * 0.18 + 5, 3);
      v += 0.22 * Math.max(0, 1 - dM[c] / 6);                                     // mountains lift the land
      v += 0.75 * Math.max(0, 1 - dA[c] / 3) * (fbm(nD, x * 0.16 + 70, y * 0.16, 2) > -0.05 ? 1 : 0.2);   // island arcs
      const ex = Math.min(x, C - 1 - x) / (C * 0.05), ey = Math.min(y, R - 1 - y) / (R * 0.09);
      v -= Math.max(0, 1 - Math.min(ex, ey)) * 2.5;
      f[c] = v;
      ridge[c] = Math.max(0, 1 - dM[c] / 3);
    }
    const sorted = Array.from(f).sort((a, b) => a - b);
    const thr = sorted[Math.floor(N * (1 - land / N))];
    const out = new Uint8Array(N);
    for (let i = 0; i < N; i++) out[i] = f[i] > thr ? 1 : 0;
    components(out, 1).list.forEach(cells => { if (cells.length < 14) cells.forEach(c => { out[c] = 0; }); });
    components(out, 0).list.forEach(cells => {
      const edge = cells.some(c => { const x = c % C, y = (c - x) / C; return x === 0 || y === 0 || x === C - 1 || y === R - 1; });
      if (!edge && cells.length < 160) cells.forEach(c => { out[c] = 1; });
    });
    return { land: out, ridge: ridge };
  }

  // a plain binary heap of [cost, cell]
  function heapPush(h, c, d) { h.push([d, c]); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; const t = h[p]; h[p] = h[i]; h[i] = t; i = p; } }
  function heapPop(h) { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; const t = h[m]; h[m] = h[i]; h[i] = t; i = m; } } return top; }

  function grow(land, seeds, rough, weight) {
    const owner = new Int32Array(N).fill(-1);
    const cost = new Float64Array(N).fill(Infinity);
    const heap = [];
    seeds.forEach((s, k) => { owner[s] = k; cost[s] = 0; heapPush(heap, s, 0); });
    while (heap.length) {
      const [d, c] = heapPop(heap);
      if (d > cost[c]) continue;
      const x = c % C;
      const nb = [x > 0 ? c - 1 : -1, x < C - 1 ? c + 1 : -1, c >= C ? c - C : -1, c + C < N ? c + C : -1];
      for (const m of nb) {
        if (m < 0 || !land[m]) continue;
        const mx = m % C, my = (m - mx) / C;
        const step = 1 + (rough ? rough(mx, my) * 1.8 : 0);
        const nd = d + (weight ? step / weight[owner[c]] : step);
        if (nd < cost[m]) { cost[m] = nd; owner[m] = owner[c]; heapPush(heap, m, nd); }
      }
    }
    return owner;
  }

  // 20 countries: seeds spread over the big lands, moved to the middle of their country
  // a few times so sizes even out, then borders grown with a little roughness
  function partition(rnd, land, n, ridge) {
    const comps = components(land, 1).list.sort((a, b) => b.length - a.length);
    const totalAll = comps.reduce((s, c) => s + c.length, 0);
    const big = comps.filter(c => c.length >= totalAll / n * 0.45);
    const total = big.reduce((s, c) => s + c.length, 0);
    const exact = big.map(c => n * c.length / total);
    const quota = exact.map(Math.floor).map(q => Math.max(1, q));
    while (quota.reduce((s, q) => s + q, 0) < n) {
      let bi = 0, bv = -Infinity;
      exact.forEach((e, i) => { const v = e - quota[i]; if (v > bv) { bv = v; bi = i; } });
      quota[bi]++;
    }
    while (quota.reduce((s, q) => s + q, 0) > n) quota[quota.indexOf(Math.max.apply(null, quota))]--;
    let seeds = [];
    big.forEach((cells, ci) => {
      const mine = [cells[Math.floor(rnd() * cells.length)]];
      while (mine.length < quota[ci]) {
        let best = -1, bd = -1;
        for (let k = 0; k < cells.length; k += 2) {
          const c = cells[k], x = c % C, y = (c - x) / C;
          let d = Infinity;
          for (const s of mine) { const sx = s % C, sy = (s - sx) / C; d = Math.min(d, (x - sx) * (x - sx) + (y - sy) * (y - sy)); }
          if (d > bd) { bd = d; best = c; }
        }
        mine.push(best);
      }
      mine.forEach(s => seeds.push(s));
    });
    for (let it = 0; it < (ridge ? 3 : 5); it++) {
      const owner = grow(land, seeds, null);
      const sx = new Float64Array(seeds.length), sy = new Float64Array(seeds.length), cnt = new Float64Array(seeds.length);
      for (let c = 0; c < N; c++) { const k = owner[c]; if (k < 0) continue; const x = c % C; sx[k] += x; sy[k] += (c - x) / C; cnt[k]++; }
      seeds = seeds.map((s, k) => {
        if (!cnt[k]) return s;
        const tx = sx[k] / cnt[k], ty = sy[k] / cnt[k];
        // the cell of this country closest to its centre
        let best = s, bd = Infinity;
        for (let c = 0; c < N; c++) if (owner[c] === k) { const x = c % C, y = (c - x) / C, d = (x - tx) * (x - tx) + (y - ty) * (y - ty); if (d < bd) { bd = d; best = c; } }
        return best;
      });
    }
    // generation 2: countries of different sizes, borders drawn to the mountain ridges
    const owner = ridge
      ? grow(land, seeds, (x, y) => ridge[y * C + x] * 2.2, seeds.map(() => 0.8 + rnd() * 0.45))
      : grow(land, seeds, valueNoise(rnd, 6));
    // islands without a seed join the nearest country
    comps.filter(c => big.indexOf(c) < 0).forEach(cells => {
      const c0 = cells[Math.floor(cells.length / 2)], x0 = c0 % C, y0 = (c0 - x0) / C;
      let best = 0, bd = Infinity;
      for (let c = 0; c < N; c++) {
        if (owner[c] < 0) continue;
        const x = c % C, y = (c - x) / C, d = (x - x0) * (x - x0) + (y - y0) * (y - y0);
        if (d < bd) { bd = d; best = owner[c]; }
      }
      cells.forEach(c => { owner[c] = best; });
    });
    return { owner: owner, n: seeds.length };
  }

  // outline of a set of cells: directed cell edges chained into loops, straight runs merged, corners softened
  function outline(owner, k) {
    const at = (x, y) => (x < 0 || y < 0 || x >= C || y >= R) ? -2 : owner[y * C + x];
    const next = new Map();
    const add = (ax, ay, bx, by) => { const key = ax + ',' + ay; if (!next.has(key)) next.set(key, []); next.get(key).push([bx, by]); };
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
      if (owner[y * C + x] !== k) continue;
      if (at(x, y - 1) !== k) add(x, y, x + 1, y);
      if (at(x + 1, y) !== k) add(x + 1, y, x + 1, y + 1);
      if (at(x, y + 1) !== k) add(x + 1, y + 1, x, y + 1);
      if (at(x - 1, y) !== k) add(x, y + 1, x, y);
    }
    const loops = [];
    for (const [start] of next) {
      while (next.has(start) && next.get(start).length) {
        const pts = [];
        let key = start;
        for (let guard = 0; guard < 100000; guard++) {
          const list = next.get(key);
          if (!list || !list.length) break;
          const p = list.pop();
          if (!list.length) next.delete(key);
          const [sx, sy] = key.split(',').map(Number);
          pts.push([sx, sy]);
          key = p[0] + ',' + p[1];
          if (key === start) break;
        }
        if (pts.length >= 4) loops.push(pts);
      }
    }
    return loops.map(pts => {
      // the middle of each cell edge: staircases become diagonals
      const mid = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
      const out = mid.filter((p, i) => {
        const a = mid[(i - 1 + mid.length) % mid.length], b = mid[(i + 1) % mid.length];
        return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-9;
      });
      let ring = out.map(p => [p[0] * CS, p[1] * CS + OY]);
      for (let it = 0; it < 2; it++) {
        const sm = [];
        ring.forEach((p, i) => {
          const q = ring[(i + 1) % ring.length];
          sm.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]);
        });
        ring = sm;
      }
      return 'M' + ring.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
    }).join('');
  }

  function labelPoint(owner, k) {
    // the cell farthest from the border, in grid steps
    const dist = new Int32Array(N).fill(-1);
    const q = [];
    for (let c = 0; c < N; c++) {
      if (owner[c] !== k) continue;
      const x = c % C, y = (c - x) / C;
      const edge = x === 0 || y === 0 || x === C - 1 || y === R - 1 || owner[c - 1] !== k || owner[c + 1] !== k || owner[c - C] !== k || owner[c + C] !== k;
      if (edge) { dist[c] = 0; q.push(c); }
    }
    let best = q[0];
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % C;
      for (const m of [c - 1, c + 1, c - C, c + C]) {
        if (m < 0 || m >= N || owner[m] !== k || dist[m] >= 0) continue;
        if ((m === c - 1 && x === 0) || (m === c + 1 && x === C - 1)) continue;
        dist[m] = dist[c] + 1; q.push(m);
        if (dist[m] > dist[best]) best = m;
      }
    }
    const x = best % C, y = (best - x) / C;
    return [x * CS + CS / 2, y * CS + OY + CS / 2];
  }

  function nameFor(rnd, look, used) {
    const S = SOUNDS[look] || SOUNDS.europe;
    for (let tries = 0; tries < 50; tries++) {
      const a = S[0][Math.floor(rnd() * S[0].length)], b = S[1][Math.floor(rnd() * S[1].length)];
      let n = a + b;
      n = n.replace(/([aeiou])\1/g, '$1');
      if (used.indexOf(n) < 0) { used.push(n); return n; }
    }
    return 'Terra ' + used.length;
  }

  function codeFor(name, used) {
    const L = name.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '');
    const tries = [L.slice(0, 3), L[0] + L[1] + L[L.length - 1], L[0] + L[2] + L[3], L[0] + L[L.length - 2] + L[L.length - 1]];
    for (const c of tries) if (c && c.length === 3 && used.indexOf(c) < 0) { used.push(c); return c; }
    for (let i = 0; i < 26; i++) { const c = L.slice(0, 2) + String.fromCharCode(65 + i); if (used.indexOf(c) < 0) { used.push(c); return c; } }
    return L.slice(0, 3);
  }

  function generate(seed, gen) {
    gen = gen || 1;
    grid(gen);
    const rnd = mulberry(seed * 2654435761 + 7);
    const ids = REGIONS.map(r => r.id);
    // a few tries: keep the world whose smallest country is not a speck
    let part = null, score = -1;
    for (let tr = 0; tr < 5 && score < 0.42; tr++) {
      const L = gen >= 2 ? makeContinents(rnd) : { land: makeLand(rnd, 0.33 + rnd() * 0.05), ridge: null };
      const p = partition(rnd, L.land, ids.length, L.ridge);
      const a = new Array(p.n).fill(0);
      for (let c = 0; c < N; c++) if (p.owner[c] >= 0) a[p.owner[c]]++;
      const sc = p.n === ids.length ? Math.min.apply(null, a) / (a.reduce((x, y) => x + y, 0) / p.n) : -1;
      if (sc > score) { score = sc; part = p; }
    }
    const owner = part.owner;
    // the most populous factions get the biggest countries, roughly
    const area = new Array(part.n).fill(0);
    for (let c = 0; c < N; c++) if (owner[c] >= 0) area[owner[c]]++;
    const bySize = area.map((a, k) => k).sort((a, b) => area[b] - area[a]);
    const byPop = ids.slice().sort((a, b) => REGION_POP(b) * (0.5 + rnd()) - REGION_POP(a) * (0.5 + rnd()));
    const idOf = {};
    bySize.forEach((k, i) => { idOf[k] = byPop[i]; });

    const regions = {}, names = {}, codes = {}, nb = {};
    const usedN = [], usedC = [];
    bySize.forEach(k => {
      const id = idOf[k];
      const d = outline(owner, k);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let c = 0; c < N; c++) if (owner[c] === k) { const x = c % C, y = (c - x) / C; x0 = Math.min(x0, x * CS); x1 = Math.max(x1, (x + 1) * CS); y0 = Math.min(y0, y * CS + OY); y1 = Math.max(y1, (y + 1) * CS + OY); }
      regions[id] = { d: d, hit: d, label: labelPoint(owner, k), box: [x0, y0, x1, y1] };
      const n = nameFor(rnd, LEADER_REGION[id].look, usedN);
      names[id] = { it: n, en: n };
      const code = codeFor(n, usedC);
      codes[id] = { it: code, en: code };
      nb[id] = [];
    });
    // neighbours: shared borders
    for (let c = 0; c < N; c++) {
      const a = owner[c];
      if (a < 0) continue;
      const x = c % C;
      for (const m of [x < C - 1 ? c + 1 : -1, c + C < N ? c + C : -1]) {
        if (m < 0) continue;
        const b = owner[m];
        if (b >= 0 && b !== a) {
          const ia = idOf[a], ib = idOf[b];
          if (nb[ia].indexOf(ib) < 0) { nb[ia].push(ib); nb[ib].push(ia); }
        }
      }
    }
    // sea lanes: every country reaches the others, the nearest across the water
    const cen = {};
    ids.forEach(id => { const l = regions[id].label; cen[id] = l; });
    const link = (a, b) => { if (nb[a].indexOf(b) < 0) { nb[a].push(b); nb[b].push(a); } };
    const groupOf = () => {
      const g = {}; let n = 0;
      ids.forEach(id => {
        if (g[id] != null) return;
        const st = [id]; g[id] = n;
        while (st.length) { const u = st.pop(); nb[u].forEach(v => { if (g[v] == null) { g[v] = n; st.push(v); } }); }
        n++;
      });
      return { g: g, n: n };
    };
    for (let guard = 0; guard < 40; guard++) {
      const G = groupOf();
      if (G.n <= 1) break;
      let best = null, bd = Infinity;
      ids.forEach(a => ids.forEach(b => {
        if (G.g[a] !== 0 || G.g[b] === 0) return;
        const d = Math.hypot(cen[a][0] - cen[b][0], cen[a][1] - cen[b][1]);
        if (d < bd) { bd = d; best = [a, b]; }
      }));
      link(best[0], best[1]);
    }
    ids.forEach(a => {
      if (nb[a].length >= 2) return;
      const near = ids.filter(b => b !== a && nb[a].indexOf(b) < 0).sort((p, q) => Math.hypot(cen[a][0] - cen[p][0], cen[a][1] - cen[p][1]) - Math.hypot(cen[a][0] - cen[q][0], cen[a][1] - cen[q][1]));
      if (near[0]) link(a, near[0]);
    });
    let grat = '';
    for (let x = 1; x < 12; x++) grat += 'M' + (x * W / 12).toFixed(1) + ' 0V' + H;
    for (let y = 1; y < 6; y++) grat += 'M0 ' + (y * H / 6).toFixed(1) + 'H' + W;
    return { map: { w: W, h: H, neutral: '', grat: grat, regions: regions }, names: names, codes: codes, neighbors: nb };
  }

  function REGION_POP(id) { const r = REGIONS.find(x => x.id === id); return r ? r.pop : 1; }

  const cache = {};
  let current = 'real';

  function set(map, names, codes, neighbors, faiths) {
    WORLD_MAP.w = map.w; WORLD_MAP.h = map.h; WORLD_MAP.neutral = map.neutral; WORLD_MAP.grat = map.grat; WORLD_MAP.regions = map.regions;
    REGIONS.forEach(r => { r.name = names[r.id]; r.code = codes[r.id]; });
    for (const k in NEIGHBORS) delete NEIGHBORS[k];
    for (const k in neighbors) NEIGHBORS[k] = neighbors[k].slice();
    TRADITIONS.forEach(x => { x.name = faiths[x.id]; });
  }

  // Puts the world of a game in place: the real one, or the invented one of its seed.
  function apply(world) {
    const key = world && world.kind === 'fiction' ? 'f' + world.seed + 'g' + (world.gen || 1) : 'real';
    if (key === current) return;
    current = key;
    if (key === 'real') { set(REAL.map, REAL.names, REAL.codes, REAL.neighbors, REAL.faiths); return; }
    const g = cache[key] || (cache[key] = generate(world.seed, world.gen || 1));
    set(g.map, g.names, g.codes, g.neighbors, FAITHS);
  }

  return { apply: apply, generate: generate };
})();
