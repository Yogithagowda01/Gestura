# GESTURA — Gesture-Controlled Virtual Interface

GESTURA is a browser-based touchless workspace controlled with hand gestures captured from a standard webcam. It combines real-time hand tracking, interface controls, and interactive 3D objects. Gesture recognition runs locally in the browser; no external sensors, VR headset, voice service, or backend AI API is required.

---

## Key Features

- **Real-Time 21-Landmark Hand Tracking (`@mediapipe/tasks-vision`)**: Runs MediaPipe's `HandLandmarker` locally in the browser via WebAssembly (`public/mediapipe/wasm`) and the bundled `hand_landmarker.task` model (`public/mediapipe/models`), with adaptive smoothing and graceful handling of hand disappearance or camera permission errors.
- **Geometric Gesture Recognition Engine**: Recognizes hand postures and motion from normalized landmark geometry with hysteresis, confidence scoring, debouncing, and cooldowns:
  - **Open Palm**: Opens the main navigation panel (debounced, does not re-trigger while held).
  - **Index Finger Pointing**: Moves the glowing holographic virtual cursor across screen coordinates.
  - **Pinch (Thumb + Index)**: Selects UI controls, scrubs settings sliders, or grabs the 3D scene (with separate start/release thresholds).
  - **Two-Finger Zoom (Index + Middle)**: Continuously zooms the active 3D model based on fingertip distance changes.
  - **Horizontal Swipe**: Cycles through 3D models or browses the targeted navigation, environment, settings, and inspector control group with velocity & cooldown guards.
  - **Hand Rotation**: Rotates the selected 3D model proportionally to palm orientation tilt/roll or pinch-drag motion.
  - **Closed Fist**: Pauses active manipulation.
  - **Thumbs Down**: Cancels or releases the current interaction.
- **Interactive 3D Explorer (`Three.js` + `@react-three/fiber` + `@react-three/drei`)**:
  - **Terra Orbital Telemetry**: Procedural Earth globe with atmospheric shell and orbiting satellites.
  - **Hyper-Icosahedron Core**: Subdivided polyhedron with dual counter-rotating gimbal rings.
  - **Crystalline Lattice H2O-X**: 13-atom 3D molecular cluster with covalent bond struts and electron orbitals.
  - **Gestura Mk-IV Reactor**: Mechanical turbine assembly with 12 pitched rotor blades and stator rings.
  - **3 Virtual Environments**: Deep Space, Cyber Grid, and Orbital Lab.
- **Floating Holographic HUD**: Translucent glass panels, live FPS/telemetry System Dashboard (reporting only genuine browser-exposed metrics), Object Library, Calibration & Settings (persisted in `localStorage` without storing video frames), Normal/Debug 21-point skeleton camera preview, Onboarding Quickstart, and **Mouse Fallback Mode**.

---

## Technology Stack

| Area | Technologies used |
| --- | --- |
| Application | React 19, TypeScript, Vite |
| 3D workspace | Three.js, React Three Fiber, Drei |
| Hand tracking | MediaPipe Tasks Vision (`HandLandmarker`), WebAssembly, browser `MediaDevices` API |
| State and settings | Zustand; settings are persisted in browser `localStorage` |
| Styling and animation | Tailwind CSS v4, custom CSS, Framer Motion |
| Icons | Lucide React |
| Code quality | TypeScript project build/type-check and Oxlint |

---

## Project Structure

```text
src/
├── components/
│   ├── cursor/         # Zero-rerender VirtualCursor reticle
│   ├── holographic/    # HoloPanel container & CameraPreview (Normal / 21-pt Debug)
│   ├── layout/         # TopHudBar & BottomTelemetryBar
│   ├── onboarding/     # WelcomeScreen & OnboardingTutorial
│   └── panels/         # LeftNavPanel, RightInspectorPanel, DashboardPanel, ObjectLibraryPanel, SettingsPanel, GestureGuidePanel
├── hooks/
│   ├── useClockAndFps.ts
│   └── useHandTracking.ts
├── interaction/
│   ├── cursorController.ts
│   ├── gestureActions.ts
│   └── interactionManager.ts
├── services/
│   └── cameraService.ts
├── store/
│   ├── interactionStore.ts
│   └── settingsStore.ts
├── three/
│   ├── effects/        # HoloGrid, ParticleField, SelectionAura
│   ├── models/         # EarthGlobe, GeometricArtifact, MolecularLattice, MechanicalTurbine
│   ├── CameraController.tsx
│   ├── ObjectManager.tsx
│   └── Scene.tsx
├── utils/
│   ├── coordinates.ts
│   └── smoothing.ts
├── vision/
│   ├── gestureRecognizer.ts
│   ├── gestureTypes.ts
│   ├── handTracker.ts
│   └── landmarkUtils.ts
├── App.tsx
└── main.tsx
```

---

## Local Setup & Execution

### Prerequisites
- Node.js 20+ and npm
- A desktop browser with WebGL2 and WebAssembly support (Chrome or Edge recommended)
- A standard laptop webcam (or use **Mouse Fallback Mode** if no webcam is available)

### Commands

```bash
# Install the exact dependency versions from the lockfile
npm ci

# Start the local development server
npm run dev

# Type-check and build for production
npm run build

# Run the linter
npm run lint

# Preview the production build locally
npm run preview
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser. Webcam access requires `localhost` or `https://` secure context.

---

## Deploy to Vercel

The repository includes `vercel.json` with the Vite build and static output settings. To deploy:

1. Import this GitHub repository in the [Vercel dashboard](https://vercel.com/new).
2. Keep the project root set to the repository root. Vercel uses `npm ci`, `npm run build`, and the `dist` output directory.
3. Deploy. Vercel will create preview deployments for branches and a production deployment for the configured production branch.

The app loads the MediaPipe model and WebAssembly runtime from `public/mediapipe`; Vite copies these assets into the production build. Keep these files in the repository when deploying. Webcam access is available only in a secure context, so use the HTTPS Vercel URL and grant camera permission in the browser. The Mouse Fallback mode can be used without a webcam.

Before deploying, you can verify the production build locally:

```bash
npm ci
npm run build
npm run preview
```

---

## Known Limitations & Future Improvements

- **Lighting & Background Sensitivity**: Standard 2D RGB webcams struggle in very dim lighting or against bright backlighting; use the **Debug Mode** preview and **Recalibrate** option in Settings to tune your workspace.
- **Single-Hand Tracking**: Configured to track one primary hand (`numHands: 1`) for low CPU/GPU overhead on student laptops; future releases can enable two-handed bimanual scaling and dual-object manipulation.
- **Browser Hardware Metrics**: Web browsers intentionally restrict access to real-time CPU load %, RAM consumption, and GPU utilization; the System Dashboard marks unavailable metrics transparently instead of fabricating numbers.
- **Future Enhancements**: External `.glb` asset import, two-hand pinch-to-zoom, and per-user gesture profile presets.
