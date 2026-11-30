/* Energie engine: a tiny scene graph */
(function (EN) {
  class Node {
    constructor(geo = null, mat = 'white', opts = {}) {
      this.geo = geo; this.mat = mat; this.opts = opts;
      this.p = [0, 0, 0]; this.r = [0, 0, 0]; this.s = [1, 1, 1];
      this.children = []; this.tick = null; this.visible = true;
    }
    at(x, y, z) { this.p = [x, y, z]; return this; }
    rot(x, y, z) { this.r = [x, y, z]; return this; }
    size(x, y = x, z = x) { this.s = [x, y, z]; return this; }
    animate(fn) { this.tick = fn; return this; }
    add(...nodes) { this.children.push(...nodes); return this; }
  }
  EN.Node = Node;
  EN.group = (...nodes) => new Node().add(...nodes);
  EN.mesh = (geo, mat, opts) => new Node(geo, mat, opts);
})(window.EN);
