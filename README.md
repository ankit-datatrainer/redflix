# Redflix

Redflix is a responsive, client-side catalogue of 42 movie and TV trailers. It uses HTML, CSS and JavaScript with Vite. A lazily loaded Three.js scene draws the drifting particles on the home page. Navigation and playback work without WebGL.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local HTTP address printed by Vite. The YouTube player needs an HTTP or HTTPS origin and an internet connection.

## Test and build

```sh
npm test
npm run build
npm run preview
```

The tests check catalogue coverage, media files, title types and search. Preview serves the production build with the same browser security headers as Vercel. To check playback, open a trailer, seek forward, close it, then select it under Continue Watching. Test My List after a reload and switch profiles to check that the lists are independent.

## Vercel

Import the repository from GitHub and select the root directory. Use the Vite preset with `npm run build` and output directory `dist`. No environment variables, backend or API keys are required. Hash routes support bookmarks and refreshes on a static host.

## Features

- Featured titles rotate automatically. Use the carousel controls, arrow keys or a horizontal swipe to change titles. Pause rotation on the hero or change the default in Settings. The carousel respects your device's reduced-motion preference.
- Press `/` to search. Filter by genre or search across titles, release years, languages and formats.
- The plus button adds a title to My List. The check mark removes it.
- Each trailer has a shareable watch page with YouTube's privacy-enhanced player and its playback controls. The Back button returns to the catalogue, and a YouTube link is available if embedding is restricted.
- Two editable local profiles keep separate watchlists and viewing histories in browser storage. Playback resumes after at least four seconds. No account or cross-device sync is involved.
- The bell opens selected trailer recommendations. The catalogue and recommendations are curated locally.

## Media

This frontend plays trailers only. See [catalogue sources](SOURCES.md) for individual YouTube and TMDB links. Video files are streamed by YouTube. Posters, title treatments, and backdrops are local WebP assets. Rights remain with the respective owners. Review artwork permissions before commercial publication.

Title metadata, YouTube IDs and shelf order live in `src/catalog.js`. Each title has a matching file in `public/art` and `public/posters`. Featured titles also use `public/logos` and `public/thumbs`.

Typography uses Inter and Bebas Neue from Fontsource. Icons use Lucide.
