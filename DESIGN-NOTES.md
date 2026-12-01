# NEKI Portfolio — redesign notes

## What's changed

- Refined the graphite / emerald visual system, type hierarchy, spacing and card surfaces.
- Rebuilt the mobile navigation behavior: predictable breakpoint, outside-click and Escape close, larger touch targets and safe-area spacing.
- Replaced the percentage-based problem infographic with a clear three-part visitor journey; removed unsupported conversion-loss figures.
- Rebuilt the “Под ключ” section as a four-stage project flow with explicit deliverables and one point of contact.
- Added native-resolution image inspection to project screens and preserved original screenshot aspect ratios instead of cropping them.
- Refined the Neo Barber case and added two original editorial barbershop photos.
- Replaced the generic NEO Flow dashboard concept with MIRA Venue: a banquet-venue website concept featuring event formats, capacity, gallery, and date requests. Desktop and mobile screens are vector SVG for crisp enlargement.
- Added a realistic detailing-studio car photograph to Neo Auto and retained the MacBook + iPhone presentation for every visible project.
- Project cards now describe customer-facing functions rather than listing implementation technologies. Scroll reveals, button feedback, carousel controls, and reduced-motion support are included.
- Removed unused NEO DENT image files from the public assets.
- Added `design/NEKI-design-system.svg`, an SVG artboard that can be imported into Figma for further design work.

## Project notes

MIRA Venue and Neo Barber are portfolio concepts, not claims that a deployed commercial product or real client project exists. Keep the “Концепт” label visible.

The project remains on its existing React + Vite stack. No UI framework was added just for appearance: the reference sites informed composition and component patterns, while existing project components and styles were retained to avoid unnecessary bundle weight.

## Local verification

Run from this folder:

```bash
npm ci
npm run typecheck
npm run build
npm test
```

The source environment used to prepare this archive did not have the project's npm dependencies available, and package installation could not complete because the package registry request timed out. JSON and SVG assets were validated locally; run the commands above after installing dependencies before deploying.
