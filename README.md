# TOONHUB — 3D ME

A full-viewport personal hero built with React, TypeScript, Vite, Tailwind CSS, Three.js, and Lucide icons.

The centerpiece is a live 3D point-cloud figurine built from the portrait. It slowly sways in 3D, follows the pointer, and sits on a glowing collector's stand. Because the source photo has a masked eye area, the figurine wears a custom 3D visor.

## Run locally

```bash
pnpm install
pnpm dev
```

## Production build

```bash
pnpm build
pnpm preview
```

## What it does

- Renders a 64k-point 3D portrait with Three.js at 60fps.
- Glow is drawn only for silhouette points; interior glow is not rendered.
- Auto-sways and responds to pointer movement.
- Pauses the render loop whenever the stage is off-screen or the tab is hidden.
- Loops through four looks automatically: **3D ME**, **REAL ME**, **MY SHAPE**, and **3D SHAPE**.
- Changes the background, halo, display phrase, and floating icon with each look.
- Lets the previous/next controls restart the dwell timer manually.
- Uses Anton for display type and Inter for body text.
- Adapts to phones, tablets, short landscape windows, and wide desktops.
- Falls back to a static 2D render if WebGL or the point data is unavailable.

## Assets

- `public/portrait/me-3d-points.bin` — baked point positions and vertex colours.
- `public/portrait/me-3d-fallback.webp` — non-WebGL fallback.
- `src/components/Me3D.tsx` — Three.js scene and animation loop.

## Deploy

Pushes to `main` build the app and deploy it to GitHub Pages through the workflow in `.github/workflows/deploy.yml`.

Site URL: https://3020085-bit.github.io/
