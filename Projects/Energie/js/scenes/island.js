/* Scene: the Energie neighbourhood */
(function (EN) {
  const { group, parts: P } = EN;
  EN.scenes = EN.scenes || {};
  EN.scenes.island = {
    title: 'Home island',
    about: 'One home that makes, stores and uses its own power.',
    build() {
      const root = group(P.island(3.15, 5));
      root.add(
        group(P.house()).at(-0.1, 0, 0.1).rot(0, 0.12, 0),
        group(P.turbine({ height: 2.9, blades: 1.25 })).at(-1.75, 0, -1.35),
        group(P.turbine({ height: 2.2, blades: 0.95, phase: 1.3 })).at(0.15, 0, -2.25),
        group(P.tracker(0.95, 0.62)).at(1.55, 0, -1.35),
        group(P.tracker(0.95, 0.62)).at(2.05, 0, -0.35),
        group(P.battery()).at(-1.28, 0, 0.5).rot(0, 0.12, 0),
        group(P.charger()).at(0.98, 0, 1.18),
        group(P.car()).at(1.6, 0, 1.55).rot(0, -0.28, 0),
        P.box(1.65, 0.02, 1.15, 'path', 0.008).at(1.45, 0.006, 1.45).rot(0, -0.28, 0),
        P.cable([[1.55, 0.05, -1.35], [0.9, 0.05, -0.85], [0.68, 0.05, -0.2]]),
        P.cable([[-1.75, 0.05, -1.35], [-1.35, 0.05, -0.65], [-1.28, 0.05, 0.3]], { power: 'wind' }),
        P.cable([[-1.28, 0.05, 0.66], [-1.0, 0.05, 0.92], [-0.55, 0.05, 0.72]], { power: 'discharge', count: 2 }),
        P.cable([[0.65, 0.05, 0.6], [0.98, 0.05, 0.95]], { count: 1, power: 'ev' }),
        group(P.cloud(0.95)).at(1.9, 3.2, -0.9), group(P.cloud(0.65, 0.18)).at(-2.5, 2.3, 0.8));
      [[-0.55, 1.65], [-0.3, 2.05], [-0.18, 2.5]].forEach(([x, z]) => root.add(P.box(0.32, 0.025, 0.24, 'path', 0.01).at(x, 0.008, z)));
      P.scatter(root, [['tree', -2.35, 0.55, 1.15], ['pine', -2.15, 1.25, 0.85], ['pine', -2.55, -0.25, 1], ['tree', -1.5, 1.85, 0.7],
        ['pine', 1.15, -2.15, 0.9], ['tree', 2.45, 0.6, 0.65], ['bush', -0.95, 1.15, 1], ['bush', 0.62, 0.95, 0.7],
        ['bush', -0.7, -1.35, 1.2], ['stone', 0.45, 2.45, 1.2], ['stone', -1.9, -0.35, 1.4], ['bush', 2.35, -1.05, 0.9], ['pine', -0.75, -2.3, 0.7]]);
      return { root, center: [0, 0.6, 0], radius: 4.3, frame: 4.05, view: { az: 0.55, el: 0.48 } };
    }
  };
})(window.EN);
