# Astro Services

Astro Services is an open-source set of astrology calculation tools. The
interface is Russian. The current tool calculates natal-chart channels,
mutual receptions, boundary contributions and Personality Core. It supports
Placidus, Whole Sign from Sun, and a date-only cosmogram.

## Architecture

This version uses SvelteKit 3, Svelte 5, TypeScript for application interfaces,
and the original tested JavaScript calculation modules. Core calculations have
no browser or UI framework dependency and accept a replaceable ephemeris port.

- [Current architecture](ARCHITECTURE.md)
- [Ephemeris provider contract](docs/models/EPHEMERIS-PROVIDER.md)
- [Calculation gateway contract](docs/models/CALCULATION-GATEWAY.md)
- [Migration record and limitations](docs/plans/06-calculation-architecture-migration.md)
- [Specifications and acceptance tests](docs/specs/)

The implemented local gateway loads `@kuntay/swisseph@0.2.2` from esm.sh and
Swiss data from jsDelivr on demand. Searching cities uses Open-Meteo. The
server currently performs no astrology calculations.

## Requirements and running locally

Requires Node.js 22.17 or newer, npm, and internet access to install build
dependencies. The first calculation also requires access to the Swiss resources.

```sh
npm install
npm run dev
```

The development site is normally available at `http://localhost:5173/`.

```sh
npm run check       # Svelte and TypeScript checks
npm test            # Node.js domain and retired-controller regression tests
npm run build       # auto-adapter; Vercel and recognized hosts
npm run preview     # locally preview the application build
npm run build:static # static/SSG deployment to build/
```

An npm lockfile is deliberately absent in the supplied archive: npm registry
access was unavailable during migration. Run `npm install` in a network-enabled
environment and commit its newly generated `package-lock.json`; subsequent CI
builds should use `npm ci`.

## Hosting

Vercel is the initial target: import the repository, select SvelteKit if
prompted, and use `npm run build`. The adapter is detected automatically.
The static `build/` variant can also be hosted without an application server.
A future server may implement the same CalculationGateway through HTTP.

The current `static/` assets use root-relative links (`/astro-icons` and
`/NOTICE.html`). If deploying from a non-root subpath, configure the SvelteKit
base path and adjust these presentation-only asset paths before publishing.
The application’s shared birth URLs use the unchanged parameters `d`, `t`,
`c`, `la`, `lo`, `z`, `o`, `m` and `hs`. These URLs contain birth details.

## Verification status

The archived domain tests and the added provider-independence tests pass in
Node.js. The SvelteKit UI production build and live browser operation remain
unverified because npm packages could not be downloaded in this environment.
Review the migration record before deployment.

## License

The project's own code is published under AGPL-3.0-or-later; see [LICENSE](LICENSE).
Swiss Ephemeris and icon licenses require their own notices, retained in
[static/NOTICE.html](static/NOTICE.html) and `static/astro-icons/LICENSES/`.
The interface links to [the public source](https://github.com/xyrnelis/astro-services).
