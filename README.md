# AgriCycle AI

AgriCycle AI is a crop-residue planning prototype developed during the 1M1B AI for Sustainability virtual internship. It compares residue-management pathways based on cost, transport distance, machinery availability and user priorities. A Leaflet map supports location-based exploration, and the selected pathway can be turned into an action plan.

## Run locally

Use Node.js and npm.

```sh
npm ci
npm run dev
npm test
npm run build
```

## Try the demo

Open the [hosted demo](https://agri-cycle-ai-ten.vercel.app/) or run it locally. From the landing page, load the **12-day sample** to compare feasible options or the **1-day sample** to see why each option is excluded. Both cases are fictional. Adjust the sowing date or farmer priority to compare results.

The browser filters by crop, the time required and access to compatible equipment. It ranks only feasible pathways. Costs use per-acre benchmarks and distances are straight-line estimates from district centres.

To preview the production build locally, run `npm run build` and `npm run preview`. For static hosting, serve `dist/`.

## Project structure

- [`src/engine/solver.ts`](src/engine/solver.ts) implements pathway scoring.
- [`src/data`](src/data) contains example pathways and resources.
- [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) describes intended workflows.
- [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) documents planned verification.

The prototype uses seeded resource data. Confirm availability and costs locally before acting on an assessment.
