/* Helpers shared by both pages */
(function (EN) {
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => 'rgb(' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t)).join(',') + ')';
  const skies = {
    daylight: ['#a9d8f5', '#e9f6f3'], clay: ['#dcd8cf', '#f3f0ea'], candy: ['#ffd5e5', '#fff0da'], cobalt: ['#b7d0ff', '#e7efff']
  };
  /* CSS background and text tone behind a scene for a style and hour */
  EN.sky = function (style, hour) {
    const l = EN.daylight(hour);
    const gold = l.day * (1 - EN.smooth(0.15, 0.75, Math.sin(Math.PI * (hour - 6) / 12)));
    const [top, low] = skies[style];
    const stop = (night, noon, dusk) => {
      const day = mix(night, noon, l.day);
      const parts = day.match(/\d+/g).map(Number);
      return 'rgb(' + parts.map((v, i) => Math.round(v + (hex(dusk)[i] - v) * gold)).join(',') + ')';
    };
    return {
      background: `linear-gradient(180deg, ${stop('#071230', top, '#9d9fd6')}, ${stop('#1d3260', low, '#ffc9a0')})`,
      dark: l.day < 0.5
    };
  };
  EN.paint = function (el, style, hour) {
    const s = EN.sky(style, hour);
    el.style.background = s.background; el.classList.toggle('dark', s.dark);
  };
  EN.clock = (h) => {
    const total = Math.round(h * 60) % 1440;
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  };
})(window.EN);
