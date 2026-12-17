# TOONHUB — 3D ME

A full-viewport personal hero built with React, TypeScript, Vite, Tailwind CSS, Three.js, and Lucide icons. It also includes TOON, an on-device AI guide that explains the page and can drive the look controls.

The centerpiece is a live 3D point-cloud figurine built from the portrait. It slowly sways in 3D, follows the pointer, and sits on a glowing collector's stand. Because the source photo has a masked eye area, the figurine wears a custom 3D visor.

## About

Aaron Li is 11 years old, was born in Hong Kong, and likes chess and Brawl Stars. This is Aaron Li's personal 3D edition.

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

- Renders a 120k-point 3D portrait with Three.js, a tight edge glow, and a warm rim light.
- Auto-sways and responds to pointer movement.
- Loops through four looks automatically: **3D ME**, **REAL ME**, **MY SHAPE**, and **3D SHAPE**.
- Changes the background, halo, display phrase, and floating icon with each look.
- Lets the previous/next controls restart the dwell timer manually.
- Includes TOON, a chat guide that explains the 3D figure, the four looks, the controls, the tech stack, and Discover It.
- The guide can switch looks on request and highlight the matching controls.
- Links the Discover It CTA to the Zombie Uprising project through a Cloudflare tunnel.
- Uses Anton for display type and Inter for body text.
- Adapts to phones, tablets, short landscape windows, and wide desktops.
- Falls back to a static 2D render if WebGL or the point data is unavailable.

## AI guide (TOON)

TOON is the chat assistant in the bottom-right corner. It answers questions about the page, runs the four-look controls, and highlights the relevant feature. The guide is local by design: it matches questions against the site knowledge in `src/guide/guideEngine.ts`, so it needs no account, API key, or external AI service. `src/components/GuideWidget.tsx` contains the chat UI, action wiring, and feature highlights.

The guide's Discover It answer and link use the same Cloudflare tunnel URL as the main CTA.

## Assets

- `public/portrait/me-3d-points.bin` — 120k baked point positions and vertex colours, with contour points first for the edge glow and rim light.
- `public/portrait/me-3d-fallback.webp` — non-WebGL fallback.
- `src/components/Me3D.tsx` — Three.js scene and animation loop.
- `src/components/GuideWidget.tsx` — chat panel and look-control wiring.
- `src/guide/guideEngine.ts` — site knowledge and intent matching.

## Deploy

Pushes to `main` build the app and deploy it to GitHub Pages through the workflow in `.github/workflows/deploy.yml`.

Site URL: https://3020085-bit.github.io/
