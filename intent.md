# Product Intent: Astro Services

Astro Services brings together independent astrology tools for calculating
and exploring astrological data. Each tool has a specific purpose. The platform
should support additional tools with consistent, accessible Russian UI.

Initial deployment may use a free SvelteKit-compatible host such as Vercel.
The application should remain capable of static generation where possible,
including optional deployment on GitHub Pages after configuring its base path.

Calculation Core must remain independent of UI frameworks, browser APIs,
Swiss-specific code and hosting. The same calculation contracts should permit
later local, worker and server execution with an interchangeable ephemeris
provider. Backend hosting, an external API and animated chart rendering are
possible future directions; none is currently required for operation.
