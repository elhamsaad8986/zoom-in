# Zoom In

An educational Progressive Web App about the human body, in Arabic and English.
Zoom from the whole body → system → organ → tissue → cell → nucleus → chromosome → DNA → gene → nucleotide → its parts → atoms.

- 3D models drawn in code with [Three.js](https://threejs.org) (MIT).
- Works offline after the first visit, installs on Android and iPhone, and updates itself.
- Four explanation levels (easy, normal, hard, expert), several themes, light/dark mode.
- All content lives in `content/*.json`, separate from the code. Every fact is linked to trusted sources (OpenStax, MedlinePlus, genome.gov, NHLBI, WHO).

## Structure
- `index.html`, `css/`, `js/`: the app (vanilla ES modules, no build step).
- `content/`: texts, lessons, quizzes and sources.
- `icons/`, `manifest.webmanifest`, `sw.js`: PWA files. Run `python3 tools/build_sw.py` before each deploy to refresh the offline cache list and version.
- `fonts/`: OFL-licensed fonts (Cairo, Baloo Bhaijaan 2, Tajawal, Lemonada, Readex Pro, El Messiri, Changa, Fredoka).

## Run locally
Serve the parent folder so the app lives under `/zoom-in/`, e.g. `python3 -m http.server` and open `http://localhost:8000/zoom-in/`.

Educational use only; not medical advice.
