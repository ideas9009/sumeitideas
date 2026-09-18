# Fluid wallpaper and Investments 2.1 migration

## Scope
Investments 2.1 is now a standalone React/Vite entry at `/investments/2.1/index.html`. Build and deploy the entire `dist` directory, not just its root HTML. The old public 2.1 HTML was replaced by `investments/2.1/index.html` and React modules; browser records were not deleted. Portfolio styles and Boomerang code were not changed by this migration.

Investments 2.0 remains at `public/investments/index.html`, SHA-256 `D6253DA0F4F0CA26058211C219AA91B2C36A5B944FC08FA4E7CCE8F7204AB2F7`.

## Reuse
Copy `src/components/wallpaper/FluidWallpaper.jsx`, `palettes.js`, and `fluid-wallpaper.css` together. Dependencies are React and Framer Motion. The supplied TSX demo was already React with TypeScript; the extracted JSX implementation removes demo controls and Tailwind dependence. It uses transform-only CSS drift rather than animated blur or shape morphing to reduce rendering work.

```jsx
import FluidWallpaper from './components/wallpaper/FluidWallpaper';

<div style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden' }}>
  <FluidWallpaper theme="aurora" appearance="dark" quality="subtle" speed="normal" interactive={false} />
  <main style={{ position: 'relative', zIndex: 1 }}>App content</main>
</div>
```

The host must have an explicit height or content height. Theme: aurora, gold, ocean, sunset, ethereal, minimal. Appearance: light/dark. Quality: subtle (three capped blobs), full (four blobs with optional fine-pointer response), static (stationary blobs). Speed: slow/normal/fast/static. Minimal renders no blobs and Investments additionally disables panel blur. Reduced-motion disables drift and pointer following. Hidden tabs pause drift and disable pointer following. CSS blur can still cost GPU time: no hardware performance guarantee is implied.

## Data compatibility
Existing `_v21` data/settings/theme/welcome keys are retained. JSON and JSON-formatted `.db` backups retain `{data, settings}`. Unknown record fields and savings transactions survive normalization. Invalid/corrupt input is rejected before replacing state. Corrupt saved records show a recovery screen; they are not automatically overwritten. Storage rollback on write failure is best-effort, not a transactional guarantee. Keep backups before deploying.

SVG/CSS charts replace the previous Chart.js rendering. Spreadsheet export retains the three original sheets and loads the existing SheetJS CDN library on demand. Google Fonts remain external. No new service worker or guaranteed offline first load is implemented. The currency converter still uses the original fixed rates and is explicitly labeled as an estimate.

## Verification
- VERIFIED BY AUTOMATED TEST: `node --test src/investments/model.test.js` — 9 tests pass, covering backup round trip, legacy settings, separate storage, malformed input, corruption, partial imports, rollback, date boundaries, and recurring totals.
- VERIFIED BY BUILD: `npm run build` emits portfolio and Investments entries. Portfolio bundle-size warning remains.
- `npm run lint` exits 0; remaining warnings are outside the new modules.
- VERIFIED IN DESKTOP BROWSER: settings at normal and 390×844 viewport; Minimal has zero blob elements; Static computes `animation-name: none`; expense dialog opens, accepts input, and cancels without saving.
- NOT YET VERIFIED: full end-to-end CRUD/import/export including actual spreadsheet download, reduced-motion/hidden-tab behavior in a physical browser/device, old-device GPU/battery cost, Android WebView integration, deployment routing on the live host.

This is not a physical-device verification report. Test with an exported copy of real 2.1 data before production deployment. No production deployment was performed.
