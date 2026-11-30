/* Rooftop solar estimate. All assumptions are stated on the page. */
(function () {
  const $ = (id) => document.getElementById(id);
  const PANEL_AREA = 1.9, PANEL_KWP = 0.4, PERFORMANCE = 0.8;
  const num = (v, d = 0) => v.toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });
  function update() {
    const area = +$('area').value, sun = +$('sun').value, use = +$('use').value, factor = +$('factor').value;
    const panels = Math.floor(area / PANEL_AREA), kwp = panels * PANEL_KWP;
    const yearly = kwp * sun * 365 * PERFORMANCE;
    $('area-out').textContent = num(area) + ' m²';
    $('sun-out').textContent = num(sun, 1) + ' h a day';
    $('use-out').textContent = num(use) + ' kWh';
    $('factor-out').textContent = num(factor, 2) + ' kg/kWh';
    $('yield').textContent = num(Math.round(yearly / 10) * 10);
    $('panels').textContent = num(panels);
    $('size').textContent = num(kwp, 1) + ' kWp';
    $('cover').textContent = num(yearly / use * 100) + '%';
    $('co2').textContent = num(yearly * factor / 1000, 1) + ' t';
  }
  ['area', 'sun', 'use', 'factor'].forEach((id) => $(id).addEventListener('input', update));
  update();
})();
