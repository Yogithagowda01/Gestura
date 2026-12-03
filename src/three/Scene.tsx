import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useInteractionStore } from '../store/interactionStore'
import { CameraController } from './CameraController'
import { ObjectManager } from './ObjectManager'
import { HoloGrid } from './effects/HoloGrid'
import { ParticleField } from './effects/ParticleField'

export function Scene() {
  const preset = useInteractionStore((s) => s.environmentPreset)

  const bgColor =
    preset === 'orbital-lab'
      ? '#06091b'
      : preset === 'cyber-grid'
        ? '#030b16'
        : '#020612'

  const fogColor = bgColor

  return (
    <div className="absolute inset-0 z-0">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.85, 5.4], fov: 44, near: 0.1, far: 80 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[fogColor, 9, 26]} />

        {/* Balanced studio + holographic rim lighting */}
        <ambientLight intensity={0.45} color="#bae6fd" />
        <directionalLight
          position={[5, 7, 5]}
          intensity={1.65}
          color="#e0f2fe"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-4.5, 2.5, -3]} intensity={1.1} color="#06b6d4" />
        <pointLight position={[3.5, -2.5, 3]} intensity={0.8} color="#818cf8" />

        <Suspense fallback={null}>
          <Environment resolution={256}>
            <Lightformer
              form="ring"
              intensity={1.6}
              color="#38bdf8"
              position={[0, 5, -2]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={6}
            />
            <Lightformer
              form="rect"
              intensity={1.2}
              color="#e0f2fe"
              position={[-5, 2, 2]}
              rotation={[0, Math.PI / 3, 0]}
              scale={[4, 4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.9}
              color="#818cf8"
              position={[5, -1, 2]}
              rotation={[0, -Math.PI / 3, 0]}
              scale={[4, 3, 1]}
            />
          </Environment>
          <ObjectManager />
          <HoloGrid preset={preset} />
          <ParticleField preset={preset} />
          <CameraController />
        </Suspense>
      </Canvas>
    </div>
  )
}
