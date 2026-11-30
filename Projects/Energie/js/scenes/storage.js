/* Scene: home battery, cut open to show its cells */
(function (EN) {
  const { Geo: G, mesh, group, parts: P } = EN;
  EN.scenes.storage = {
    title: 'Open battery',
    about: 'A cutaway that turns stored energy into something you can count.',
    build() {
      const root = group(
        mesh(G.cylinder(2.1, 2.1, 0.3, 64), 'white').at(0, -0.15, 0),
        mesh(G.cylinder(2.25, 2.25, 0.16, 64), 'metal').at(0, -0.38, 0),
        P.box(1.7, 0.18, 1.05, 'dark', 0.07).at(0, 0.09, 0),
        P.box(1.7, 2.4, 0.16, 'white', 0.07).at(0, 1.38, -0.45),
        P.box(0.16, 2.4, 0.95, 'white', 0.07).at(-0.77, 1.38, 0.03),
        P.box(1.7, 0.2, 1.05, 'accent', 0.08).at(0, 2.66, 0),
        P.box(0.5, 0.1, 0.4, 'metal', 0.04).at(0.25, 2.8, 0));
      for (let i = 0; i < 5; i++) {
        const y = 0.4 + i * 0.44;
        const cell = group();
        for (let k = 0; k < 4; k++) {
          const c = P.cyl(0.14, 0.14, 0.75, 'charge', 24).at(-0.45 + k * 0.35, y, 0.05).rot(Math.PI / 2, 0, 0);
          c.animate((n, t, env) => { n.mat = (env.charge ?? 0.7) > i / 5 + 0.04 ? 'charge' : 'cell'; });
          cell.add(c, P.cyl(0.05, 0.05, 0.08, 'metal', 16).at(-0.45 + k * 0.35, y, 0.46).rot(Math.PI / 2, 0, 0));
        }
        cell.add(P.box(1.4, 0.05, 0.85, 'metal', 0.02).at(0.08, y - 0.21, 0.03));
        root.add(cell);
      }
      root.add(
        group(P.bolt(1.15)).at(1.45, 1.55, 0.5).animate((n, t) => { n.p = [1.45, 1.55 + Math.sin(t * 1.3) * 0.12, 0.5]; n.r = [0, Math.sin(t * 0.8) * 0.5 + 0.3, 0.05]; }),
        P.cable([[1.85, 0.04, -0.6], [1.35, 0.04, 0.2], [0.85, 0.09, 0.2]], { count: 3 }),
        group(P.tree(0.9, 0)).at(-1.45, 0, 0.7), group(P.tree(0.65, 1)).at(-1.55, 0, -0.35), group(P.stone(1.4)).at(0.9, 0.04, 1.35));
      return { root, center: [0, 1.15, 0], radius: 3.3, frame: 2.8, view: { az: 0.5, el: 0.32 } };
    }
  };
})(window.EN);
