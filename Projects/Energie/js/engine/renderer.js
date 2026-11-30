/* Energie engine: WebGL2 renderer with soft sun shadows and sky occlusion */
(function (EN) {
  const { M, V } = EN;

  const DEPTH_VS = `#version 300 es
  layout(location=0) in vec3 aPos; uniform mat4 uVP, uModel;
  void main(){ gl_Position = uVP * uModel * vec4(aPos,1.0); }`;
  const DEPTH_FS = `#version 300 es
  precision highp float; void main(){}`;

  const VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
  uniform mat4 uVP, uModel; uniform mat3 uNormal;
  out vec3 vPos; out vec3 vNor;
  void main(){
    vec4 w = uModel * vec4(aPos,1.0);
    vPos = w.xyz; vNor = uNormal * aNor;
    gl_Position = uVP * w;
  }`;

  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vPos; in vec3 vNor; out vec4 outColor;
  uniform vec3 uColor, uSunDir, uSun, uSky, uGround, uEye, uGlow;
  uniform float uGloss, uEmit, uBias, uSoft, uOccSoft, uOcc;
  uniform mat4 uSunVP, uTopVP;
  uniform sampler2DShadow uSunMap, uTopMap;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
  float shadow(sampler2DShadow map, mat4 vp, vec3 p, float radius){
    vec4 c = vp * vec4(p,1.0); vec3 q = c.xyz / c.w * 0.5 + 0.5;
    if(q.x<0.0||q.x>1.0||q.y<0.0||q.y>1.0||q.z>1.0) return 1.0;
    float a = hash(gl_FragCoord.xy) * 6.2831, sum = 0.0;
    for(int i=0;i<20;i++){
      float r = sqrt((float(i)+0.5)/20.0) * radius, t = float(i)*2.39996 + a;
      sum += texture(map, vec3(q.xy + vec2(cos(t),sin(t))*r, q.z - 0.0012));
    }
    return sum / 20.0;
  }
  void main(){
    vec3 N = normalize(vNor); if(!gl_FrontFacing) N = -N;
    vec3 E = normalize(uEye - vPos);
    float ndl = max(dot(N,uSunDir), 0.0);
    float sh = ndl > 0.0 ? shadow(uSunMap, uSunVP, vPos + N*uBias, uSoft) : 0.0;
    float occ = shadow(uTopMap, uTopVP, vPos + N*uBias*5.0, uOccSoft);
    vec3 amb = mix(uGround, uSky, N.y*0.5+0.5) * mix(1.0 - uOcc, 1.0, occ);
    vec3 col = uColor * (amb + uSun * ndl * sh);
    vec3 H = normalize(uSunDir + E);
    col += uSun * uGloss * pow(max(dot(N,H),0.0), 60.0) * sh;
    col += uSky * uGloss * 0.35 * pow(1.0 - max(dot(N,E),0.0), 3.0);
    col += uSky * 0.07 * pow(1.0 - max(dot(N,E),0.0), 4.0);
    col = mix(col, uGlow, uEmit);
    col = mix(col, 1.0 - exp(-(col-0.75)*1.6)*0.25, step(0.75, col)); /* soft highlight shoulder */
    outColor = vec4(pow(max(col,0.0), vec3(1.0/2.2)) + (hash(gl_FragCoord.yx)-0.5)/255.0, 1.0);
  }`;

  class Renderer {
    constructor(canvas, { shadowSize = 2048, preserve = false } = {}) {
      const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: preserve });
      if (!gl) throw new Error('WebGL2 is not available');
      this.gl = gl; this.canvas = canvas; this.shadowSize = shadowSize;
      this.init();
      canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
      canvas.addEventListener('webglcontextrestored', () => this.init());
    }
    init() {
      this.meshes = new WeakMap();
      this.main = this.program(VS, FS);
      this.depth = this.program(DEPTH_VS, DEPTH_FS);
      this.sunMap = this.target(); this.topMap = this.target();
    }
    program(vs, fs) {
      const gl = this.gl, p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      });
      gl.linkProgram(p);
      const u = {}, count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < count; i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    }
    target() {
      const gl = this.gl, size = this.shadowSize, tex = gl.createTexture(), fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
       [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fb };
    }
    upload(geo) {
      let m = this.meshes.get(geo);
      if (m) return m;
      const gl = this.gl, vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      [geo.pos, geo.nor].forEach((data, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
      });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      m = { vao, count: geo.idx.length };
      this.meshes.set(geo, m);
      return m;
    }
    /* walk the graph, run animations, return draw list */
    collect(root, time, env) {
      const list = [];
      const walk = (node, parent) => {
        if (node.tick) node.tick(node, time, env);
        if (!node.visible) return;
        const world = M.mul(parent, M.compose(node.p, node.r, node.s));
        if (node.geo) list.push({ node, world });
        node.children.forEach((c) => walk(c, world));
      };
      walk(root, M.identity());
      return list;
    }
    lightMatrix(dir, center, radius) {
      const eye = V.add(center, V.scale(dir, radius * 3));
      const up = Math.abs(dir[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0];
      return M.mul(M.ortho(-radius, radius, -radius, radius, 0.1, radius * 6), M.lookAt(eye, center, up));
    }
    /* view: { scene, camera, env, palette, time, jitter } */
    render({ scene, camera, env, palette, time = 0, jitter = null }) {
      const gl = this.gl;
      if (gl.isContextLost()) return;
      const list = this.collect(scene.root, time, env);
      const w = this.canvas.width, h = this.canvas.height, aspect = w / h;
      const R = scene.radius, center = scene.center;

      const fov = camera.fov, half = Math.min(fov / 2, Math.atan(Math.tan(fov / 2) * aspect));
      const dist = (scene.frame || R) / Math.sin(half) * camera.zoom;
      const ce = Math.cos(camera.el);
      const eye = V.add(center, V.scale([Math.sin(camera.az) * ce, Math.sin(camera.el), Math.cos(camera.az) * ce], dist));
      const proj = M.perspective(fov, aspect, Math.max(0.1, dist - R * 4), dist + R * 4);
      if (jitter) { proj[8] += jitter[0] * 2 / w; proj[9] += jitter[1] * 2 / h; }
      const vp = M.mul(proj, M.lookAt(eye, center, [0, 1, 0]));

      const sunVP = this.lightMatrix(env.sunDir, center, R * 1.35);
      const topVP = this.lightMatrix(env.topDir || V.norm([0.02, 1, 0.03]), center, R * 1.35);

      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(this.depth.p);
      [[this.sunMap, sunVP], [this.topMap, topVP]].forEach(([t, m]) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
        gl.viewport(0, 0, this.shadowSize, this.shadowSize);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(this.depth.u.uVP, false, m);
        list.forEach(({ node, world }) => {
          if (node.opts.noShadow) return;
          const mesh = this.upload(node.geo);
          gl.uniformMatrix4fv(this.depth.u.uModel, false, world);
          gl.bindVertexArray(mesh.vao); gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
        });
      });

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const { p, u } = this.main;
      gl.useProgram(p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sunMap.tex); gl.uniform1i(u.uSunMap, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.topMap.tex); gl.uniform1i(u.uTopMap, 1);
      gl.uniformMatrix4fv(u.uVP, false, vp);
      gl.uniformMatrix4fv(u.uSunVP, false, sunVP);
      gl.uniformMatrix4fv(u.uTopVP, false, topVP);
      gl.uniform3fv(u.uEye, eye);
      gl.uniform3fv(u.uSunDir, env.sunDir);
      gl.uniform3fv(u.uSun, env.sun);
      gl.uniform3fv(u.uSky, env.sky);
      gl.uniform3fv(u.uGround, env.ground);
      gl.uniform1f(u.uBias, R * 2.7 / this.shadowSize * 1.2);
      gl.uniform1f(u.uSoft, env.soft ?? 0.0045);
      gl.uniform1f(u.uOccSoft, env.occSoft ?? 0.03);
      gl.uniform1f(u.uOcc, env.occ ?? 0.55);
      list.forEach(({ node, world }) => {
        const mat = palette[node.mat] || palette.white, mesh = this.upload(node.geo);
        const emit = mat.emit ? mat.emit : mat.night ? env.night * mat.night : 0;
        gl.uniformMatrix4fv(u.uModel, false, world);
        gl.uniformMatrix3fv(u.uNormal, false, M.normal(world));
        gl.uniform3fv(u.uColor, mat.rgb);
        gl.uniform3fv(u.uGlow, mat.glow || mat.rgb);
        gl.uniform1f(u.uGloss, mat.gloss || 0);
        gl.uniform1f(u.uEmit, emit);
        gl.bindVertexArray(mesh.vao); gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
      });
      gl.bindVertexArray(null);
    }
  }
  EN.Renderer = Renderer;
})(window.EN);
