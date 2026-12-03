import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function GeometricArtifact() {
  const outerGimbalRef = useRef<THREE.Mesh>(null)
  const innerGimbalRef = useRef<THREE.Mesh>(null)
  const coreRef = useRef<THREE.Mesh>(null)

  useFrame((_, delta) => {
    if (outerGimbalRef.current) {
      outerGimbalRef.current.rotation.x += delta * 0.35
      outerGimbalRef.current.rotation.y += delta * 0.2
    }
    if (innerGimbalRef.current) {
      innerGimbalRef.current.rotation.y -= delta * 0.48
      innerGimbalRef.current.rotation.z += delta * 0.25
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.55
    }
  })

  return (
    <group>
      {/* Inner luminous crystal core */}
      <mesh ref={coreRef} castShadow>
        <octahedronGeometry args={[0.56, 0]} />
        <meshStandardMaterial
          color="#67e8f9"
          emissive="#06b6d4"
          emissiveIntensity={1.1}
          metalness={0.65}
          roughness={0.18}
        />
      </mesh>

      {/* Faceted icosahedron holographic shell */}
      <mesh castShadow>
        <icosahedronGeometry args={[1.05, 1]} />
        <meshPhysicalMaterial
          color="#0ea5e9"
          transparent
          opacity={0.28}
          roughness={0.12}
          metalness={0.25}
          transmission={0.35}
          ior={1.4}
        />
      </mesh>

      {/* Outer crisp wireframe cage */}
      <mesh>
        <icosahedronGeometry args={[1.08, 1]} />
        <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.65} />
      </mesh>

      {/* Dual rotating gimbal rings */}
      <mesh ref={outerGimbalRef}>
        <torusGeometry args={[1.55, 0.022, 16, 96]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={0.8}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>

      <mesh ref={innerGimbalRef}>
        <torusGeometry args={[1.34, 0.016, 16, 84]} />
        <meshStandardMaterial
          color="#a5f3fc"
          emissive="#22d3ee"
          emissiveIntensity={0.95}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
    </group>
  )
}
