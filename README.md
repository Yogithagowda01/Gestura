# GESTURA

GESTURA is a browser app that lets you control a 3D workspace with hand gestures and a webcam.

It shows 3D objects, a virtual cursor, and easy-to-use control panels. It does not need a VR headset or any special hand-tracking device. The hand tracking runs in the browser.

## What You Can Do

- Move the cursor with your index finger
- Select items with a pinch gesture
- Open and use the navigation panel
- Zoom and rotate 3D objects
- Change objects, settings, and 3D environments
- Pause hand control with a closed fist
- Use mouse controls when a webcam is not available

GESTURA also includes several 3D objects:

- Earth globe
- Geometric icosahedron
- Molecular lattice
- Mechanical turbine

## Technologies Used

| Part | Technology |
| --- | --- |
| Website interface | React 19 |
| Programming language | TypeScript |
| Build tool | Vite |
| 3D graphics | Three.js |
| React 3D components | React Three Fiber |
| Hand tracking | MediaPipe Tasks Vision |
| Computer vision model | MediaPipe Hand Landmarker |
| Webcam access | Browser MediaDevices API |
| Styling | CSS and Tailwind CSS |

GESTURA uses MediaPipe to find 21 points on the hand. 

## How It Works

1. The browser asks for webcam permission.
2. GESTURA receives live video from the webcam.
3. MediaPipe finds hand landmarks in the video.
4. GESTURA recognizes gestures from the hand positions.
5. The app moves the cursor or changes the 3D workspace.

Video is processed locally in the browser. GESTURA does not upload webcam recordings or use a backend AI API.

## Project Structure

```text
src/
├── components/      # User interface panels and screens
├── hooks/           # Camera and hand-tracking hooks
├── interaction/     # Gesture actions and cursor control
├── services/        # Webcam connection
├── store/           # App settings and state
├── three/           # 3D scene and 3D objects
├── utils/           # Coordinate and smoothing helpers
└── vision/          # Hand tracking and gesture recognition
```

## Requirements

- Node.js 20 or newer
- npm
- A modern browser
- A webcam

Chrome or Edge is recommended.

## Run the Project

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser. Webcam access requires `localhost` or `https://` secure context.

Build the project:

```bash
npm run build
```

Run the linter:

```bash
npm run lint
```

## Webcam Permission

Allow webcam access when the browser asks.

The webcam feature works on `localhost` or a secure HTTPS website. A normal HTTP website outside `localhost` may not allow camera access.
