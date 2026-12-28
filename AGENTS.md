# Project

Personal profile/portfolio site for Chayapol Bunnag. Astro (static) + Tailwind CSS v4 + TypeScript. Single page.

## Gotchas

- **Node ≥ 22.12.0 required** (Astro 7). The default shell here runs Node 18 — switch first (`nvm use 22`) or builds fail with a native-binding error.
- **Use pnpm** (a `pnpm-lock.yaml` is committed). Installing under Node 18 skips the Tailwind native binding; reinstall under Node 22+ if you hit `@tailwindcss/oxide` errors.

## Content is data-driven

All copy lives in `src/data/profile.ts`, typed by `src/types/profile.ts`. Components consume props from there — **never hardcode strings in components**. To change content, edit the data file.

Experience is grouped by workplace: one `Experience` entry per company, with `roles[]`, a single `summary`, and a single `skills[]`.

## Styling

Tailwind v4 via `@tailwindcss/vite`. Design tokens are CSS variables in `src/styles/global.css` under `@theme` (e.g. `--color-accent`), exposed as utilities like `text-accent`. No inline styles (CSS custom properties for per-item values are the one exception).

## Home scene

The page is an illustrated landscape, `src/components/Scene.astro` (inline SVG layers). Parallax strength per layer is the `depth` table at the top of that file; `.layer` bleeds 32px/16px past the viewport, so keep depths below 32.

It has four seasons, set by `data-season` on `<html>`: an inline head script picks it from the visitor's month (`src/data/seasons.ts`, check with `node src/data/seasons.check.ts`), and `SeasonButton.astro` cycles it without persisting. Spring is the `@theme` palette; other seasons override tokens in `global.css`. Shapes that belong to some seasons only carry `data-in="summer autumn"`.

The scene is a fixed backdrop behind a normally scrolling page: a 100svh first screen, then `AboutSection`, `ProjectsSection` (shell: `Section.astro`) and `Footer`. `src/scripts/motion.ts` is the only frame-by-frame loop: mouse and scroll parallax, the opacity of `#veil` (the blur over the scene) and the portrait shrinking into its dock; its constants are at the top. The veil's look is `--veil-blur/-dim/-tint` in `global.css`. Never animate a blur radius. Shapes at the bottom edge need the soil rects in the foreground layer, because scrolling lifts it.

`PortraitButton.astro` is a sticky zero-height line carrying the portrait. Its menu holds both arcs: links to the sections on the left, `ContactLinks.astro` on the right. Mouse hover opens it, a click pins it, tap and Enter toggle it; once scrolled, the portrait leads back to the top instead. Sizes are `--portrait-size`, `--dock-size` and `--arc` in `global.css`, the angle between items is `STEP` in each file, and `.orbit` in `global.css` is the show/hide animation. Controls share the pale `frost` / `glass` utilities there. `Avatar.astro` is the owner's portrait. It blinks, glances around and follows the mouse: timers there set `--x`/`--y` and CSS transitions do the moving (travel per part is `--far` in its styles, timing the constants atop its script). It holds still during scrolling and under reduced motion; keep both. Fuji is offset to clear the button via `.fuji` in `Scene.astro` (one value per aspect ratio).

`Greeting.astro` is the line above the portrait, rotating through `profile.greetings`; speed and hold are the constants at the top of its script.

## SEO / deploy

- Deployed URL is set as `site` in `astro.config.mjs` (`https://chayapolb.me`) — drives canonical, OG image URL, sitemap, and `robots.txt`.
- `public/og.png` is a **static** social-preview image; regenerate it if the name/headline changes: open the built page in spring at 1200x630, hide the controls, petals and torii, centre the sun and a 250px portrait at y 210, add an ink fade with the name and headline at the bottom, and screenshot at 2x, scaled down.
- `favicon.ico` (16/32/48) and `apple-touch-icon.png` (180, square corners) are rendered from `public/favicon.svg`; bump `?v=` in `BaseLayout.astro` when they change.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
