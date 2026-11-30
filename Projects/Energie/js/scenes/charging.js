/* Scene: solar carport and charger */
(function (EN) {
  const { group, parts: P } = EN;
  EN.scenes.charging = {
    title: 'Sun carport',
    about: 'A parking bay whose roof fills the car underneath it.',
    build() {
      const root = group(
        P.box(4.1, 0.3, 3.2, 'grass', 0.14).at(0, -0.15, 0),
        P.box(4.0, 0.35, 3.1, 'soil', 0.14).at(0, -0.42, 0),
        P.box(2.7, 0.03, 2.1, 'path', 0.012).at(0.15, 0.008, 0.15),
        P.box(0.05, 0.02, 1.7, 'white', 0.006).at(-0.75, 0.028, 0.2),
        P.box(0.05, 0.02, 1.7, 'white', 0.006).at(1.2, 0.028, 0.2),
        group(P.car()).at(0.22, 0.03, 0.15).rot(0, -Math.PI / 2, 0).size(1.35),
        group(P.charger()).at(-1.2, 0, 0.35).size(1.15),
        P.cable([[-1.2, 0.5, 0.48], [-0.85, 0.07, 0.75], [-0.35, 0.07, 0.75], [-0.18, 0.4, 0.55]], { count: 3 }));
      [-0.8, 1.25].forEach((x) => root.add(P.cyl(0.05, 0.06, 1.55, 'metal').at(x, 0.77, -0.8)));
      const roof = group(P.box(2.4, 0.09, 1.55, 'white', 0.035)).at(0.22, 1.62, -0.35).rot(0.18, 0, 0);
      [-0.78, 0, 0.78].forEach((x) => [-0.37, 0.37].forEach((z) => roof.add(group(P.panel(0.73, 0.69)).at(x, 0.07, z))));
      root.add(roof);
      P.scatter(root, [['tree', -1.55, -0.9, 1.1], ['pine', 1.7, -1.1, 0.8], ['bush', 1.72, 0.95, 1.2], ['bush', -1.65, 1.2, 0.9], ['stone', 1.6, -0.2, 1.1]]);
      return { root, center: [0, 0.55, 0], radius: 3.2, frame: 2.55, view: { az: 0.62, el: 0.47 } };
    }
  };
})(window.EN);
