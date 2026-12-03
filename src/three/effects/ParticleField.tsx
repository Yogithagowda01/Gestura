import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { EnvironmentPreset } from '../../store/interactionStore'
import * as THREE from 'three'

interface ParticleFieldProps {
  preset: EnvironmentPreset
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function createParticleGeometry(count: number): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry()
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const r = 4.5 + seededUnit(i * 3 + 1) * 14
    const theta = seededUnit(i * 3 + 2) * Math.PI * 2
    const phi = Math.acos(2 * seededUnit(i * 3 + 3) - 1)
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.75
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
  }
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return geom
}

export function ParticleField({ preset }: ParticleFieldProps) {
  const pointsRef = useRef<THREE.Points>(null)
  const geometry = useMemo(() => createParticleGeometry(420), [])

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.025
    }
  })

  const color =
    preset === 'orbital-lab'
      ? '#a5b4fc'
      : preset === 'cyber-grid'
        ? '#7dd3fc'
        : '#67e8f9'

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        color={color}
        size={0.055}
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}
