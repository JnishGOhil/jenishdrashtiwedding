# Project Guide

`public/` is the static publish directory. `public/index.html` holds the invitation layout, dialogs, and social metadata; `public/styles.css` contains the responsive styles and reduced-motion rules; `public/invite.mjs` wires up the interactions. `public/wedding.mjs` is the shared source of event IDs, dates, and display details. The browser uses it for rendering and the server uses it to validate RSVP selections. Keep event dates in ISO 8601 with an explicit timezone.

`netlify/server/index.ts` handles the two POST endpoints, `/api/rsvp` and `/api/photos`. It keeps guest data private: there are no public read or listing routes. RSVP rows use Drizzle with the Netlify Database provisioned for the project; schema and client code live in `db/`, and migrations live in `netlify/database/migrations/`. Guest photo binaries use Netlify Blobs, separately scoped by production and non-production store name. Keep the request size limits, file validation, and stable submission IDs when modifying the forms.

Use native HTML controls and dialogs, CSS custom properties for shared visual tokens, and browser modules without a bundler. Render guest-supplied UI values as text, not HTML. Serve the bundled artwork through Netlify Image CDN, and do not add guest uploads to the public image paths.
