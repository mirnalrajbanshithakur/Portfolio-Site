/* Landing page: live island, day simulation and solution illustrations */
(function (EN) {
  const $ = (id) => document.getElementById(id);
  const sky = $('sky'), canvas = $('island'), slider = $('hour'), play = $('play');
  let stage = null, playing = null;

  try { stage = new EN.Stage(canvas, { scene: 'island', spin: false }); }
  catch (err) { console.error(err); EN.fallback(canvas); }

  const kw = (v) => v.toFixed(1) + ' kW';
  function update(hour) {
    const now = EN.simulate(hour);
    $('clock').textContent = EN.clock(hour);
    $('r-solar').textContent = kw(now.solar);
    $('r-wind').textContent = kw(now.wind);
    $('r-use').textContent = kw(now.use);
    $('r-battery').textContent = Math.round(now.level * 100) + '%';
    const g = now.grid;
    $('r-grid-label').textContent = g > 0.05 ? 'Sent to grid' : g < -0.05 ? 'Bought from grid' : 'Grid';
    $('r-grid').textContent = kw(Math.abs(g) < 0.05 ? 0 : Math.abs(g));
    slider.setAttribute('aria-valuetext', EN.clock(hour));
    EN.paint(sky, 'daylight', hour);
    if (!stage) return;
    stage.setHour(hour);
    Object.assign(stage.state, {
      solar: now.solar / 5.4 * 1.2, wind: now.wind, charge: now.level,
      discharge: now.flow < -0.05 ? 1 : 0, ev: now.grid > 0.05 || now.flow > 0.05 ? 1 : 0
    });
  }

  function stop() { cancelAnimationFrame(playing); playing = null; play.textContent = 'Play day'; }
  play.addEventListener('click', () => {
    if (playing) return stop();
    play.textContent = 'Pause';
    let last = performance.now(), hour = +slider.value;
    const step = (t) => {
      hour = (hour + Math.min(0.05, (t - last) / 1000) * 1.6) % 24; last = t;
      slider.value = hour; update(hour);
      playing = requestAnimationFrame(step);
    };
    playing = requestAnimationFrame(step);
  });
  slider.addEventListener('input', () => { stop(); update(+slider.value); });
  update(+slider.value);

  document.querySelectorAll('canvas[data-scene]').forEach((el) => {
    EN.paint(el.parentElement, el.dataset.style, +el.dataset.hour);
    EN.lazyStill(el, { scene: el.dataset.scene, style: el.dataset.style, hour: +el.dataset.hour, samples: 20 });
  });
})(window.EN);
