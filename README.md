# OrbPop 3D

**OrbPop 3D** is a mobile-first 3D sorting and matching puzzle game inspired by classic 2020-era ball-sort and bubble-sort games. Players tap sleek 3D glass pods to lift glowing, glossy **3D Jelly Orbs** and sort them by color and geometric icon until each pod holds four matching orbs.

Designed for both kids (ages 5+) and casual adult players, OrbPop 3D focuses on effortless one-tap controls, high-contrast accessibility, calming tactile animations, and zero clutter—no login walls, no ads, and 100% offline playability.

---

## Key Features Implemented

- **Procedural Infinite Level Engine (`src/engine/levelGenerator.ts`)**
  - Deterministically generates levels from **Level 1 through 1,000, 2,000, and infinitely upward** using a seeded PRNG (`src/engine/prng.ts`).
  - Verifies every generated board with a canonical DFS solver (`solveBoard`) and reverse-shuffle fallback so levels are always solvable and never start pre-solved.
  - Gentle difficulty curve:
    - **Levels 1–5:** 3 colors + 2 empty pods (with a visual hand-tap guide on Level 1).
    - **Levels 6–20:** 4 colors + 2 empty pods.
    - **Levels 21–60:** 5–6 colors + 2 empty pods.
    - **Levels 61–200:** 6–7 colors + 2 empty pods, plus **Mystery Orb** levels every 10th level (from Level 70+) where lower orbs reveal once the orb above moves.
    - **Levels 201–2,000+:** Smoothly cycles 6–8 colors for snappy 1–3 minute puzzles.
  - Includes a **Level Jump** modal (`src/components/Modals.tsx`) to test or replay any level (e.g., 1, 50, 500, 1000, 2000).

- **Kid-Friendly Controls & Helpers (`src/App.tsx`, `src/engine/gameLogic.ts`)**
  - One-tap lift, smooth parabolic arc flight, tap same pod or empty space to deselect.
  - **Unlimited Undo**, **Restart Level**, and a **+1 Pod** helper button so players never get permanently stuck.
  - Earned **Stars** unlock four procedural 3D orb themes (**Classic Gloss**, **Candy Gems**, **Planet Orbs**, and **Cute Critter Faces**), saved automatically in `localStorage` (`src/engine/storage.ts`).

- **Responsive 3D Scene, Audio & Haptics**
  - **Three.js 3D Stage (`src/components/GameScene.tsx`):** Auto-fitting portrait camera that centers pods inside the safe middle viewport zone across tall mobile screens (`9:19.5` / `9:20`) and desktop `9:16` frames, with squash-and-stretch landings, golden pod seal caps, and 3D confetti bursts.
  - **Procedural Textures (`src/engine/orbTextures.ts`):** Colorblind-friendly inner geometric icons (`heart`, `star`, `triangle`, `square`, `diamond`, `hexagon`, `crescent`, `flower`) and themed orb textures generated via HTML5 Canvas.
  - **Zero-Asset Web Audio (`src/engine/audio.ts`):** Synthesized marimba clicks, rising bubble pops, completion chimes, and victory chords with a mute toggle—no external `.mp3` files required.
  - **Haptic Feedback (`src/engine/haptics.ts`):** Native vibration via `@capacitor/haptics` with browser fallback.
  - **Clean HUD (`src/components/HUD.tsx`):** Minimalist top and bottom bars showing only Level, Stars, Theme switcher, Sound toggle, Undo, Restart, and `+1 Pod`.

- **Android Packaging Ready (`capacitor.config.ts`)**
  - Configured with relative Vite base paths (`./`), mobile viewport protections, and Capacitor Android project files (`android/`) ready to build an installable APK or Google Play Store AAB.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons
- **3D & Audio:** Three.js (WebGL), Web Audio API, HTML5 Canvas procedural textures
- **Mobile Packaging:** Capacitor 7 (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/haptics`), Android Gradle

---

## Folder Structure

```text
3D_game/
├── src/
│   ├── components/
│   │   ├── GameScene.tsx      # Three.js 3D pods, orbs, animations, confetti & tutorial hand
│   │   ├── HUD.tsx            # Minimalist top status bar & bottom action buttons
│   │   └── Modals.tsx         # Level Win, Level Jump, and Orb Theme Shop modals
│   ├── engine/
│   │   ├── audio.ts           # Web Audio API procedural sound synthesizer
│   │   ├── constants.ts       # Pod capacity, accessible color palette & theme definitions
│   │   ├── gameLogic.ts       # Move validation, Mystery Orb reveal & win detection
│   │   ├── haptics.ts         # Capacitor native haptics & web vibration wrapper
│   │   ├── levelGenerator.ts  # Seeded infinite level generator & DFS solvability checker
│   │   ├── orbTextures.ts     # Procedural CanvasTexture generator for all 4 orb themes
│   │   ├── prng.ts            # Deterministic SplitMix32 / Mulberry32 seeded PRNG
│   │   └── storage.ts         # localStorage persistence for progress & preferences
│   ├── types/
│   │   └── game.ts            # TypeScript interfaces and types
│   ├── App.tsx                # Main game state and UI orchestration
│   ├── index.css              # Tailwind CSS entry & mobile touch/safe-area utilities
│   └── main.tsx               # React root mount
├── android/                   # Native Capacitor Android project (Gradle & Java wrapper)
│   └── app/src/main/assets/public/  # Synced production web bundle (generated by cap sync)
├── capacitor.config.ts        # Capacitor app ID, name, and webDir configuration
├── vite.config.ts             # Vite config with relative './' base for mobile WebView
├── index.html                 # Mobile viewport meta tags & app entry
└── package.json               # Scripts and dependencies
```

*(Note: OrbPop 3D uses zero external image or audio files—all textures and sound effects are generated procedurally in code, so no `public/` asset directory is needed in `src/`.)*

---

## How to Run & Build Android APK

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Locally (Development Server)
```bash
npm run dev
```

### 3. Typecheck & Build Production Bundle
```bash
npm run typecheck
npm run build
```

### 4. Sync with Capacitor Android
```bash
npx cap sync android
```

### 5. Build a Debug APK (Installable on Any Android Phone)
Make sure Android SDK and JDK are installed, then run:
```bash
cd android
./gradlew assembleDebug
```
*(On Windows PowerShell, use `.\gradlew.bat assembleDebug --no-daemon`.)*

The generated APK will be located at:
```text
android/app/build/outputs/apk/debug/app-debug.apk
```

To open the project in Android Studio for building a signed release `.aab` for Google Play Store:
```bash
npx cap open android
```
