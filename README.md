# Reelix — short-form media storefront

React (ES6) + Vite + Firebase Auth, backed by the free IMDb API
(`api.imdbapi.dev`). Offline-first via a Service Worker.

## Run

```bash
npm install
cp .env.example .env      # fill in your Firebase web config
npm run dev
```

The Service Worker (real offline) only runs on a build:

```bash
npm run build && npm run preview
```

## Firebase setup (5 min)

1. console.firebase.google.com -> **Add project**.
2. **Build -> Authentication -> Get started -> Email/Password -> Enable**.
3. **Project settings -> Your apps -> Web (</>)**, register, copy the config.
4. Paste the values into `.env` (the `VITE_FB_*` keys).

## Wire real auth into the app (one change)

`src/App.jsx` ships with a Firebase-*shaped* mock so it runs with zero setup.
To go live, delete the `const auth = (() => { ... })();` block near the top of
`App.jsx` and add this import instead:

```js
import { auth } from "./firebase";
```

Nothing else changes — `firebase.js` exposes the identical method names.

## Images / CORS — read this

Posters come back as `m.media-amazon.com/...jpg` URLs. `<img>` tags load those
directly (no CORS needed). The only thing that can need CORS is the JSON
`fetch` to `api.imdbapi.dev`. Two ways it's handled:

- **Recommended (dev):** the Vite proxy in `vite.config.js`. Set
  `const API = "/imdb";` at the top of `App.jsx`; the browser then calls the
  same origin and Vite forwards to the API. No CORS, no third-party proxy.
- **Zero-config fallback (already in App.jsx):** if a direct call is blocked,
  the app retries through public CORS proxies, and a failed poster retries once
  through an image proxy before showing the gradient placeholder. Fine for a
  demo; prefer the Vite proxy for anything you submit or deploy.

> The gradient placeholder posters are the deliberate offline/blocked state.
> With the proxy (or in any normal browser where the API allows CORS) real
> posters load.

## How each requirement is met

- **10,000 titles + images** — `/titles?sortBy=SORT_BY_POPULARITY` paged via
  `pageToken`; posters lazy-load (`loading="lazy"` + `content-visibility:auto`).
- **Infinite / lazy loading** — an `IntersectionObserver` sentinel fetches the
  next page only as you approach it.
- **Avoiding leaks & re-renders** — every effect returns a cleanup
  (observers `.disconnect()`, listeners removed, timers cleared, fetches
  `AbortController`-cancelled); cards are `React.memo`; index/lists are
  `useMemo`; handlers are `useCallback`. Grep `// [PERF]`.
- **Search (hash-map + autocomplete)** — `Map` indexes: `byId` (O(1) id),
  `byYear` (O(1) year), and a prefix `Map<prefix, Set<id>>` for autocomplete;
  server `/search/titles` results merged when online.
- **Profile** — watchlist + watch history persisted per-uid; sign out.
- **Offline + status UI + resync** — Service Worker caches shell, API
  (stale-while-revalidate) and images; an Online/Offline pill reflects
  `navigator.onLine`; reconnect re-fetches the catalog and shows a banner.
  (Click the pill to simulate the network dropping.)

## Files

- `src/App.jsx` — the whole UI + logic (single file, swap-in ready)
- `src/firebase.js` — real Firebase Auth shim (drop-in for the mock)
- `public/sw.js` — offline cache strategies
- `vite.config.js` — dev server + `/imdb` CORS proxy

## Troubleshooting

### Fonts fail with `Access-Control-Allow-Origin: http://localhost:8080`

That header does not come from this app or from Google. A **header-rewriting
browser extension** (ModHeader, Requestly, a "CORS Unblock" extension, etc.),
configured for some other project on port 8080, is overwriting the
`Access-Control-Allow-Origin` header on every response. It breaks fonts and any
cross-origin API call.

Fix: disable that extension, or run the app in an **Incognito window with
extensions turned off** (or a clean browser profile). Fonts are now self-hosted
(`@fontsource`, bundled by Vite) so they load same-origin and can't be blocked —
but the extension will still poison any other cross-origin request until it's off.

### `/imdb/titles` returns 500

The dev proxy now returns the real upstream error as JSON (`proxy_upstream …`)
instead of a bare 500, so check the response body. If the app can't reach the
API through the proxy, it automatically retries the direct API host, which works
in any browser where the extension above isn't interfering.

### A stale service worker keeps serving old responses

`index.html` auto-unregisters service workers and clears caches on `localhost:5173`.
If something is still stuck, open DevTools -> Application -> Service workers ->
Unregister, then Application -> Storage -> Clear site data, and hard-reload.
