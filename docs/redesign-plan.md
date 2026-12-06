# Redesign plan: «جرّبها» (Jarrebha)

Branch: `redesign-jarrebha`, cut from `main`. The unmerged `fix/favicon` branch is not included, because the new brand replaces the favicon anyway.

## 1. What is there today

| Area | Today |
|---|---|
| Stack | React 18, TypeScript (strict already on), Vite 5, Tailwind 3.4, `react-router-dom` 7.18 in library mode (`BrowserRouter`), `lucide-react` |
| 3D/AR | `<model-viewer>` 3.4.0 from the Google CDN, loaded on **every** page in `index.html`. The product page uses `ar-scale="auto"`, so the buyer can pinch-resize the piece in AR, which breaks the true-size promise. |
| Pages | `Home`, `ProductDetail`, `Cart`, `Solutions`, `Accounts`, plus a cart context |
| Data | `src/data/products.ts`: 3 products with SAR prices, inches and lbs, and B2B specs (BIFMA, SKUs) |
| Assets | `couch.glb` 466 KB (already Draco-compressed), `office_chair.glb` 1.75 MB, `plant.glb` 1.5 MB; JPEG and PNG photos (two PNGs are about 500–600 KB each); no USDZ files |
| Hosting | Cloudflare Pages with a `/* /index.html 200` SPA fallback |
| Baseline | `typecheck` passes. `build` passes (68.6 KB gzip JS). `lint` has **6 errors**, including hooks called after an early return in `ProductDetail`, which is a real bug. There are no tests. |
| Other | `@supabase/supabase-js` is installed but never imported. The home hero hot-links an Unsplash image. `.bolt/` and the README badge are Bolt.new leftovers. |

## 2. Target architecture

**Keep:** React, TypeScript strict, Vite, Tailwind, lucide-react, the `@/` alias, the three GLB models and the couch photos.

**Change:**

1. **React Router v7 framework mode with pre-rendering** (`@react-router/dev`, same major version as today).
   - `ssr: false` plus `prerender` lists every page in both languages: home, every offer, search, list, how-it-works, complaint and privacy.
   - Each page becomes a static HTML file with its own `<title>`, description, `hreflang` and Open Graph tags. A shared offer shows its own photo and price.
   - Pages hydrate into the full React app, so everything stays interactive.
   - Hosting stays static on Cloudflare Pages. The output folder changes (see Risks).
2. **Design tokens** as CSS custom properties in `src/styles/tokens.css`, mapped into the Tailwind theme.
   - The brand colours, a spacing scale, radii, a type scale and z-index.
   - Logical utilities only (`ms-*`, `pe-*`, `start-*`), so RTL and LTR come from the same markup.
3. **Self-hosted fonts** through Fontsource: Readex Pro (variable) and IBM Plex Sans Arabic.
   - This removes the Google Fonts request, and the fonts are split by script, so English pages don't download Arabic glyphs.
4. **`@google/model-viewer` from npm**, at a pinned version, dynamically imported only when the 3D tab opens.
   - `ar-scale="fixed"`.
   - Quick Look on iPhone uses the USDZ that model-viewer generates from the GLB, so no USDZ files are needed now.

### Folder structure

```
app/                     React Router framework entry (root.tsx, routes.ts, routes/*)
src/
  features/
    offers/              OfferCard, OfferPage parts, offers.repository.ts, offer.logic.ts
    search/              SearchSheet, SearchPage, search.service.ts, normalize.ts
    reservation/         ReservationSheet, Confirmation, reservation.service.ts
    viewer/              ModelViewer (lazy), hotspots, dimension lines, AR button
    fit/                 "Will it fit?" logic + UI
    list/                saved offers, compare, share
  components/ui/         Button, Chip, Sheet, Tabs, Lightbox (presentational only)
  i18n/                  ar.json, en.json, t.ts, locale.ts
  lib/                   format.ts, analytics.ts, config.ts, user-agent.ts, storage.ts
  data/                  offers.json, showrooms.json, search-synonyms.json, schema.ts
  styles/                tokens.css, base.css
tests/e2e/               Playwright specs
docs/                    this plan, decisions.md
```

### Routes

| Path | Page |
|---|---|
| `/` | Sends the visitor to the saved language, otherwise `/ar` (with a no-JS fallback to `/ar`) |
| `/:lang` | Home |
| `/:lang/offer/:id` | Offer page |
| `/:lang/search` | Search and filters (state in the URL) |
| `/:lang/list` | Saved offers and comparison |
| `/:lang/how-it-works`, `/:lang/complaint`, `/:lang/privacy` | Small pages |
| `*` | 404 in both languages |
| `/product/*`, `/cart`, `/solutions`, `/accounts` | 301 to `/ar`, so old shared links don't break |

## 3. Libraries to add, and why

| Library | Why | Instead of |
|---|---|---|
| `@react-router/dev` (+ the matching runtime package) | Pre-rendering and per-page meta for link previews | Next.js: a bigger move for no gain here |
| `@google/model-viewer` | Pinned version, no CDN dependency, lazy-loaded | The CDN script on every page |
| `minisearch` | Prefix and fuzzy search with field boosts and custom Arabic term processing, about 7 KB gzip | Fuse.js (no prefix index, slower), or hand-rolled |
| `zod` | Validates offers and showrooms, so a bad offer (an old price without proof) fails the build | Hand-written checks |
| `@fontsource-variable/readex-pro`, `@fontsource/ibm-plex-sans-arabic` | Self-hosted fonts, split by script | Google Fonts CDN |
| Dev: `vitest`, `@playwright/test`, `@axe-core/playwright`, `prettier` | Unit tests, end-to-end tests, accessibility checks, formatting | Nothing today |

**Not adding:**
- An i18n library: a typed `t()` helper of about 60 lines with `Intl.PluralRules`.
- An animation library: CSS transitions plus the View Transitions API where supported.
- A drawer library: our own `Sheet` on `<dialog>` with pointer-event drag, guided by the `gestures` skill.

If the gestures skill shows our own sheet can't track the finger well on Android, I will come back to you before adding a library.

**Removing:** `@supabase/supabase-js` (unused today; we add it back when reservations move to Supabase).

## 4. Files to delete

| File | Why |
|---|---|
| `src/context/CartContext.tsx` | No cart: we never take payment |
| `src/pages/Cart.tsx`, `Solutions.tsx`, `Accounts.tsx` | B2B pages |
| `src/pages/Home.tsx`, `src/pages/ProductDetail.tsx` | Rebuilt as `app/routes/*` and `src/features/*` |
| `src/components/Header.tsx`, `Footer.tsx` | Rebuilt in the new layout |
| `src/data/products.ts` | Replaced by `offers.json` + `showrooms.json` (SAR, inches and SKUs go away) |
| `src/App.tsx`, `src/main.tsx`, `index.html` | Replaced by the framework entry (`app/root.tsx`) |
| `public/og-image.png`, `favicon*.png`, `favicon.svg`, `apple-touch-icon.png` | Old DimensionX brand, replaced by Jarrebha versions |
| `tools/og-card.html`, `tools/favicon-gen.html` | Old-brand generators, replaced by Jarrebha versions |
| `public/assets/images/chairs_side_1.png`, `chair_side_2.png` | Re-encoded as WebP/AVIF (the PNGs are about 1.1 MB together) |
| `.bolt/`, the Bolt badge in `README.md` | Bolt.new leftovers. **Tell me if you still use Bolt**, and I'll keep them. |

I won't touch `.mcp.json`, `.claude/`, `.playwright-mcp/`, `.wrangler/`, `backups/` or `node_modules/`.

## 5. Demo data

- **Showroom:** «بيت الريم», خلدا. It is fictional and every offer is tagged «عرض تجريبي» / "Demo offer".
- **Offers**, using the existing models:

| Offer | Model | Size (cm) |
|---|---|---|
| A 3-seat sofa at about 249 JD | `couch.glb` | about 213 × 107 × 84 |
| A home-office chair | `office_chair.glb` | about 75 × 77 × 115 |
| A floor plant with a ceramic pot | `plant.glb` | about 15 × 15 × 36 |

- I'll confirm each size against the model itself in a Playwright test (model-viewer's `getDimensions()`), so the true-size claim is checked, not assumed.
- Prices, installment plans and the price-proof images are placeholders, clearly marked as demo.
- I'll also compress `office_chair.glb` and `plant.glb` the same way `couch.glb` was compressed: about 1.5 MB down to well under 1 MB each.

## 6. Phases (one or more commits each)

1. **This plan.** ← you are here
2. **Foundation:**
   - Move to framework mode with pre-rendering.
   - Tooling: Prettier, Vitest, Playwright, and fixing the current lint errors.
   - Tokens and fonts.
   - i18n with `t()`, formatting and plurals.
   - The layout shell (header, footer, language switch) and the 404 page.
3. **Data and domain logic:** the Zod schema, the data files, the pure functions and their unit tests.
4. **Pages and components:** home, offer card, offer page and the small pages.
5. **Search:** normalization, synonyms, MiniSearch, filters and URL state, plus its tests.
6. **Reservation flow:** the form, Jordanian mobile validation, consent, confirmation and the WhatsApp handoff.
7. **Interactive features:** hotspots, dimension lines, "Will it fit?", the installment calculator, the gallery, "My list" with compare, and micro-interactions.
8. **Hardening:**
   - The `mobile-native` and `break-ui` passes.
   - Accessibility (axe) and performance (Lighthouse).
   - `_headers` (CSP and others) and `_redirects`.
9. **Verify and deliver:**
   - Screenshots in both languages at 360/390/414 px and desktop.
   - The README and `docs/decisions.md`.
   - A short list of what changed.

## 7. Risks

| Risk | What I'll do |
|---|---|
| **The build output folder changes** from `dist` to `build/client`. If Cloudflare Pages builds from GitHub, its "build output directory" setting must change, or the deploy breaks. | Tell me how you deploy (GitHub integration, or `wrangler` from your computer). I won't deploy anything without your OK. |
| `BUSINESS_WHATSAPP` is unknown. A made-up number would send buyers' messages to a stranger. | Until you give a number, the WhatsApp buttons show "number not set" in development, and a production build fails, so a wrong site can't go live. |
| The hero needs a living-room visual, and we have no real photo. | A licensed stand-in room photo (self-hosted, credited in the README) with our couch placed in it, labelled «صورة توضيحية للـAR». Replace it with your own photo later. |
| I can't test on a real phone. AR (Scene Viewer / Quick Look) and the Instagram in-app browser only run on devices. | I'll test everything else in a desktop browser with mobile emulation, and give you a 5-minute checklist for your phone. |
| Pre-rendering is new to this project. | It lands first, alone, so the build and Cloudflare are proven before anything else changes. |

## 8. What I need from you

1. **OK on this plan**, or changes.
2. **Your business WhatsApp number** (for reservations). It can come later; the site won't be published without it.
3. **How you deploy to Cloudflare Pages:** GitHub integration or `wrangler`.
4. **The Instagram handle**, if you have one yet. Otherwise I'll leave a placeholder.
5. Whether you still use Bolt.new (for keeping `.bolt/`).

## 9. How it turned out

All nine phases are done, on `redesign-jarrebha`, one or more commits each. Where the work differs
from this plan:

| Plan | Outcome |
|---|---|
| Plant about 15 × 15 × 36 cm, chair about 75 × 77 × 115 cm | The models measure 49 × 51 × 69 cm and 52 × 58 × 100 cm, so the demo offers use those sizes. The build now checks every model against its offer (within 2 cm), instead of a Playwright test. The chair model also faced sideways and was turned to face the viewer. |
| Compress `office_chair.glb` and `plant.glb` | Not done: the compression tool could not be downloaded in this session. The command is in `docs/decisions.md`. Both load only on tap. |
| Old routes 301 to `/ar` | `/product/*` goes to `/ar/search`, `/cart` to `/ar/list`, `/solutions` to `/ar/how-it-works`, `/accounts` to `/ar`. |
| Screenshots at 360/390/414 px and desktop | 390 px and 1280 px, both languages, in `docs/screenshots/`. The end-to-end tests run at 390 px and on desktop. |
| Lighthouse | Not run. axe (WCAG 2.2 AA) runs on every main page in both languages in the end-to-end tests. |
| Hosting | Static pages written as `x.html` so Pages serves them without a trailing-slash redirect; `404.html` replaces the catch-all rewrite. See `docs/decisions.md`. |

Deploys run from your computer with wrangler, so `npm run deploy` now builds into `build/client`
and publishes it, and its live build stops without a WhatsApp number (Cloudflare's own build of
`main` already did).

Still needed from you: the business WhatsApp number and the Instagram handle.
