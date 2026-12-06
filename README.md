# جرّبها · Jarrebha

Verified furniture and decor offers from Amman showrooms, in Arabic and English. Every offer shows
proof of the old price, a 3D model to place in your room at its true size, the installments and
delivery, and a free 7-day price hold. You sit on it and pay in the showroom; the site never takes
payment.

| Phone (Arabic) | Phone (English) |
| --- | --- |
| ![Home page in Arabic on a phone](docs/screenshots/ar-home-phone.jpg) | ![Offer page in English on a phone](docs/screenshots/en-offer-phone.jpg) |

More in [docs/screenshots](docs/screenshots).

## Stack

- React 19 and React Router 7 in framework mode: every page is pre-rendered to static HTML (its own
  title, description, hreflang and share preview) and then runs as a full React app.
- TypeScript (strict), Vite, Tailwind CSS with logical properties, so one markup serves RTL and LTR.
- `@google/model-viewer` for 3D and AR, loaded only when a visitor opens the 3D view.
- MiniSearch with Arabic normalization and synonyms for search; Zod to validate the offer data.
- Vitest for unit and data tests, Playwright with axe for end-to-end and accessibility tests.

## Getting started

Needs Node 22.18 or newer (`.node-version` pins 24). The build scripts are TypeScript that Node runs
directly.

```bash
npm install
cp .env.example .env      # optional for local work
npm run dev               # http://localhost:5173
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Checks the data, pre-renders every page into `build/client`, then prepares it for Cloudflare Pages |
| `npm run preview` | Serves `build/client` the way Cloudflare Pages does (redirects, headers, 404), on port 4173 |
| `npm run check` | Formatting, lint, types, unit tests and the build, in one go |
| `npm test` | Unit and data tests |
| `npm run test:e2e` | End-to-end tests on a phone and a desktop screen, against the build (see below) |
| `npm run images` | Turns photos in `assets-src/` into responsive AVIF/WebP in `public/media/` |
| `npm run screenshots` | Screenshots of the main pages in both languages into `docs/screenshots/` |
| `npm run brand` | Regenerates the favicons and the site's share card |
| `npm run deploy` | Builds and publishes to Cloudflare Pages (see below) |

### End-to-end tests

```bash
npm run build
npx playwright install chromium     # once; or use your installed Chrome:
npm run test:e2e                    # PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
```

They cover saving, comparing and sharing a list, opening a shared list in a fresh browser, the
"Will it fit?" checker, Back closing every sheet, the old-route redirects and the 404 page. Every main
page in both languages is also checked with axe (WCAG 2.2 AA), for console errors and for sideways
scrolling.

## Working with the content

All content lives in `src/data/`, and `npm run build` refuses to build if any of it is wrong
(`src/data/data.test.ts`).

### Add an offer

1. Put the photos in `assets-src/offers/<name>/` and run `npm run images`.
2. Put the 3D model in `public/media/models/<name>.glb`. It must be in metres, with its front facing
   +Z, and match the offer's `dimensionsCm` within 2 cm: the build reads the model's real size and
   fails otherwise, so AR always shows the true size.
3. Add the offer to `src/data/offers.json`. `src/data/schema.ts` lists every field. An old price
   needs a price-proof photo.

Showrooms are in `src/data/showrooms.json`. Use the street and district only, never a house number.
Each showroom gets its own section on the showrooms page (`/ar/showrooms#<id>`), with its current
offers; add `instagramUrl` to show a link to its Instagram.

### Translations

The text is in `src/i18n/messages/ar.json` and `en.json`. Both files must have the same keys; a test
checks it. Plurals follow Arabic rules (`{count}` picks the right form).

### Search synonyms

`src/data/search-synonyms.json` holds groups of words that mean the same thing, in either language
(for example كنب, كنبة, sofa, couch). A search for one finds the others.

## Deploying to Cloudflare Pages

The site lives in the Pages project `ar-store-website`. From your computer, with wrangler:

```bash
npm run deploy -- preview   # a preview address, to check first
npm run deploy              # the live site
```

The live build stops without a valid `VITE_BUSINESS_WHATSAPP` in `.env` (see `.env.example`), so
the site can't go live sending reservations nowhere. The build output is `build/client` (it used to
be `dist`).

If you connect the GitHub repository to Pages instead:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `build/client` |
| Environment variables | As in `.env.example`. A build of `main` fails without a valid `VITE_BUSINESS_WHATSAPP`. |

`public/_headers` sets a strict Content Security Policy and the security headers, and
`public/_redirects` sends the old demo-store links to their new pages. Unknown paths get the app's
not-found page with a real 404. The reasons are in [docs/decisions.md](docs/decisions.md).

## Photos and 3D models

The product photos and the three 3D models (sofa, office chair, plant) are carried over from the
earlier version of this repository. The showrooms and offers are demo data, marked «عرض تجريبي» /
"Demo offer" on the site. Replace them with each showroom's own photos, models and measured sizes
before going live.

## Documentation

- [docs/redesign-plan.md](docs/redesign-plan.md): the plan this redesign followed, and how it turned out.
- [docs/decisions.md](docs/decisions.md): the technical decisions and their reasons.
