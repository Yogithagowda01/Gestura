# GESTURA // Smart Gesture-Controlled Virtual Holographic Interface

A browser-based prototype of a futuristic spatial computing workspace controlled in real time using natural hand gestures captured from a standard laptop webcam—no external sensors, VR headsets, voice recognition, or backend AI APIs required.

---

## Key Features

- **Real-Time 21-Landmark Hand Tracking (`@mediapipe/tasks-vision`)**: Runs MediaPipe's `HandLandmarker` locally in the browser via WebAssembly (`public/mediapipe/wasm`) and the bundled `hand_landmarker.task` model (`public/mediapipe/models`), with adaptive smoothing and graceful handling of hand disappearance or camera permission errors.
- **Geometric Gesture Recognition Engine**: Classifies 7 hand gestures from normalized 3D/2D landmark geometry with hysteresis, confidence scoring, debouncing, and cooldowns:
  - **Open Palm**: Opens the main navigation panel (debounced, does not re-trigger while held).
  - **Index Finger Pointing**: Moves the glowing holographic virtual cursor across screen coordinates.
  - **Pinch (Thumb + Index)**: Selects UI controls, scrubs settings sliders, or grabs the 3D scene (with separate start/release thresholds).
  - **Two-Finger Zoom (Index + Middle)**: Continuously zooms the active 3D model based on fingertip distance changes.
  - **Horizontal Swipe**: Cycles through 3D models or browses the targeted navigation, environment, settings, and inspector control group with velocity & cooldown guards.
  - **Hand Rotation**: Rotates the selected 3D model proportionally to palm orientation tilt/roll or pinch-drag motion.
  - **Closed Fist**: Pauses/cancels active manipulation without conflicting with pinch.
- **Interactive 3D Explorer (`Three.js` + `@react-three/fiber` + `@react-three/drei`)**:
  - **Terra Orbital Telemetry**: Procedural Earth globe with atmospheric shell and orbiting satellites.
  - **Hyper-Icosahedron Core**: Subdivided polyhedron with dual counter-rotating gimbal rings.
  - **Crystalline Lattice H2O-X**: 13-atom 3D molecular cluster with covalent bond struts and electron orbitals.
  - **Gestura Mk-IV Reactor**: Mechanical turbine assembly with 12 pitched rotor blades and stator rings.
  - **3 Virtual Environments**: Deep Space, Cyber Grid, and Orbital Lab.
- **Floating Holographic HUD**: Translucent glass panels, live FPS/telemetry System Dashboard (reporting only genuine browser-exposed metrics), Object Library, Calibration & Settings (persisted in `localStorage` without storing video frames), Normal/Debug 21-point skeleton camera preview, Onboarding Quickstart, and **Mouse Fallback Mode**.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend Framework | React 19, TypeScript, Vite |
| 3D Rendering | Three.js, React Three Fiber, Drei |
| Computer Vision | MediaPipe Tasks Vision (`HandLandmarker`), Browser `MediaDevices` API |
| State Management | Zustand (with `localStorage` persistence for settings) |
| Styling & Animation | Tailwind CSS v4, Framer Motion, Custom CSS HUD effects |
| Icons | Lucide React |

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
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Type-check and build for production
npm run build

# 4. Run linter
npm run lint

# 5. Preview production build
npm run preview
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser. Webcam access requires `localhost` or `https://` secure context.

---

## Known Limitations & Future Improvements

- **Lighting & Background Sensitivity**: Standard 2D RGB webcams struggle in very dim lighting or against bright backlighting; use the **Debug Mode** preview and **Recalibrate** option in Settings to tune your workspace.
- **Single-Hand Tracking**: Configured to track one primary hand (`numHands: 1`) for low CPU/GPU overhead on student laptops; future releases can enable two-handed bimanual scaling and dual-object manipulation.
- **Browser Hardware Metrics**: Web browsers intentionally restrict access to real-time CPU load %, RAM consumption, and GPU utilization; the System Dashboard marks unavailable metrics transparently instead of fabricating numbers.
- **Future Enhancements**: External `.glb` asset import, two-hand pinch-to-zoom, and per-user gesture profile presets.
