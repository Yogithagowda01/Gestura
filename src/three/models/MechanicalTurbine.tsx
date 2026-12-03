import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function MechanicalTurbine() {
  const rotorRef = useRef<THREE.Group>(null)
  const outerGearRef = useRef<THREE.Group>(null)

  const blades = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const angle = (i / 12) * Math.PI * 2
      return {
        angle,
        x: Math.cos(angle) * 0.68,
        y: Math.sin(angle) * 0.68,
      }
    })
  }, [])

  const studs = useMemo(() => {
    return Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2
      return {
        x: Math.cos(angle) * 1.24,
        y: Math.sin(angle) * 1.24,
      }
    })
  }, [])

  useFrame((_, delta) => {
    if (rotorRef.current) {
      rotorRef.current.rotation.z += delta * 0.85
    }
    if (outerGearRef.current) {
      outerGearRef.current.rotation.z -= delta * 0.25
    }
  })

  return (
    <group>
      {/* Central drive spindle */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 1.05, 24]} />
        <meshStandardMaterial
          color="#94a3b8"
          metalness={0.85}
          roughness={0.22}
        />
      </mesh>

      {/* Glowing plasma core ring */}
      <mesh>
        <torusGeometry args={[0.38, 0.045, 16, 48]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#06b6d4"
          emissiveIntensity={1.6}
        />
      </mesh>

      {/* Inner rotating turbine rotor + 12 pitched blades */}
      <group ref={rotorRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.24, 24]} />
          <meshStandardMaterial
            color="#334155"
            metalness={0.82}
            roughness={0.25}
          />
        </mesh>

        {blades.map((b, idx) => (
          <group
            key={idx}
            position={[b.x, b.y, 0]}
            rotation={[0.42, 0, b.angle]}
          >
            <mesh castShadow>
              <boxGeometry args={[0.58, 0.14, 0.035]} />
              <meshStandardMaterial
                color="#cbd5e1"
                metalness={0.88}
                roughness={0.18}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Outer stator housing & containment ring */}
      <group ref={outerGearRef}>
        <mesh>
          <torusGeometry args={[1.15, 0.09, 16, 64]} />
          <meshStandardMaterial
            color="#1e293b"
            metalness={0.78}
            roughness={0.32}
          />
        </mesh>

        <mesh>
          <torusGeometry args={[1.38, 0.035, 12, 64]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.8}
            metalness={0.7}
            roughness={0.2}
          />
        </mesh>

        {studs.map((s, idx) => (
          <mesh key={idx} position={[s.x, s.y, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.22, 12]} />
            <meshStandardMaterial
              color="#67e8f9"
              emissive="#0891b2"
              emissiveIntensity={0.7}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      {/* Fore/Aft structural rings */}
      <mesh position={[0, 0, 0.36]}>
        <torusGeometry args={[0.92, 0.018, 12, 64]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.65} />
      </mesh>
      <mesh position={[0, 0, -0.36]}>
        <torusGeometry args={[0.92, 0.018, 12, 64]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.65} />
      </mesh>
    </group>
  )
}
