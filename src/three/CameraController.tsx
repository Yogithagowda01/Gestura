import { OrbitControls } from '@react-three/drei'
import { useInteractionStore } from '../store/interactionStore'
import { useSettingsStore } from '../store/settingsStore'

export function CameraController() {
  const mouseFallbackMode = useSettingsStore((s) => s.mouseFallbackMode)
  const isGrabbing3D = useInteractionStore((s) => s.isGrabbing3D)
  const handDetected = useInteractionStore((s) => s.handDetected)

  // Always allow mouse OrbitControls fallback when in mouse mode or when user isn't actively grabbing with hand
  const orbitEnabled = mouseFallbackMode || (!isGrabbing3D && !handDetected)

  return (
    <OrbitControls
      makeDefault
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={3.2}
      maxDistance={9.5}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI * 0.62}
    />
  )
}
