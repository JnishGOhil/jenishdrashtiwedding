# Jenish & Drashti — A Gujarati Wedding

A wedding invitation for 26–28 February 2027 with animated marigold petals, a live countdown, a three-day itinerary, RSVPs, and a private photo drop. The bundled photos are illustrative wedding artwork.

## Run locally

Use Node.js 24 or newer and Netlify CLI 27.17 or newer. From a checkout linked to the Netlify project, run:

```sh
npm ci
netlify dev --port 8889
```

Visit `http://localhost:8889`. The Netlify dev server handles the API, Blobs, and image resizing. The static frontend does not require a separate build step.

## Personalize the invitation

- Edit `public/wedding.mjs` for the couple's names, date range, venue, map link, and event details. Keep events in chronological order and use the `+05:30` timezone offset for events in India. Leave an event's `end` unset unless its end time is confirmed.
- Update the invitation message, sharing metadata, and static fallback text in `public/index.html`. Replace the illustrative artwork under `public/img/` with the couple's own images as needed.
- Edit `public/styles.css` for the colors and typography. The main site uses plain HTML, CSS, and JavaScript; the API is a Netlify Server written in TypeScript.

## Guest submissions

RSVPs are stored in the `rsvps` table in Netlify Database through Drizzle ORM. Authorized project members can inspect the table in the database for the relevant deploy context. To change the schema, edit `db/schema.ts` and generate a migration with `npm run db:generate -- --name describe_the_change`. Netlify applies the committed migrations at deployment.

Photos are resized to JPEGs in the browser and saved as private Netlify Blobs objects. The public photo album contains only the supplied wedding imagery; the API never lists or serves guest uploads. Authorized project members can list and download photos from a linked checkout:

```sh
netlify blobs:list wedding-photos
netlify blobs:get wedding-photos <photo-key> --output photo.jpg
```

Use the `wedding-photos-preview` store for uploads to deployed previews and branch deploys.
