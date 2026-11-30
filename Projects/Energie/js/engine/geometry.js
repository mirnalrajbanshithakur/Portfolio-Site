/* Energie engine: procedural meshes. Every shape returns { pos, nor, idx }. */
(function (EN) {
  const { V, random } = EN;
  const cache = new Map();
  const memo = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
  const pack = (pos, nor, idx) => ({ pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) });

  /* flat shaded mesh from a list of triangles */
  function flat(tris) {
    const pos = [], nor = [], idx = [];
    tris.forEach((t) => {
      const n = V.norm(V.cross(V.sub(t[1], t[0]), V.sub(t[2], t[0])));
      t.forEach((p) => { idx.push(pos.length / 3); pos.push(...p); nor.push(...n); });
    });
    return pack(pos, nor, idx);
  }
  const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];

  /* box with softened edges, the base shape of the clay look */
  function box(w, h, d, r = 0.06, seg = 4) {
    r = Math.min(r, w / 2, h / 2, d / 2);
    return memo(['box', w, h, d, r, seg].join(), () => {
      const half = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [];
      const axis = (n) => { /* grid positions, dense inside the rounded rim */
        const inner = half[n] - r, list = [];
        for (let i = 0; i <= seg; i++) list.push(-half[n] + (r * i) / seg);
        for (let i = 0; i <= seg; i++) list.push(inner + (r * i) / seg);
        return list;
      };
      [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]].forEach(([n, u, v, s]) => {
        const us = axis(u), vs = axis(v), base = pos.length / 3;
        vs.forEach((b) => us.forEach((a) => {
          const p = [0, 0, 0]; p[n] = s * half[n]; p[u] = a; p[v] = b;
          const c = p.map((x, k) => Math.max(-half[k] + r, Math.min(half[k] - r, x)));
          let dir = V.sub(p, c);
          if (Math.hypot(...dir) < 1e-6) { dir = [0, 0, 0]; dir[n] = s; }
          dir = V.norm(dir);
          pos.push(...V.add(c, V.scale(dir, r))); nor.push(...dir);
        }));
        const W = us.length;
        for (let j = 0; j < vs.length - 1; j++)
          for (let i = 0; i < W - 1; i++) {
            const a = base + j * W + i, b = a + 1, c = a + W + 1, e = a + W;
            if (s > 0) idx.push(a, b, c, a, c, e); else idx.push(a, c, b, a, e, c);
          }
      });
      return pack(pos, nor, idx);
    });
  }

  /* surface of revolution around Y. profile: list of [radius, y] from bottom to top.
     Sharp corners are kept by repeating nothing: each segment gets its own normals. */
  function lathe(profile, seg = 40) {
    return memo('lathe' + JSON.stringify(profile) + seg, () => {
      const pos = [], nor = [], idx = [];
      for (let s = 0; s < profile.length - 1; s++) {
        const [r0, y0] = profile[s], [r1, y1] = profile[s + 1];
        const len = Math.hypot(r1 - r0, y1 - y0) || 1;
        const nr = (y1 - y0) / len, ny = -(r1 - r0) / len, base = pos.length / 3;
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
          pos.push(r0 * c, y0, r0 * sn, r1 * c, y1, r1 * sn);
          nor.push(nr * c, ny, nr * sn, nr * c, ny, nr * sn);
        }
        for (let i = 0; i < seg; i++) {
          const a = base + i * 2;
          idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
        }
      }
      return pack(pos, nor, idx);
    });
  }
  const cylinder = (top, bottom, h, seg = 32) =>
    lathe([[0, -h / 2], [bottom, -h / 2], [top, h / 2], [0, h / 2]], seg);

  function sphere(r, seg = 28) {
    return memo('sphere' + r + ',' + seg, () => {
      const pos = [], nor = [], idx = [], rows = Math.round(seg * 0.7);
      for (let j = 0; j <= rows; j++) {
        const t = (j / rows) * Math.PI;
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * Math.PI * 2;
          const n = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
          pos.push(n[0] * r, n[1] * r, n[2] * r); nor.push(...n);
        }
      }
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < seg; i++) {
          const a = j * (seg + 1) + i, b = a + seg + 1;
          idx.push(a, a + 1, b + 1, a, b + 1, b);
        }
      return pack(pos, nor, idx);
    });
  }

  /* faceted rock or foliage */
  function rock(r, jitter = 0.18, seed = 3) {
    return memo(['rock', r, jitter, seed].join(), () => {
      const t = (1 + Math.sqrt(5)) / 2, rnd = random(seed * 977 + 11);
      let verts = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.norm);
      let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
      const mid = new Map(), next = [];
      const half = (a, b) => {
        const k = a < b ? a + '_' + b : b + '_' + a;
        if (!mid.has(k)) { mid.set(k, verts.length); verts.push(V.norm(V.add(verts[a], verts[b]))); }
        return mid.get(k);
      };
      faces.forEach(([a, b, c]) => { const ab = half(a, b), bc = half(b, c), ca = half(c, a); next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); });
      verts = verts.map((v) => V.scale(v, r * (1 + (rnd() - 0.5) * 2 * jitter)));
      return flat(next.map((f) => f.map((i) => verts[i])));
    });
  }

  /* extrude a convex outline [[x, y]] along Z */
  function prism(outline, depth) {
    return memo('prism' + JSON.stringify(outline) + depth, () => {
      const f = outline.map(([x, y]) => [x, y, depth / 2]), b = outline.map(([x, y]) => [x, y, -depth / 2]), tris = [];
      for (let i = 1; i < outline.length - 1; i++) tris.push([f[0], f[i], f[i + 1]], [b[0], b[i + 1], b[i]]);
      for (let i = 0; i < outline.length; i++) {
        const j = (i + 1) % outline.length;
        tris.push(...quad(f[i], b[i], b[j], f[j]));
      }
      return flat(tris);
    });
  }

  /* irregular ground slab: top cap, side wall. radius varies gently around the circle */
  function slab(r, h, taper = 1, seed = 5, wobble = 0.07, seg = 22) {
    return memo(['slab', r, h, taper, seed, wobble, seg].join(), () => {
      const rnd = random(seed * 131 + 7);
      const radii = Array.from({ length: seg }, () => r * (1 + (rnd() - 0.5) * 2 * wobble));
      const ring = (y, k) => radii.map((q, i) => { const a = (i / seg) * Math.PI * 2; return [Math.cos(a) * q * k, y, Math.sin(a) * q * k]; });
      const top = ring(h / 2, 1), bot = ring(-h / 2, taper), tris = [];
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg;
        tris.push([[0, h / 2, 0], top[j], top[i]], [[0, -h / 2, 0], bot[i], bot[j]]);
        tris.push(...quad(top[i], top[j], bot[j], bot[i]));
      }
      return flat(tris);
    });
  }

  /* tapered, twisted turbine blade pointing up the Y axis */
  function blade(length) {
    return memo('blade' + length, () => {
      const steps = 18, around = 14, rings = [], tris = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const chord = length * (t < 0.22 ? 0.045 + t * 0.34 : 0.12 * (1 - (t - 0.22) / 0.82) + 0.012);
        const thick = chord * (t < 0.1 ? 0.7 : 0.2), twist = (1 - t) * 0.5;
        rings.push(Array.from({ length: around }, (_, i) => {
          const a = (i / around) * Math.PI * 2;
          const x = Math.cos(a) * chord / 2 + chord * 0.18, z = Math.sin(a) * thick / 2;
          return [x * Math.cos(twist) - z * Math.sin(twist), t * length, x * Math.sin(twist) + z * Math.cos(twist)];
        }));
      }
      for (let s = 0; s < steps; s++)
        for (let i = 0; i < around; i++) {
          const j = (i + 1) % around;
          tris.push(...quad(rings[s][i], rings[s + 1][i], rings[s + 1][j], rings[s][j]));
        }
      for (let i = 1; i < around - 1; i++) tris.push([rings[steps][0], rings[steps][i + 1], rings[steps][i]]);
      return flat(tris);
    });
  }

  EN.Geo = { box, lathe, cylinder, sphere, rock, prism, slab, blade };
})(window.EN);
