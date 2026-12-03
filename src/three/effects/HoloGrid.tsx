import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { EnvironmentPreset } from '../../store/interactionStore'
import * as THREE from 'three'

interface HoloGridProps {
  preset: EnvironmentPreset
}

export function HoloGrid({ preset }: HoloGridProps) {
  const outerRingRef = useRef<THREE.Mesh>(null)

  const color =
    preset === 'cyber-grid'
      ? '#38bdf8'
      : preset === 'orbital-lab'
        ? '#818cf8'
        : '#22d3ee'

  useFrame((_, delta) => {
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.08
    }
  })

  return (
    <group position={[0, -2.05, 0]}>
      <gridHelper args={[24, 36, color, '#0c243c']} />

      {/* Concentric holographic projector rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[1.85, 1.9, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.42} side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={outerRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[2.55, 2.6, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.28} side={THREE.DoubleSide} />
      </mesh>

      {/* Subtle shadow-receiving projector pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <circleGeometry args={[3.2, 48]} />
        <meshStandardMaterial
          color="#020817"
          transparent
          opacity={0.75}
          roughness={0.85}
          metalness={0.2}
        />
      </mesh>
    </group>
  )
}
