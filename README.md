# Lagos Run

A fast-paced 3D endless runner built with Three.js, React, TypeScript, and Vite, set across 14 iconic Lagos districts from Ikeja & Allen Avenue through Third Mainland Bridge, Balogun Market, Marina Waterfront, Victoria Island, Lekki Link Bridge, and Eko Atlantic.

## Features

- **Fast-Paced 3-Lane Runner**: Snappy lane switching, responsive jump/slide arcs, progressive speed scaling with milestone surges, dynamic camera FOV, and near-miss rewards.
- **14 Connected Lagos Districts**: Seamless streaming road, atmosphere, and district architecture across Ikeja & Allen Avenue, Computer Village, Oshodi, Ikorodu Road, Yaba, Surulere, Agege, Third Mainland Bridge, Balogun Market, Lagos Island, Marina Waterfront, Victoria Island, Lekki Link Bridge, and Eko Atlantic.
- **Authentic Lagos Traffic & Scenery**: Commercial yellow Danfo and Korope buses with twin black stripes, LASTMA traffic patrol vans with flashing beacons, Okada motorcycles, Keke Napeps, Nigerian Green-White-Green flags, animated pedestrians, roadside vegetation, and market stalls.
- **Offline-Ready PWA**: Installable standalone experience with `manifest.webmanifest`, `service-worker.js`, full asset caching, and an in-app update prompt when new builds deploy.
- **Android Ready**: Configurable graphics presets (`Low`, `Medium`, `High`), adaptive DPR scaling, instanced geometry, object pooling, and Capacitor packaging support.

## Development

```bash
npm install
npm run dev
```

## Production Build & Static PWA Hosting (GitHub Pages / Vercel)

```bash
npm run lint
npm run build
```

Deploy the generated `dist/` folder directly to Vercel, Netlify, or GitHub Pages. Relative `./` asset paths are enabled so both root domains and repository subpaths resolve cleanly.

## Packaging for Android APK via Capacitor

1. Build the production web bundle:
   ```bash
   npm run build
   ```
2. Install Capacitor dependencies and initialize Android (first time only):
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   ```
3. Sync the built `dist/` bundle into the Android project:
   ```bash
   npx cap sync android
   ```
4. Open Android Studio to build a debug or signed release `.apk` / `.aab`:
   ```bash
   npx cap open android
   ```

When running inside Capacitor's native Android WebView, browser Service Worker registration is automatically skipped and cleared so APK updates load bundled assets directly.
