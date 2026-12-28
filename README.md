# ÁUREA · a 3D visit from construction to apartment

[Versão em português](README.pt-BR.md)

A concept demo for the Katoya portfolio, based on Pedro's original project. The current tour covers the site, the drawing, the foundations, the construction of all twenty floors, the facade, lobby, elevator, living room, dining room, kitchen and master suite.

The construction uses real-time 3D geometry. Scrolling controls the stages. **Explorar em 3D** (Explore in 3D) lets you rotate and zoom in on the building, and **Ver timelapse** (Watch timelapse) plays the construction sequence automatically. There are architecture, structure and building-systems layers, plus reduced motion and alternative content.

## Running

Use Node 22.12+ or another version compatible with Vite 8.

```sh
npm ci
npm test
npm run dev
```

Development server: `http://localhost:4180`. To generate the static version:

```sh
npm run build
npm run preview
```

## Documentation

These documents are in Portuguese.

- [Technical handoff: files, validation and limits](docs/AUREA-3D-HANDOFF.md)
- [Suggestions: four suites and a full apartment tour](docs/AUREA-PROXIMOS-PASSOS.md)
- [Screenshots and checks](docs/qa/realtime-3d-20261216/)
- [Blender source of the building](models/source/aurea-construction-pbr.blend)
- [Historical documentation of the original implementation](docs/ARQUITETURA-ORIGINAL.md)

The current entry point is `src/journey/main.js`. The earlier modules in `src/world`, `src/core` and `src/seq` remain as reference; their benchmark parameters and performance conclusions do not prove the performance of this revision.

## Current limits

Áurea and Prumo are demonstration concepts, not a property for sale or a construction-ready design. The building was reconstructed visually, without a measured architectural survey. The real-time finish does not fully match the static renders. Of the four suites in the floor plan, only the master suite is part of the 3D tour so far.

The form only previews a request. It does not send data or confirm any service. This revision does not include credentials, accounts, payments, a commercial backend or automatic publishing to Pedro's domain.
