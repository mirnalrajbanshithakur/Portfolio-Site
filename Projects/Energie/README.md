# Energie: clean energy website and 3D illustration exploration

A concept brand. Plain HTML, CSS and JavaScript with no build step and no libraries.

## Run it

Open `index.html` in a current browser. WebGL2 is required for the 3D art.
Fonts come from Google Fonts; offline, system fonts are used.
To serve it locally: `python3 -m http.server 8000`, then visit http://localhost:8000.

## Files

| Path | What it holds |
| --- | --- |
| `index.html` | Landing page: live 3D home, solutions, process, solar estimator |
| `explore.html` | 3D studies: viewer, light study, style board |
| `css/tokens.css` | Colours (light and dark), fonts, spacing |
| `css/base.css` | Header, footer, buttons, sliders |
| `css/home.css`, `css/explore.css` | Page layouts |
| `js/engine/math.js` | Vectors, matrices, colour helpers |
| `js/engine/geometry.js` | Procedural shapes |
| `js/engine/node.js` | Scene graph |
| `js/engine/renderer.js` | WebGL2 shaders, soft shadows, sky occlusion |
| `js/engine/styles.js` | The four art directions and time-of-day lighting |
| `js/engine/stage.js` | Orbit controls and high quality still renders |
| `js/scenes/parts.js` | Turbine, panel, house, battery, car, trees, cables |
| `js/scenes/*.js` | One file for each of the six scenes |
| `js/ui.js` | Sky backgrounds and clock |
| `js/pages/simulation.js` | Modelled energy day |
| `js/pages/estimator.js` | Rooftop estimate |
| `js/pages/home.js`, `js/pages/explore.js` | Page behaviour |
| `assets/favicon.svg` | Icon |
| `assets/renders/` | 1600 x 1200 PNG stills with transparent backgrounds |

## Change things

- **Colours of a 3D style:** edit `sets` in `js/engine/styles.js`.
- **Add a scene:** create a file in `js/scenes/` that sets `EN.scenes.name`, add its script tag
  to both pages, and add the name to `keys` in `js/pages/explore.js`.
- **Brand colours and fonts:** edit `css/tokens.css`.

## About the numbers

The energy day on the home page is a simulation of an example home, not measured data.
The estimator uses 400 W panels of 1.9 m² and an 80% performance ratio:
yearly kWh = kWp x peak sun hours x 365 x 0.8. Replace these before any real-world use.
