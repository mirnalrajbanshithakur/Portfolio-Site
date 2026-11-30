/* Reusable illustration parts */
(function (EN) {
  const { Geo: G, mesh, group, V } = EN;
  const box = (w, h, d, mat, r) => mesh(G.box(w, h, d, r), mat);
  const cyl = (rt, rb, h, mat, seg) => mesh(G.cylinder(rt, rb, h, seg), mat);
  const ball = (r, mat) => mesh(G.sphere(r), mat);

  function turbine({ height = 3.2, blades = 1.35, phase = 0, yaw = 0.35 } = {}) {
    const rotor = group(ball(0.13, 'white').size(1, 1, 1.35)).at(0, 0, 0.36);
    for (let i = 0; i < 3; i++) rotor.add(group(mesh(G.blade(blades), 'white').at(0, 0.07, 0)).rot(0, 0, (i * Math.PI * 2) / 3));
    let angle = phase, prev = null;
    rotor.animate((n, t, env) => {
      if (prev !== null) angle -= (t - prev) * 1.5 * (env.wind ?? 1);
      prev = t; n.r = [0, 0, angle];
    });
    const head = group(box(0.28, 0.27, 0.62, 'white', 0.11), box(0.285, 0.05, 0.3, 'accent', 0.02).at(0, 0, -0.08), rotor,
      ball(0.035, 'lamp').at(0, 0.17, -0.2)).at(0, height, 0).rot(0, yaw, 0);
    return group(
      cyl(0.27, 0.3, 0.08, 'metal').at(0, 0.04, 0),
      cyl(0.065, 0.15, height - 0.1, 'white').at(0, height / 2, 0),
      box(0.09, 0.2, 0.04, 'door', 0.015).at(0, 0.2, 0.14),
      head);
  }

  function panel(w = 0.9, h = 0.55) {
    const g = group(box(w, 0.045, h, 'frame', 0.012));
    const cols = 4, rows = 2, cw = (w - 0.06) / cols, ch = (h - 0.06) / rows;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++)
        g.add(box(cw - 0.014, 0.02, ch - 0.014, 'panel', 0.006).at(-w / 2 + 0.03 + cw * (i + 0.5), 0.022, -h / 2 + 0.03 + ch * (j + 0.5)));
    return g;
  }

  /* ground mounted panel that leans toward the sun */
  function tracker(w = 1, h = 0.65) {
    const head = group(panel(w, h)).at(0, 0.48, 0).rot(0.55, 0, 0);
    head.animate((n, t, env) => { n.r = [0.55, 0, EN.clamp(-env.sunDir[0] * 0.55, -0.5, 0.5)]; });
    return group(cyl(0.035, 0.045, 0.48, 'metal').at(0, 0.24, 0), cyl(0.1, 0.12, 0.05, 'dark').at(0, 0.025, 0), head);
  }

  function tree(s = 1, kind = 0) {
    const g = group(cyl(0.035, 0.055, 0.34, 'trunk', 8).at(0, 0.17, 0));
    if (kind === 0) g.add(mesh(G.rock(0.27, 0.1, 4), 'leaf').at(0, 0.52, 0).size(1, 1.15, 1), mesh(G.rock(0.16, 0.1, 9), 'leafLight').at(0.13, 0.72, 0.05));
    else g.add(cyl(0, 0.27, 0.45, 'leaf', 9).at(0, 0.48, 0), cyl(0, 0.2, 0.38, 'leafLight', 9).at(0, 0.72, 0));
    return g.size(s);
  }

  function bush(s = 1, seed = 2) { return mesh(G.rock(0.14, 0.14, seed), 'leafLight').at(0, 0.08, 0).size(s, s * 0.75, s); }
  function stone(s = 1, seed = 6) { return mesh(G.rock(0.12, 0.28, seed), 'rock').size(s, s * 0.7, s); }

  function house() {
    const w = 1.5, h = 0.8, d = 1.1, rise = 0.55, over = 0.12;
    const slope = Math.atan2(rise, d / 2 + over), run = Math.hypot(rise, d / 2 + over);
    const g = group(
      box(w, h, d, 'wall', 0.035).at(0, h / 2, 0),
      mesh(G.prism([[-d / 2, 0], [d / 2, 0], [0, rise - 0.07]], w - 0.02), 'wall').at(0, h, 0).rot(0, Math.PI / 2, 0),
      box(0.17, 0.5, 0.17, 'roof', 0.02).at(-0.45, h + 0.44, -0.22),
      box(0.26, 0.45, 0.05, 'door', 0.02).at(-0.35, 0.23, d / 2),
      ball(0.018, 'accent').at(-0.27, 0.23, d / 2 + 0.035));
    [1, -1].forEach((side) => {
      const roof = group(box(w + 0.22, 0.07, run, 'roof', 0.025)).at(0, h + rise / 2 - 0.015, side * (d / 2 + over) / 2).rot(side * slope, 0, 0);
      if (side === 1) [-0.52, 0, 0.52].forEach((x) => roof.add(group(panel(0.47, 0.62)).at(x, 0.065, 0)));
      g.add(roof);
    });
    const win = (x, y, z, ry = 0, ww = 0.34) => group(box(ww + 0.06, 0.34, 0.04, 'white', 0.012), box(ww, 0.28, 0.04, 'window', 0.008).at(0, 0, 0.012), box(0.018, 0.28, 0.02, 'white', 0.004).at(0, 0, 0.034)).at(x, y, z).rot(0, ry, 0);
    g.add(win(0.28, 0.43, d / 2, 0, 0.5), win(w / 2, 0.43, 0.1, Math.PI / 2), win(-w / 2, 0.43, 0, -Math.PI / 2));
    return g;
  }

  /* wall battery with a five bar charge gauge */
  function battery() {
    const g = group(box(0.5, 0.82, 0.24, 'white', 0.08).at(0, 0.45, 0), box(0.54, 0.05, 0.3, 'metal', 0.02).at(0, 0.025, 0));
    for (let i = 0; i < 5; i++) {
      const bar = box(0.26, 0.07, 0.03, 'charge', 0.012).at(0, 0.19 + i * 0.115, 0.115);
      bar.animate((n, t, env) => { n.mat = (env.charge ?? 0.7) > i / 5 + 0.04 ? 'charge' : 'cell'; });
      g.add(bar);
    }
    return g;
  }

  function car() {
    const g = group(
      box(1.15, 0.27, 0.62, 'car', 0.12).at(0, 0.27, 0),
      box(0.66, 0.26, 0.55, 'car', 0.12).at(-0.07, 0.49, 0),
      box(0.5, 0.15, 0.565, 'window', 0.04).at(-0.07, 0.52, 0),
      box(0.675, 0.13, 0.4, 'window', 0.04).at(-0.07, 0.51, 0),
      box(0.05, 0.06, 0.4, 'lamp', 0.02).at(0.565, 0.29, 0),
      box(0.05, 0.06, 0.4, 'roof', 0.02).at(-0.565, 0.29, 0));
    [-0.37, 0.37].forEach((x) => [-0.3, 0.3].forEach((z) => g.add(
      cyl(0.15, 0.15, 0.13, 'dark', 24).at(x, 0.15, z).rot(Math.PI / 2, 0, 0),
      cyl(0.065, 0.065, 0.14, 'frame', 16).at(x, 0.15, z).rot(Math.PI / 2, 0, 0))));
    return g;
  }

  function charger() {
    return group(box(0.36, 0.07, 0.3, 'metal', 0.025).at(0, 0.035, 0), box(0.24, 0.78, 0.18, 'white', 0.07).at(0, 0.45, 0),
      box(0.15, 0.17, 0.02, 'dark', 0.015).at(0, 0.65, 0.09), box(0.09, 0.025, 0.02, 'charge', 0.008).at(0, 0.65, 0.102),
      box(0.15, 0.03, 0.02, 'accent', 0.008).at(0, 0.46, 0.092));
  }

  /* lightning bolt emblem */
  function bolt(s = 1, mat = 'accent') {
    return group(
      mesh(G.prism([[-0.2, -0.02], [0.02, -0.02], [0.2, 0.42], [-0.04, 0.42]], 0.11), mat),
      mesh(G.prism([[-0.17, -0.42], [0.2, 0.04], [-0.02, 0.04]], 0.11), mat)).size(s);
  }

  function cloud(s = 1, speed = 0.25) {
    const g = group(
      mesh(G.sphere(0.24), 'cloud', { noShadow: true }),
      mesh(G.sphere(0.18), 'cloud', { noShadow: true }).at(0.25, -0.04, 0),
      mesh(G.sphere(0.16), 'cloud', { noShadow: true }).at(-0.25, -0.05, 0.02),
      mesh(G.box(0.62, 0.14, 0.26, 0.07), 'cloud', { noShadow: true }).at(0, -0.12, 0)).size(s);
    let home = null;
    g.animate((n, t) => { home = home || n.p.slice(); n.p = [home[0] + Math.sin(t * speed + home[2]) * 0.3, home[1] + Math.sin(t * speed * 2) * 0.05, home[2]]; });
    return g;
  }

  /* cable on the ground plus pulses of energy travelling along it */
  function cable(points, { power = 'solar', count = 3, speed = 0.55 } = {}) {
    const g = group(), segs = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1], d = V.sub(b, a), len = Math.hypot(...d);
      segs.push({ a, d, len, from: total }); total += len;
      g.add(mesh(G.cylinder(0.022, 0.022, len, 8), 'dark').at(...V.lerp(a, b, 0.5))
        .rot(Math.acos(d[1] / len), Math.atan2(d[0], d[2]), 0), ball(0.026, 'dark').at(...b));
    }
    for (let i = 0; i < count; i++) {
      const dot = mesh(G.sphere(0.055), 'spark', { noShadow: true });
      dot.animate((n, t, env) => {
        const level = env[power] ?? 1;
        n.visible = level > 0.03;
        const at = ((t * speed + (i / count) * total) % total + total) % total;
        const s = segs.find((q) => at <= q.from + q.len) || segs[segs.length - 1];
        n.p = V.add(s.a, V.scale(s.d, (at - s.from) / s.len)); n.p[1] += 0.03;
        const k = 0.55 + 0.45 * Math.min(1, level); n.s = [k, k, k];
      });
      g.add(dot);
    }
    return g;
  }

  /* floating island with grass top, earth layers and a rocky underside */
  function island(r = 3, seed = 5) {
    const g = group(
      mesh(G.slab(r, 0.22, 0.99, seed), 'grass').at(0, -0.11, 0),
      mesh(G.slab(r * 0.97, 0.34, 0.95, seed), 'soil').at(0, -0.39, 0),
      mesh(G.slab(r * 0.9, 0.42, 0.72, seed + 1), 'soilDeep').at(0, -0.77, 0),
      mesh(G.slab(r * 0.62, 0.65, 0.35, seed + 2, 0.14, 13), 'rock').at(0.1, -1.28, 0));
    [[r * 0.72, -1.15, r * 0.2, 2.2], [-r * 0.35, -1.55, r * 0.45, 3], [-r * 0.65, -1.1, -r * 0.35, 2.4], [r * 0.15, -1.9, -r * 0.15, 3.4]]
      .forEach(([x, y, z, s], i) => g.add(stone(s, i + 8).at(x, y, z)));
    return g;
  }

  function scatter(parent, list) {
    list.forEach(([kind, x, z, s = 1], i) => {
      const item = kind === 'pine' ? tree(s, 1) : kind === 'tree' ? tree(s, 0) : kind === 'bush' ? bush(s, i + 2) : stone(s, i + 3);
      parent.add(group(item).at(x, 0, z));
    });
    return parent;
  }

  EN.parts = { box, cyl, ball, turbine, panel, tracker, tree, house, battery, car, charger, bolt, cloud, cable, island, scatter, stone };
})(window.EN);
