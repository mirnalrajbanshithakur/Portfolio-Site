/* Scene: small hydro dam */
(function (EN) {
  const { Geo: G, mesh, group, parts: P } = EN;
  EN.scenes.hydro = {
    title: 'River dam',
    about: 'Water held high, released through a powerhouse below.',
    build() {
      const root = group(
        P.box(4.4, 0.4, 3.4, 'soilDeep', 0.15).at(0, -0.55, 0),
        P.box(4.4, 0.35, 3.4, 'soil', 0.1).at(0, -0.22, 0),
        P.box(4.25, 0.12, 1.65, 'water', 0.03).at(0, 0, 0.8),
        P.box(4.25, 0.85, 1.5, 'water', 0.04).at(0, 0.38, -0.88),
        P.box(2.9, 1.2, 0.34, 'white', 0.07).at(0, 0.58, 0),
        P.box(3.0, 0.1, 0.48, 'metal', 0.035).at(0, 1.21, 0));
      [-1.78, 1.78].forEach((x) => root.add(
        P.box(0.75, 1.15, 3.3, 'rock', 0.2).at(x, 0.5, 0),
        P.box(0.85, 0.22, 3.4, 'grass', 0.1).at(x, 1.15, 0)));
      [-0.55, 0, 0.55].forEach((x, i) => {
        root.add(P.box(0.32, 0.18, 0.05, 'dark', 0.015).at(x, 0.96, 0.17),
          mesh(G.box(0.3, 1.02, 0.1, 0.04), 'foam').at(x, 0.48, 0.25).rot(-0.14, 0, 0));
        for (let k = 0; k < 4; k++) {
          const drop = mesh(G.sphere(0.075), 'foam', { noShadow: true });
          drop.animate((n, t) => { const f = (t * 0.7 + k / 4 + i * 0.13) % 1; n.p = [x + Math.sin((k + i) * 9) * 0.12, 0.08 + Math.sin(f * Math.PI) * 0.12, 0.34 + f * 0.45]; const s = 1.1 - f * 0.8; n.s = [s, s, s]; });
          root.add(drop);
        }
      });
      for (let i = 0; i < 9; i++) root.add(P.box(0.03, 0.17, 0.03, 'dark', 0.008).at(-1.2 + i * 0.3, 1.34, 0.2));
      root.add(P.box(2.5, 0.025, 0.025, 'dark', 0.008).at(0, 1.43, 0.2),
        group(P.box(0.75, 0.48, 0.6, 'wall', 0.04).at(0, 0.24, 0), P.box(0.85, 0.1, 0.7, 'roof', 0.035).at(0, 0.52, 0),
          P.box(0.18, 0.18, 0.03, 'window', 0.01).at(-0.18, 0.28, 0.3), P.box(0.18, 0.18, 0.03, 'window', 0.01).at(0.18, 0.28, 0.3)).at(1.05, 0.06, 0.75),
        group(P.bolt(0.55)).at(1.05, 1.15, 0.8).animate((n, t) => { n.p = [1.05, 1.1 + Math.sin(t * 1.5) * 0.07, 0.8]; n.r = [0, t * 0.8, 0]; }),
        group(P.cloud(0.75)).at(-1.3, 2.5, -0.5));
      [['tree', -1.8, -1.1, 0.9], ['pine', -1.75, -0.35, 0.75], ['pine', -1.8, 0.95, 0.9], ['pine', 1.8, -0.9, 1], ['tree', 1.75, 0, 0.65], ['bush', -1.75, 0.35, 1.1], ['bush', 1.78, 1.25, 1.1]]
        .forEach(([k, x, z, s]) => { const holder = group().at(0, 1.24, 0); P.scatter(holder, [[k, x, z, s]]); root.add(holder); });
      return { root, center: [0, 0.55, 0], radius: 3.5, frame: 2.8, view: { az: -0.5, el: 0.55 } };
    }
  };
})(window.EN);
