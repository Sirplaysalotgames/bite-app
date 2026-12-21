# Bite — Google Play & Apple App Store Release Guide

This standalone export (`bite-app/`) is cleaned, configured, and ready for cloud deployment and store submission via **Expo Application Services (EAS)**.

## What Was Already Prepared
- **App Icons & Splash Screen** generated from the official white `bite` logo:
  - `mobile/assets/icon.png` (`1024×1024`, RGB 24-bit, **no alpha channel** for App Store compliance)
  - `mobile/assets/adaptive-icon.png` (`1024×1024` RGBA foreground inside Android safe zone)
  - `mobile/assets/splash-icon.png` (`1024×1024` RGBA splash logo on `#0D060A`)
  - `mobile/assets/favicon.png` (`48×48`)
- **Minimal Permissions:** `expo-audio` is configured with `microphonePermission: false`, `recordAudioAndroid: false`, `enableBackgroundRecording: false`, and `enableBackgroundPlayback: false` so neither store prompts for microphone or foreground media-playback reviews.
- **Apple Export Compliance:** `ITSAppUsesNonExemptEncryption: false` is pre-set in `mobile/app.json`.
- **Bundle IDs:** `com.evanward.bite` on both iOS and Android (change in `mobile/app.json` before your first store build if you own a different reverse-domain).
- **Removed unused legacy images** (`gothic_rose.jpg`, `scarlet_vial.jpg`, `velvet_cloak.jpg`, `vintage_blood.jpg`) to keep the app bundle lean.
- **Production Backend Ready:** `server/Dockerfile`, `render.yaml`, `healthCheckPath: /health`, and graceful `SIGTERM`/`SIGINT` shutdown.
- **Privacy Policy template:** `PRIVACY_POLICY.md` (host this on GitHub Pages, Notion, or your website and paste the URL into both stores).

---

## Step 1 — Deploy the Multiplayer Server over `wss://` (Required!)
iOS App Transport Security and Android release builds **block unencrypted `ws://`** connections to the internet. Deploy `server/` behind HTTPS/WSS:

### Option A: Render (one-click via `render.yaml`)
1. Push `bite-app/` to a GitHub repo.
2. In [Render](https://render.com), click **New → Blueprint**, select your repo, and deploy.
3. Copy your public URL (e.g. `https://bite-server.onrender.com`). Your WebSocket URL is:
   ```
   wss://bite-server.onrender.com
   ```

### Option B: Docker / Railway / Fly.io
Build and run `server/Dockerfile` (exposes port `3001`, health check at `/health`).

> Note: Once deployed, set `EXPO_PUBLIC_SERVER_URL=wss://your-domain.com` in `mobile/.env` (or as an EAS Environment Secret) so players connect automatically without typing an IP address!

---

## Step 2 — Install Dependencies & Link EAS
```powershell
cd C:\Users\evwar\.gemini\antigravity\scratch\bite-app\mobile
npm install --legacy-peer-deps
npm install -g eas-cli
eas login
eas init
```
`eas init` will automatically replace `REPLACE_WITH_EAS_PROJECT_ID` in `mobile/app.json`.

Verify TypeScript & server tests before building:
```powershell
npm run typecheck
cd ..\server
npm install
npm test
```

---

## Step 3 — Build Production Store Binaries (`.aab` & `.ipa`)
Run from `bite-app/mobile/`:
```powershell
# Android (Google Play App Bundle .aab)
eas build --platform android --profile production

# iOS (App Store .ipa)
eas build --platform ios --profile production

# Or both at once:
eas build --platform all --profile production
```
When asked to set the production server URL, configure `EXPO_PUBLIC_SERVER_URL` in EAS (`eas secret:create` / Expo dashboard Environment Variables) pointing to your `wss://` server.

---

## Step 4 — Submit to Both Stores
```powershell
# Google Play Console (Internal Testing / Production track)
eas submit --platform android --profile production

# Apple App Store Connect (TestFlight / App Store review)
eas submit --platform ios --profile production
```

### Accounts Required
- **Google Play Console:** $25 one-time developer registration.
- **Apple Developer Program:** $99/year.

---

## Step 5 — Store Listing Checklist
- **Title:** `Bite`
- **Subtitle / Short Description:** `Victorian vampire secret-role card drafting for 3–10 players`
- **Credits:** A game by Evan Ward • Artwork by Daniel Humble
- **Privacy Policy URL:** Built directly into the Render server at `https://<your-render-url>/privacy` (set `SUPPORT_EMAIL` in Render env vars). A markdown copy is also in `PRIVACY_POLICY.md`.
- **Content Rating Questionnaire:**
  - Fantasy/mild cartoon violence & gothic horror themes (vampires, stakes, revolver, blood splatter tokens) — typically **Teen / 12+** (ESRB/App Store) or **PEGI 12**.
  - Multiplayer interaction with user-entered display names (no chat, no user-generated images).
- **Data Safety / App Privacy:**
  - No tracking, no ads, no third-party analytics, no account creation.
  - Display name & transient game session data processed ephemerally for multiplayer gameplay.
- **Screenshots:** Capture from a phone or simulator:
  - Home screen (logo + join/host)
  - Secret role peek
  - Selection Phase (hand of official cards)
  - Play Phase (targeting players + table inspector)
  - Round summary / Vampire Check
  - (App Store requires 6.7" or 6.9" iPhone screenshots; Google Play requires at least 2 phone screenshots + a `1024×500` feature graphic.)
