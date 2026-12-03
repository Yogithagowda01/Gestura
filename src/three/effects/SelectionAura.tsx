import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface SelectionAuraProps {
  active: boolean
  isGrabbing: boolean
}

export function SelectionAura({ active, isGrabbing }: SelectionAuraProps) {
  const ringRef = useRef<THREE.Mesh>(null)
  const bracketGroupRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (ringRef.current) {
      const pulse = active ? 1 + Math.sin(t * 4) * 0.035 : 1 + Math.sin(t * 1.8) * 0.015
      ringRef.current.scale.setScalar(pulse)
    }
    if (bracketGroupRef.current) {
      bracketGroupRef.current.rotation.z = t * (isGrabbing ? 0.5 : 0.14)
    }
  })

  const color = isGrabbing ? '#38ef7d' : active ? '#38bdf8' : '#22d3ee'
  const opacity = isGrabbing ? 0.72 : active ? 0.55 : 0.25

  return (
    <group>
      {/* Vertical holographic selection reticle below the object */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.98, 0]}>
        <ringGeometry args={[1.45, 1.53, 48]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} />
      </mesh>

      {/* Subtle equatorial target frame */}
      <group ref={bracketGroupRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.96, 0]}>
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, i) => (
          <mesh
            key={i}
            position={[Math.cos(angle) * 1.66, Math.sin(angle) * 1.66, 0]}
            rotation={[0, 0, angle]}
          >
            <boxGeometry args={[0.18, 0.04, 0.02]} />
            <meshBasicMaterial color={color} transparent opacity={opacity} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
