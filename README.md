# Evergreen — Interactive Christmas Experience

A responsive Christmas landing page with two distinct art directions:
- **Night mode:** cinematic snowy night, aurora layers, stars, deep blue palette and warm gold accents.
- **Day mode:** bright snowy morning, red-and-white festive palette and a different generated landscape.

## Features
- Responsive desktop, tablet and phone layouts.
- Theme switch remembers the selected mode using `localStorage`.
- Canvas snowfall with depth, wind drift, pointer/touch repulsion and click/tap snow bursts.
- Animated aurora, twinkling stars, drifting landscape and Santa's sleigh flyby.
- Live countdown to the next December 25 (local time).
- Interactive wish modal and snowfall toggle.
- Reduced-motion support and no JavaScript dependencies.
- All artwork is local WebP; no external image hotlinks.

## Run locally
Open `index.html` in a modern browser. For best results, use a local static server (for example, VS Code Live Server or `python -m http.server 8000`).

## Deploy to GitHub Pages
1. Extract the ZIP.
2. Upload `index.html`, `style.css`, `script.js`, `README.md`, and the `assets/` folder to the root of your repository.
3. In GitHub, open **Settings → Pages**.
4. Select **Deploy from a branch**, choose your main branch and `/ (root)`, then save.

## Asset notes
- `assets/night-scene.webp` — generated cinematic night landscape.
- `assets/day-scene.webp` — generated bright daytime winter landscape.
- `assets/festive-scene.webp` — generated festive village detail image.
- `assets/tree1.webp` and `assets/tree2.webp` — preserved tree asset names from the supplied project.
- `assets/reindeer.webp` — supplied reindeer artwork retained in the asset bundle.

The tree and reindeer assets are included for future scene layering; the current hero uses the composed landscape images to avoid awkward cutout edges or low-quality silhouette overlays.

## Latest performance update
- Snow rendering now uses batched canvas drawing, a capped device-pixel ratio, a responsive particle budget, and pauses when the tab is hidden.
- Santa's sleigh, reindeer team, and glowing trail have been removed.
