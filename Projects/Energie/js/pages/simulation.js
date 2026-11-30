/* A modelled day for one home: 6.4 kW solar, a small turbine and a 13.5 kWh battery.
   The curves are illustrative and are not measurements. */
(function (EN) {
  const { clamp } = EN;
  const BATTERY = 13.5, LIMIT = 1.8, RESERVE = 0.1, STEP = 0.25;
  const bell = (h, at, width) => Math.exp(-((h - at) ** 2) / width);
  const solar = (h) => 5.4 * Math.pow(Math.max(0, Math.sin(Math.PI * (h - 6) / 12)), 1.3);
  const wind = (h) => Math.max(0.1, 0.5 + 0.3 * Math.sin((h + 3) / 24 * Math.PI * 2) + 0.15 * Math.sin(h * 1.7));
  const use = (h) => 0.65 + 1.6 * bell(h, 7.5, 1.5) + 0.8 * bell(h, 13, 6) + 2.9 * bell(h, 19.2, 3.5);

  const day = [];
  let level = 0.45;
  for (let i = 0; i <= 24 / STEP; i++) {
    const h = i * STEP, s = solar(h), w = wind(h), u = use(h), spare = s + w - u;
    let flow = clamp(spare, -LIMIT, LIMIT);                       /* + charging, - discharging */
    flow = clamp(flow, -(level - RESERVE) * BATTERY / STEP, (1 - level) * BATTERY / STEP);
    day.push({ solar: s, wind: w, use: u, level, flow, grid: spare - flow });
    level = clamp(level + flow * STEP / BATTERY, RESERVE, 1);
  }
  EN.simulate = (hour) => day[Math.round(clamp(hour, 0, 24) / STEP)];
})(window.EN);
