# Lagos Run

A fast-paced 3D endless runner built with Three.js, React, TypeScript, and Vite, set across 14 iconic Lagos districts from Ikeja & Allen Avenue through Third Mainland Bridge, Balogun Market, Marina Waterfront, Victoria Island, Lekki Link Bridge, and Eko Atlantic.

## Features

- **Fast-Paced 3-Lane Runner**: Snappy touch swipe controls, responsive jump/slide arcs, progressive speed scaling with milestone surges, dynamic camera FOV, and near-miss rewards.
- **14 Connected Lagos Districts**: Seamless streaming road, atmosphere, and district architecture across Ikeja & Allen Avenue, Computer Village, Oshodi, Ikorodu Road, Yaba, Surulere, Agege, Third Mainland Bridge, Balogun Market, Lagos Island, Marina Waterfront, Victoria Island, Lekki Link Bridge, and Eko Atlantic.
- **Authentic Lagos Traffic & Scenery**: Commercial yellow Danfo and Korope buses with twin black stripes, LASTMA traffic patrol vans with flashing beacons, Okada motorcycles, Keke Napeps, Nigerian Green-White-Green flags, animated pedestrians, roadside vegetation, and market stalls.
- **100% Offline PWA & Native WebView Ready**: Installable standalone portrait experience with `manifest.webmanifest`, `service-worker.js`, zero external CDN font/asset requests, and automatic Capacitor native detection.
- **Android Optimization**: Configurable graphics presets (`Low`, `Medium`, `High`), adaptive DPR scaling, early frustum clipping on low-end GPUs, background pause/audio suspension, instanced geometry, and object pooling.

## Development

```bash
npm install
npm run dev
```

## Production Web & PWA Build

```bash
npm run lint
npm run build
```

Deploy the generated `dist/` folder directly to Vercel, Netlify, or GitHub Pages. Relative `./` asset paths are enabled so both root domains and repository subpaths resolve cleanly.

## Converting to an Android APK (Capacitor & SwapLab)

The repository is pre-configured with `capacitor.config.json` (`appId: "com.lagosrun.game"`, `appName: "Lagos Run"`, `webDir: "dist"`), `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, and a synced `package-lock.json`.

### Automated / SwapLab Workflow

1. Install dependencies from the lockfile:
   ```bash
   npm install
   ```
2. Build the offline production bundle into `dist/`:
   ```bash
   npm run build
   ```
3. Initialize Android once (if an `android/` folder does not exist yet) and sync web assets:
   ```bash
   npx cap add android
   npx cap sync android
   ```
4. Build the APK in Android Studio or via Gradle:
   ```bash
   npx cap open android
   ```
   Or from the `android/` directory without opening the IDE:
   ```bash
   ./gradlew assembleDebug
   ```

### Android Notes

- **Zero Extra Permissions**: No camera, microphone, location, or contacts permissions are required — gameplay, audio synthesis (Web Audio API), and save progression (`localStorage`) run completely offline inside Android WebView.
- **Lifecycle & Hardware Back**: Switching apps or turning off the screen automatically pauses an active run and suspends audio/rendering. The Android back gesture/button pauses during gameplay or closes open menu panels.
- **Service Worker Handling**: Inside Capacitor's native Android WebView, browser Service Worker registration is automatically skipped so APK updates always load bundled local assets directly.
