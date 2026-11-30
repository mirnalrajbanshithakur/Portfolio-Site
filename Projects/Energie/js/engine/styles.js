/* Art direction: material palettes and lighting for each illustration style */
(function (EN) {
  const { rgb, V, clamp, smooth } = EN;
  const base = {
    grass: '#8fd05c', grassDeep: '#63ad48', soil: '#b9825a', soilDeep: '#8c5c45', rock: '#9aa6b2',
    leaf: '#2f9e6a', leafLight: '#63c27a', trunk: '#8a5a3c', white: '#f4f6f8', metal: '#b9c4cf',
    dark: '#2b3a4c', panel: '#17458f', frame: '#dbe4ee', roof: '#ef6a4b', wall: '#fff1dc', door: '#2f6fd6',
    window: '#86c8ee', water: '#3cb6e3', foam: '#d9f4fb', accent: '#ffc22e', car: '#2f6fd6',
    path: '#e6d3b3', cloud: '#ffffff', charge: '#35d07f', cell: '#41546b'
  };
  const sets = {
    daylight: { name: 'Daylight', note: 'Full colour for product pages', colors: {} },
    clay: { name: 'Clay', note: 'One neutral material, energy in yellow', colors: {
      grass: '#dedbd5', grassDeep: '#cbc7bf', soil: '#c2bdb4', soilDeep: '#aba59c', rock: '#b4aea5', leaf: '#cfcbc3',
      leafLight: '#e3e0da', trunk: '#b4aea5', white: '#f1efeb', metal: '#cdc9c2', dark: '#8c877f', panel: '#ffb81f',
      frame: '#f1efeb', roof: '#d5d0c8', wall: '#ebe8e2', door: '#a9a39a', window: '#b6b1a8', water: '#bcc6c9',
      foam: '#e6eaeb', car: '#e8e5df', path: '#cfcac1', cloud: '#f5f3ef', charge: '#ffb81f', cell: '#a9a39a' } },
    candy: { name: 'Candy', note: 'Soft pastels for campaigns and social', colors: {
      grass: '#a9e6c3', grassDeep: '#83d1ad', soil: '#f4b8a4', soilDeep: '#d9948f', rock: '#c9bfe6', leaf: '#59c3a8',
      leafLight: '#8fdcc0', trunk: '#c98d86', white: '#fffafc', metal: '#d5d3ee', dark: '#5e588c', panel: '#6e6ad6',
      frame: '#f1eeff', roof: '#ff8fa8', wall: '#ffeede', door: '#7f7be0', window: '#b4dcff', water: '#86d5f2',
      foam: '#e4f8ff', accent: '#ffd35c', car: '#ff8fa8', path: '#fbe3cf', charge: '#4fdba0', cell: '#857fb5' } },
    cobalt: { name: 'Cobalt', note: 'Two-tone system for diagrams and decks', colors: {
      grass: '#3f7ff0', grassDeep: '#2b63cf', soil: '#1e479d', soilDeep: '#16357a', rock: '#2a529f', leaf: '#8fb7ff',
      leafLight: '#b9d2ff', trunk: '#1e479d', white: '#eef4ff', metal: '#a9c4f5', dark: '#102a63', panel: '#102a63',
      frame: '#cfe0ff', roof: '#ffc22e', wall: '#dbe8ff', door: '#102a63', window: '#7fb0ff', water: '#79d3ff',
      foam: '#d8f3ff', car: '#eef4ff', path: '#8fb7ff', cloud: '#cfe0ff', charge: '#ffc22e', cell: '#2b4f9a' } }
  };
  const gloss = { panel: 0.55, window: 0.4, water: 0.5, car: 0.35, metal: 0.18, frame: 0.15 };

  function palette(key = 'daylight') {
    const colors = Object.assign({}, base, sets[key].colors), out = {};
    for (const k in colors) out[k] = { rgb: rgb(colors[k]), gloss: gloss[k] || 0 };
    out.window.night = 0.95; out.window.glow = rgb('#ffd987');
    out.charge.emit = 0.65; out.charge.glow = rgb(colors.charge);
    out.spark = { rgb: rgb('#ffc22e'), emit: 0.92, glow: rgb('#ffd14a') };
    out.lamp = { rgb: rgb(colors.white), night: 1, glow: rgb('#ffeab0') };
    return out;
  }

  /* lighting for a time of day in hours, 0 to 24 */
  function daylight(hour) {
    const t = (hour - 6) / 12;                       /* 0 sunrise, 1 sunset */
    const elevation = Math.sin(Math.PI * t);         /* below 0 at night */
    const day = smooth(-0.12, 0.2, elevation);
    const gold = day * (1 - smooth(0.15, 0.75, elevation));
    const a = Math.PI * clamp(t, 0.04, 0.96);
    const sunDir = day > 0.03
      ? V.norm([Math.cos(a) * 0.9, 0.2 + Math.max(0, elevation) * 0.85, 0.5])
      : V.norm([-0.35, 0.8, 0.45]);                  /* moonlight */
    const mix = (night, noon, dusk) => V.lerp(V.lerp(night, noon, day), dusk, gold);
    return {
      sunDir, night: 1 - day, day,
      sun: mix([0.1, 0.17, 0.34], [1.02, 0.95, 0.84], [1.15, 0.55, 0.24]),
      sky: mix([0.09, 0.14, 0.3], [0.56, 0.66, 0.82], [0.46, 0.4, 0.58]),
      ground: mix([0.04, 0.05, 0.1], [0.36, 0.31, 0.27], [0.34, 0.21, 0.18])
    };
  }

  EN.styles = sets;
  EN.palette = palette;
  EN.daylight = daylight;
})(window.EN);
