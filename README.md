[![DOI](https://zenodo.org/badge/135442382.svg)](https://zenodo.org/badge/latestdoi/135442382)

[![License][license-img]][license-url]
[![Build Status][build-img]][build-link]
[![Coverage Status](https://coveralls.io/repos/github/HSF/phoenix/badge.svg?branch=main)](https://coveralls.io/github/HSF/phoenix?branch=main)

[build-img]: https://github.com/HSF/phoenix/actions/workflows/main.yml/badge.svg?branch=main
[build-link]: https://github.com/HSF/phoenix/actions/workflows/main.yml?query=branch%3Amain
[license-img]: https://img.shields.io/github/license/hsf/phoenix.svg
[license-url]: https://github.com/hsf/phoenix/blob/main/LICENSE

![Phoenix event display logo](https://raw.github.com/HSF/phoenix/main/packages/phoenix-ng/projects/phoenix-app/src/assets/images/logo-text.svg)

# Phoenix event display

The Phoenix event display is an experiment-independent TypeScript framework for visualising detector geometry and event data in 3D with [three.js](https://threejs.org). Experiments can share menus, controls and propagators and add their own extensions.

The repository includes the [TypeScript core library](./packages/phoenix-event-display/README.md) and an [Angular example application](./packages/phoenix-ng/README.md). A [React example](https://github.com/9inpachi/phoenix-react) is also available.

The Phoenix event display is supported by the [HEP Software Foundation](https://hepsoftwarefoundation.org) and is the official web event display of the [ATLAS experiment](https://atlas.cern).

It was selected for Google Summer of Code support in 2019, 2020 and 2021.

## Quick start

[Open the Phoenix event display](https://hepsoftwarefoundation.org/phoenix/) and select an experiment to explore sample events. No installation is required.

### Use the library in a web app

Install the package in an app that uses a JavaScript bundler. The library imports `EventEmitter` from `@angular/core`, so include Angular Core if your app doesn't already have it.

```sh
npm install phoenix-event-display
# Only if @angular/core is missing
npm install @angular/core@20
```

Add `<div id="eventDisplay"></div>` to your HTML. Once the element is in the DOM, run this code in your app's JavaScript module to display a single jet.

```js
import { EventDisplay, PhoenixLoader } from 'phoenix-event-display';

const display = new EventDisplay();
display.init({
  elementId: 'eventDisplay',
  defaultView: [0, 0, 12000, 0, 0, 0],
  eventDataLoader: new PhoenixLoader(),
});
display.parsePhoenixEvents({
  Example: { Jets: { MyJets: [{ energy: 20000, eta: 0, phi: 0 }] } },
});
```

To load your own events, replace the example object with data in the [event data format](./guides/developers/event_data_format.md).

### Docker

The `9inpachi/phoenix` image on Docker Hub predates the current release. See the [Docker smoke test](./.github/workflows/smoke_test.yml) for how to build and run an image from this repository.

## Documentation

* [User manual](./guides/users.md)
* [Developer guide](./guides/developers/README.md)
* [How to contribute](./CONTRIBUTING.md)
* [API docs](https://hepsoftwarefoundation.org/phoenix/api-docs/)

## Demo

[![Phoenix event display demo](https://raw.github.com/HSF/phoenix/main/packages/phoenix-ng/projects/phoenix-app/src/assets/images/video-cover.png)](https://www.youtube.com/watch?v=ETtkZ-mnzgQ)

## Packages

* [`phoenix-event-display`](./packages/phoenix-event-display/)  
  Phoenix event display framework
* [`phoenix-ng`](./packages/phoenix-ng/)  
  Angular example application

## Requirements

### Viewing events

The 3D display requires **WebGL 2**. You can use the hosted app on Windows, macOS, Linux or iOS with a compatible browser and graphics driver.

The [browser configuration](./packages/phoenix-ng/projects/phoenix-app/browserslist) covers the following versions.

* Chrome (last two versions)
* Edge, Safari and Safari on iOS (last two major versions)
* Firefox (latest version and ESR)

### Building from source

Use **[Node.js](https://nodejs.org/en/download/) 24** and **Yarn 3.3.1** via Corepack to match the release workflow. The main CI workflow and Dockerfile use Node.js 20, but the repository's commitlint version requires Node.js 22.12 or newer.

CI runs on Ubuntu. If you need to compile native dependencies locally, install Python 3 and a C++ toolchain. Additional packages depend on your operating system.

#### macOS

Install the graphics libraries with Homebrew.

```sh
brew install pkg-config cairo pango libpng jpeg giflib librsvg pixman
```

#### Ubuntu

```sh
sudo apt-get install build-essential python3 pkg-config xserver-xorg-dev libxi-dev libxext-dev \
  libglu-dev libglew-dev libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
```

#### Windows

For native builds, see the [developer guide's node-gyp troubleshooting steps](./guides/developers/set-up-phoenix.md#npm-error-gyp-err).

## Development

From the repository root, enable Yarn with Corepack, install dependencies and start the development server. If Corepack is missing, install it with `npm install --global corepack` first.

```sh
corepack enable
yarn install
yarn start
```

Open [http://localhost:4200](http://localhost:4200) to view the app. Both `phoenix-event-display` and `phoenix-app` run in watch mode. You can also [preview the development version](http://phoenix-dev2.surge.sh) without building locally.

### Picking up changes to `phoenix-event-display`

The two libraries reach the app by different routes, and only one of them hot reloads:

| Package                 | Resolved via                                                                    | Hot reloads |
| ----------------------- | ------------------------------------------------------------------------------- | ----------- |
| `phoenix-ui-components` | a TypeScript path mapping straight to its source (`public_api.ts`)              | yes         |
| `phoenix-event-display` | the `node_modules` symlink, whose `main` is `dist/index` — the **built** output | no          |

So a change to `phoenix-event-display` needs its `dist` rebuilt, and the dev server restarted, because Angular's watcher does not watch inside `node_modules`:

```sh
yarn workspace phoenix-event-display tsc:build
# then restart ng serve
```

`yarn start` builds the library once before handing over to the watch build and the dev server, so a fresh start always serves current code. That one-shot build matters: the watch build and `ng serve` run concurrently, and `ng serve` reliably wins the race, which used to leave it bundling a `dist` from the previous session.

If a change is in `dist` but not in the running app, compare the timestamps. Replace `phoenix-loader.js` with the file you changed. If the file is newer than the server, restart the server.

```sh
stat packages/phoenix-event-display/dist/loaders/phoenix-loader.js
ps -eo pid,lstart,args | grep '[n]g serve'
```

#### Dependency pre-bundling

Because `phoenix-event-display` resolves through `node_modules`, the dev server would treat it as a third-party dependency and pre-bundle it into `.angular/cache/**/vite/deps/`. That cache is keyed on package metadata rather than file contents, so rebuilding `dist` does not invalidate it and **even restarting the server keeps serving the stale copy** — a change can sit in `dist` for days while the browser shows the old code, with nothing to explain it.

`packages/phoenix-ng/angular.json` therefore excludes it from pre-bundling:

```jsonc
"serve": {
  "options": {
    "prebundle": { "exclude": ["phoenix-event-display"] }
  }
}
```

If you ever see a change that is in `dist`, survives a restart, and still does not appear in the browser debugger, check whether that exclusion is still in place, and clear the cache:

```sh
rm -rf packages/phoenix-ng/.angular/cache
```

## Presentations and publications

* The Phoenix event display was presented at the 2020 [HSF/WLCG virtual workshop](https://indico.cern.ch/event/941278/contributions/4084836/) and the presentation can be watched on [YouTube](https://www.youtube.com/watch?v=aFvlf9TpyEc&t=347s)
* The Phoenix event display was shown at CHEP 2021 ([abstract](https://www.epj-conferences.org/articles/epjconf/pdf/2021/05/epjconf_chep2021_01007.pdf)).

## Experiments using the Phoenix event display

### ATLAS

[PhoenixATLAS](https://github.com/ATLAS-experiment/PhoenixATLAS) is the official web event display of the [ATLAS experiment](https://atlas.cern). It can be used to visualise different versions of ATLAS Geometry, and uploaded events.

ATLAS has also used it for embedded events in Physics briefings, e.g. [Heavyweight champions: a search for new heavy W' bosons with the ATLAS detector](https://www.google.com/url?sa=t&rct=j&q=&esrc=s&source=web&cd=&cad=rja&uact=8&ved=2ahUKEwi5vtnp8Yr8AhWw9LsIHeSPBRoQFnoECCAQAQ&url=https%3A%2F%2Fatlas.cern%2Fupdates%2Fbriefing%2Fsearch-heavy-W-bosons&usg=AOvVaw3RpPlPkM5i4gdk2S27cX-C)

### FCC

The [Future Circular Collider](https://fcc.web.cern.ch) uses the [Phoenix event display](https://fccsw.web.cern.ch/fccsw/phoenix/).

### LHCb

[LHCb](https://lhcb.web.cern.ch) uses the [Phoenix event display](https://lhcb-eventdisplay.web.cern.ch/).

### Belle II

[Belle II](https://www.belle2.org) uses the [Phoenix event display](https://display.belle2.org/).

## Contact

Report bugs and request features in [GitHub Issues](https://github.com/HSF/phoenix/issues). For questions and ideas, start a conversation in [GitHub Discussions](https://github.com/HSF/phoenix/discussions).
