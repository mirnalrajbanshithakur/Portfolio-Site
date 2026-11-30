/* 3D studies: interactive viewport, light study and style board */
(function (EN) {
  const $ = (id) => document.getElementById(id);
  const view = $('viewport'), canvas = $('stage'), slider = $('hour');
  const keys = ['island', 'wind', 'solar', 'storage', 'charging', 'hydro'];
  const current = { scene: 'island', style: 'daylight', hour: 10.5 };
  let stage = null;

  try { stage = new EN.Stage(canvas, { scene: current.scene, hour: current.hour }); }
  catch (err) { console.error(err); EN.fallback(canvas); }

  const swatch = { daylight: '#8fd05c', clay: '#dedbd5', candy: '#ff8fa8', cobalt: '#3f7ff0' };
  function choices(host, list, field) {
    list.forEach(([key, label]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'choice'; b.dataset.key = key;
      if (field === 'style') { const dot = document.createElement('span'); dot.className = 'swatch'; dot.style.background = swatch[key]; b.append(dot); }
      b.append(label);
      b.addEventListener('click', () => show({ [field]: key }));
      host.append(b);
    });
  }
  choices($('scenes'), keys.map((k) => [k, EN.scenes[k].title]), 'scene');
  choices($('styles'), Object.entries(EN.styles).map(([k, s]) => [k, s.name]), 'style');

  function show(change) {
    const newScene = change.scene && change.scene !== current.scene;
    Object.assign(current, change);
    const { scene, style, hour } = current;
    $('title').textContent = EN.scenes[scene].title;
    $('about').textContent = EN.scenes[scene].about;
    $('style-note').textContent = EN.styles[style].note;
    $('hour-out').textContent = EN.clock(hour);
    slider.value = hour;
    document.querySelectorAll('#scenes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.key === scene));
    document.querySelectorAll('#styles button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.key === style));
    EN.paint(view, style, hour);
    if (!stage) return;
    if (newScene) stage.setScene(scene);
    stage.setStyle(style); stage.setHour(hour);
    stage.state.solar = EN.daylight(hour).day;
  }

  slider.addEventListener('input', () => show({ hour: +slider.value }));
  const spin = $('spin');
  const spinLabel = () => { spin.textContent = stage && stage.spin ? 'Stop turning' : 'Turn'; };
  spin.addEventListener('click', () => { if (stage) { stage.spin = !stage.spin; spinLabel(); } });
  canvas.addEventListener('en:grab', () => setTimeout(spinLabel));
  canvas.addEventListener('keyup', spinLabel);
  $('zoom-in').addEventListener('click', () => stage && stage.zoom(0.88));
  $('zoom-out').addEventListener('click', () => stage && stage.zoom(1.14));
  $('reset').addEventListener('click', () => stage && stage.setScene(current.scene));
  spinLabel();

  function tile(host, opts, label) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tile';
    const c = document.createElement('canvas'); c.width = 520; c.height = 400;
    c.setAttribute('aria-hidden', 'true');
    const s = document.createElement('span'); s.textContent = label;
    b.append(c, s); host.append(b);
    EN.paint(b, opts.style, opts.hour);
    EN.lazyStill(c, Object.assign({ samples: 16 }, opts));
    b.addEventListener('click', () => { show(opts); view.scrollIntoView({ block: 'center' }); });
  }
  [[7, 'Sunrise 07:00'], [12, 'Noon 12:00'], [17.25, 'Golden hour 17:15'], [21, 'Night 21:00']]
    .forEach(([hour, label]) => tile($('light-board'), { scene: 'island', style: 'daylight', hour }, label));
  keys.slice(1).forEach((scene) => Object.keys(EN.styles).forEach((style) =>
    tile($('style-board'), { scene, style, hour: 10.5 }, EN.scenes[scene].title + ', ' + EN.styles[style].name.toLowerCase())));

  show({});
})(window.EN);
