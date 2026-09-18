Change only the Boomerang welcome screen background to use the reusable fluid wallpaper now implemented in the Sumeitideas workspace.

First inspect the CURRENT Boomerang welcome component, its CSS, mobile overrides, and project instructions. Preserve existing changes. Read these reference files directly:
- C:/Users/sumeitideas/Desktop/Sumeitideas/src/components/wallpaper/FluidWallpaper.jsx
- C:/Users/sumeitideas/Desktop/Sumeitideas/src/components/wallpaper/palettes.js
- C:/Users/sumeitideas/Desktop/Sumeitideas/src/components/wallpaper/fluid-wallpaper.css
- C:/Users/sumeitideas/Desktop/Sumeitideas/docs/fluid-wallpaper.md

Copy/adapt the small reusable component into Boomerang; do not create runtime imports across repository directories. Check existing animation dependencies before adding any. Default to subtle aurora with interactive=false on Android. Retain a static/reduced-motion fallback, pause animation when hidden, and clean up listeners on unmount. Use scoped styles and a decorative aria-hidden, pointer-events:none background layer.

Preserve the welcome card, text, all four steps, navigation, progress indicators, completion persistence, safe-area handling, scroll behavior, and the Android footer clearance fix. Do not copy the Investments interface or alter Boomerang's dark neumorphic design elsewhere. Do not touch BLE, security, transfers, pairing, or unrelated settings. Avoid unnecessary rewrites.

Verify desktop and phone layouts, reduced-motion behavior, narrow landscape, and all onboarding steps. If a physical Android device is connected, confirm system navigation never covers the buttons and check animation smoothness/heat; do not claim physical verification from an emulated viewport. Run relevant builds. Report changed files and clearly separate VERIFIED BY BUILD, VERIFIED BY AUTOMATED TEST, VERIFIED ON PHYSICAL DEVICE, and NOT YET VERIFIED. Do not assume the reference implementation has been benchmarked on old hardware.
