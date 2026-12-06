# Technical decisions

Each entry says what was decided and why, so a later change can weigh the same reasons.

## Rendering and hosting

**Pre-rendered pages, no server.** React Router runs in framework mode with `ssr: false` and a
`prerender` list of every page in both languages. Each offer gets its own HTML with its title, price
and photo in the share preview (WhatsApp and Instagram read these), then hydrates into the full app.
Cloudflare Pages serves it as static files.

**Pages are written as `ar/search.html`, not `ar/search/index.html`.** Pages serves `x.html` at `/x`.
With `x/index.html` it would answer `/x` with a redirect to `/x/`, while the app's links and canonical
URLs have no trailing slash. `scripts/postbuild.ts` moves the files after the build.

**No catch-all rewrite in `_redirects`.** Pages follows `_redirects` rules even when a file matches,
so `/* /index.html 200` would have hidden every pre-rendered page. Instead the SPA shell is copied to
`404.html`: an unknown path gets the app's not-found page with a real 404 status.

**Old demo-store routes get a 301** (`/product/*`, `/cart`, `/solutions`, `/accounts`), so links
already shared still land on a useful page.

**`npm run preview` imitates Pages** (`scripts/serve-pages.ts`): redirects, `_headers`, `x.html`
matching, the nearest `404.html`, and Pages' default revalidation. The end-to-end tests run against
it, so they see the same responses a visitor will.

## Security headers

**No third-party origin anywhere.** Fonts, the 3D viewer and its Draco decoder are served from the
site itself. model-viewer's default decoder URLs (gstatic, jsDelivr) are overridden, so the CSP can
stay at `'self'`.

**`script-src 'unsafe-inline'`.** React Router writes small inline scripts into every pre-rendered
page (route data and the module loader), and they differ per page. Hashes would have to be
regenerated per build and per page; with no user-generated content and no third-party scripts, the
risk is low. Revisit if the site ever renders text from outside sources.

**`'wasm-unsafe-eval'` and `blob:` workers** are for the Draco decoder. **`font-src data:`** is
there because Vite inlines the smallest font subsets into the CSS.

**Caching:** only the fingerprinted files in `/assets/` are cached for a year. Photos, models and the
decoder keep their names when replaced, so they get Pages' default (the browser checks back and gets
a 304 if nothing changed). A week-long cache was tried and dropped: after a model was fixed, the
browser kept showing the old one, in the old size.

## True size in 3D and AR

**The build checks every model's real size.** `src/data/glb-size.ts` reads the size from the `.glb`
itself (the box around all meshes of the scene, following node transforms), and the data test fails
if it differs from the offer's `dimensionsCm` by more than 2 cm. For all three models its numbers
match what model-viewer's own `getDimensions()` reports in the browser.

**Width means side to side as the buyer sees it.** glTF puts a model's front at +Z, so x is width and
z is depth. The office chair model faced +X; it was turned a quarter round (a parent node with a
rotation, the meshes untouched) so its front faces the viewer.

**The demo sizes follow the models.** The demo chair is now 52 × 58 × 100 cm and the plant
49 × 51 × 69 cm, as their models measure. Real offers need the showroom's measured size and a model
that matches it.

**`ar-scale="fixed"`** so the piece can't be pinch-resized in AR.

**Sizes in AR.** AR in the browser (WebXR, Android Chrome) shows the same size labels: opening
AR turns them on, and they appear once the piece is placed. Scene Viewer (other Android browsers)
and Quick Look (iPhone) are the phone's own apps and can't show anything from the page, so the
model's URL carries the sizes as text (`src/features/offers/page/ar-sources.ts`): Scene Viewer's
title, sizes first because it cuts after 60 characters, and a Quick Look banner. Quick Look shows
no banner without a button, so its button holds the price.

**The AR button sits under the 3D view**, not over it, so it never covers the model or the size
labels. While the size labels show, the camera steps back (and `max-camera-orbit` allows it) so all
three labels stay inside the frame, for tall pieces too.

**Not done: compressing the chair and plant models.** They are 1.7 MB and 1.5 MB, against the
sofa's 466 KB. The tool for it (`@gltf-transform/cli`, Draco plus WebP textures) could not be
downloaded in this session. The models load only when a visitor taps "load the 3D model", so nothing
else waits for them. To do it later:

```bash
npx @gltf-transform/cli optimize in.glb out.glb --compress draco --texture-compress webp
```

Then run `npm run build`: the size check confirms the model still matches its offer.

## Interaction

**Sheets and the photo viewer close with the phone's Back button.** Opening one adds a history entry,
and every way of closing goes through `history.back()`, so Back, Escape, the close button, a tap
outside and a swipe down all end in the same state. The phone filter sheet edits a draft and applies
it on close, so its own URL changes never fight the history entry.

**Search lives in the URL**, so a search can be shared, reloaded and reached from the header. The box
keeps its own text while typing and takes the URL's text only when something else changed the URL.

**Reservations end in WhatsApp**, with a code the buyer says at the showroom. There is no backend yet;
`ReservationService` is the seam for one. A build for the live site (Cloudflare's build of `main`, or
`npm run deploy` from a computer) fails without a valid business WhatsApp number, so reservations can
never go to a wrong or empty number.

## Accessibility

**axe (WCAG 2.2 AA) runs on every main page in both languages** as part of the end-to-end tests, with
reduced motion on, so the contrast check sees the final colours rather than the scroll-in fade.

**The logo link is named by its visible text** («جرّبها Jarrebha»), not a hidden "Home" label, so a
voice-control user can say what they see (WCAG 2.5.3).

**The installments table fits a phone** instead of scrolling sideways; long bank names wrap.

## Not checked yet

- **Real phones.** AR (Scene Viewer, Quick Look) and the Instagram in-app browser only run on devices.
  Everything else was tested in Chrome with phone emulation.
- **Lighthouse.** Not run in this session.
- **Material variants** in the 3D viewer: no offer has variant data yet.
