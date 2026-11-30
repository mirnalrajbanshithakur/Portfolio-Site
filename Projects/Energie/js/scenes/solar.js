/* Scene: solar field with tracking panels */
(function (EN) {
  const { group, parts: P } = EN;
  EN.scenes.solar = {
    title: 'Solar field',
    about: 'Single-axis trackers that follow the sun as the hour changes.',
    build() {
      const root = group(P.island(2.75, 3));
      [-1.25, -0.2, 0.85].forEach((z, row) => [-1.15, 0, 1.15].forEach((x) => {
        root.add(group(P.tracker(1, 0.68)).at(x + row * 0.1 - 0.1, 0, z));
      }));
      root.add(
        group(P.box(0.6, 0.55, 0.42, 'white', 0.07).at(0, 0.28, 0), P.box(0.4, 0.04, 0.02, 'dark', 0.008).at(0, 0.4, 0.215),
          P.box(0.4, 0.04, 0.02, 'dark', 0.008).at(0, 0.31, 0.215), P.box(0.07, 0.07, 0.02, 'charge', 0.012).at(0.17, 0.15, 0.215)).at(-0.9, 0, 1.85),
        P.cable([[1.2, 0.04, 1.35], [0.3, 0.04, 1.85], [-0.6, 0.04, 1.85]]),
        group(P.bolt(0.9)).at(0.1, 2.1, -0.4).animate((n, t) => { n.p = [0.1, 2.05 + Math.sin(t * 1.4) * 0.12, -0.4]; n.r = [0, t * 0.7, 0]; }),
        group(P.cloud(0.8)).at(-1.8, 2.2, -0.8));
      P.scatter(root, [['tree', -2.2, -0.5, 0.8], ['pine', -2, 0.4, 0.65], ['pine', 2.15, -0.9, 0.8], ['bush', 1.8, 1.45, 1.1],
        ['stone', 0.65, 2.25, 1.3], ['bush', -1.85, 1.35, 0.9], ['tree', 0.5, -2.15, 0.75]]);
      return { root, center: [0, 0.2, 0], radius: 3.9, frame: 3.15, view: { az: 0.5, el: 0.58 } };
    }
  };
})(window.EN);
