/* Scene: wind ridge */
(function (EN) {
  const { Geo: G, mesh, group, parts: P } = EN;
  EN.scenes.wind = {
    title: 'Wind ridge',
    about: 'Three turbines on a stepped hill, blades modelled with taper and twist.',
    build() {
      const root = group(P.island(2.5, 11),
        mesh(G.slab(1.65, 0.32, 0.9, 4), 'grassDeep').at(-0.35, 0.16, -0.35),
        mesh(G.slab(0.95, 0.3, 0.86, 8), 'grass').at(-0.55, 0.47, -0.55),
        group(P.turbine({ height: 3, blades: 1.4, yaw: 0.2 })).at(-0.55, 0.6, -0.55),
        group(P.turbine({ height: 2.2, blades: 1, phase: 0.9, yaw: 0.2 })).at(0.65, 0.3, -0.25),
        group(P.turbine({ height: 1.6, blades: 0.75, phase: 1.7, yaw: 0.2 })).at(1.4, 0, 1.05),
        group(P.box(0.55, 0.36, 0.4, 'wall'), P.box(0.65, 0.08, 0.5, 'roof', 0.025).at(0, 0.21, 0), P.box(0.13, 0.22, 0.03, 'door', 0.01).at(0, -0.07, 0.2)).at(-0.3, 0.18, 1.5),
        P.cable([[1.4, 0.05, 1.05], [0.7, 0.05, 1.5], [0, 0.05, 1.5]], { power: 'wind' }),
        group(P.cloud(0.9)).at(1.5, 3.3, -0.6), group(P.cloud(0.6, 0.2)).at(-1.9, 2.1, 0.7));
      P.scatter(root, [['pine', -1.85, 0.95, 0.9], ['pine', -1.45, 1.4, 0.65], ['tree', 1.75, -0.95, 0.9], ['pine', 0.9, -1.8, 0.8],
        ['bush', 0.55, 1.65, 1], ['stone', -1, 1.75, 1.5], ['bush', 1.85, 0.15, 1.1], ['pine', -2, -0.6, 0.75]]);
      return { root, center: [0, 1.15, 0], radius: 4.2, frame: 3.7, view: { az: 0.4, el: 0.35 } };
    }
  };
})(window.EN);
