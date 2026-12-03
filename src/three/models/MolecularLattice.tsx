import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface AtomSpec {
  pos: [number, number, number]
  radius: number
  color: string
  emissive: string
}

const ATOMS: AtomSpec[] = [
  { pos: [0, 0, 0], radius: 0.28, color: '#38bdf8', emissive: '#0284c7' },
  { pos: [0.95, 0, 0], radius: 0.17, color: '#67e8f9', emissive: '#0891b2' },
  { pos: [-0.95, 0, 0], radius: 0.17, color: '#67e8f9', emissive: '#0891b2' },
  { pos: [0, 0.95, 0], radius: 0.17, color: '#a5b4fc', emissive: '#4f46e5' },
  { pos: [0, -0.95, 0], radius: 0.17, color: '#a5b4fc', emissive: '#4f46e5' },
  { pos: [0, 0, 0.95], radius: 0.17, color: '#5eead4', emissive: '#0d9488' },
  { pos: [0, 0, -0.95], radius: 0.17, color: '#5eead4', emissive: '#0d9488' },
  { pos: [0.72, 0.72, 0.72], radius: 0.12, color: '#e0f2fe', emissive: '#38bdf8' },
  { pos: [-0.72, 0.72, 0.72], radius: 0.12, color: '#e0f2fe', emissive: '#38bdf8' },
  { pos: [0.72, -0.72, 0.72], radius: 0.12, color: '#e0f2fe', emissive: '#38bdf8' },
  { pos: [-0.72, -0.72, 0.72], radius: 0.12, color: '#e0f2fe', emissive: '#38bdf8' },
  { pos: [0.72, 0.72, -0.72], radius: 0.12, color: '#e0f2fe', emissive: '#38bdf8' },
  { pos: [-0.72, -0.72, -0.72], radius: 0.12, color: '#e0f2fe', emissive: '#38bdf8' },
]

const BOND_PAIRS: Array<[number, number]> = [
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
  [1, 7], [3, 7], [5, 7],
  [2, 8], [3, 8], [5, 8],
  [1, 9], [4, 9], [5, 9],
  [2, 10], [4, 10], [5, 10],
  [1, 11], [3, 11], [6, 11],
  [2, 12], [4, 12], [6, 12],
]

export function MolecularLattice() {
  const orbitARef = useRef<THREE.Group>(null)
  const orbitBRef = useRef<THREE.Group>(null)

  const bonds = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0)
    return BOND_PAIRS.map(([i, j]) => {
      const a = new THREE.Vector3(...ATOMS[i].pos)
      const b = new THREE.Vector3(...ATOMS[j].pos)
      const mid = a.clone().add(b).multiplyScalar(0.5)
      const dir = b.clone().sub(a)
      const len = dir.length()
      const quat = new THREE.Quaternion().setFromUnitVectors(
        up,
        dir.normalize(),
      )
      return {
        mid: [mid.x, mid.y, mid.z] as [number, number, number],
        len,
        quat,
      }
    })
  }, [])

  useFrame((_, delta) => {
    if (orbitARef.current) orbitARef.current.rotation.z += delta * 0.85
    if (orbitBRef.current) orbitBRef.current.rotation.z -= delta * 0.72
  })

  return (
    <group>
      {ATOMS.map((atom, idx) => (
        <mesh key={idx} position={atom.pos} castShadow>
          <sphereGeometry args={[atom.radius, 24, 24]} />
          <meshStandardMaterial
            color={atom.color}
            emissive={atom.emissive}
            emissiveIntensity={idx === 0 ? 1.0 : 0.65}
            metalness={0.45}
            roughness={0.22}
          />
        </mesh>
      ))}

      {bonds.map((bond, idx) => (
        <mesh
          key={idx}
          position={bond.mid}
          quaternion={bond.quat}
        >
          <cylinderGeometry args={[0.025, 0.025, bond.len, 10]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={0.4}
            transparent
            opacity={0.78}
          />
        </mesh>
      ))}

      {/* Electron orbital shells */}
      <group ref={orbitARef} rotation={[0.7, 0.4, 0]}>
        <mesh>
          <torusGeometry args={[1.55, 0.008, 8, 96]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.35} />
        </mesh>
        <mesh position={[1.55, 0, 0]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshBasicMaterial color="#a5f3fc" />
        </mesh>
      </group>

      <group ref={orbitBRef} rotation={[-0.8, 0.6, 0.5]}>
        <mesh>
          <torusGeometry args={[1.68, 0.008, 8, 96]} />
          <meshBasicMaterial color="#818cf8" transparent opacity={0.32} />
        </mesh>
        <mesh position={[-1.68, 0, 0]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshBasicMaterial color="#c7d2fe" />
        </mesh>
      </group>
    </group>
  )
}
