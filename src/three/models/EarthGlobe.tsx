import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

function createEarthHoloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  if (ctx) {
    // Deep ocean gradient
    const bg = ctx.createLinearGradient(0, 0, 0, 512)
    bg.addColorStop(0, '#0a2942')
    bg.addColorStop(0.5, '#04162b')
    bg.addColorStop(1, '#0a2942')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 512)

    // Lat/Lon tactical grid
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)'
    ctx.lineWidth = 1
    for (let x = 0; x <= 1024; x += 64) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 512)
      ctx.stroke()
    }
    for (let y = 0; y <= 512; y += 42.66) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(1024, y)
      ctx.stroke()
    }

    // Stylized landmass silhouettes
    const continents: Array<Array<[number, number]>> = [
      // North America
      [
        [135, 95], [220, 82], [295, 118], [268, 178], [220, 212], [190, 240], [160, 195],
      ],
      // South America
      [
        [245, 255], [305, 272], [332, 330], [295, 415], [268, 435], [250, 355],
      ],
      // Europe
      [
        [470, 96], [555, 88], [580, 138], [530, 165], [472, 152],
      ],
      // Africa
      [
        [475, 178], [568, 182], [610, 248], [575, 345], [535, 385], [495, 305], [462, 235],
      ],
      // Asia
      [
        [575, 86], [760, 82], [848, 138], [820, 218], [745, 252], [670, 238], [595, 185],
      ],
      // Australia
      [
        [785, 308], [872, 315], [888, 375], [812, 388], [775, 352],
      ],
    ]

    for (const poly of continents) {
      ctx.beginPath()
      poly.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      })
      ctx.closePath()
      ctx.fillStyle = 'rgba(20, 184, 166, 0.34)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(56, 239, 255, 0.85)'
      ctx.lineWidth = 2.2
      ctx.stroke()
    }

    // Telemetry beacon dots
    const beacons: Array<[number, number]> = [
      [210, 155], [290, 320], [515, 135], [545, 260], [710, 168], [835, 348],
    ]
    for (const [bx, by] of beacons) {
      ctx.beginPath()
      ctx.arc(bx, by, 4, 0, Math.PI * 2)
      ctx.fillStyle = '#67e8f9'
      ctx.fill()
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function EarthGlobe() {
  const satRingARef = useRef<THREE.Group>(null)
  const satRingBRef = useRef<THREE.Group>(null)

  const texture = useMemo(() => createEarthHoloTexture(), [])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  useFrame((_, delta) => {
    if (satRingARef.current) {
      satRingARef.current.rotation.z += delta * 0.45
    }
    if (satRingBRef.current) {
      satRingBRef.current.rotation.z -= delta * 0.32
    }
  })

  return (
    <group>
      {/* Axial tilt container */}
      <group rotation={[0, 0, 0.41]}>
        {/* Main Earth Sphere */}
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[1.15, 48, 48]} />
          <meshStandardMaterial
            map={texture}
            roughness={0.38}
            metalness={0.35}
            emissive="#083344"
            emissiveIntensity={0.45}
          />
        </mesh>

        {/* Holographic wireframe latitude/longitude shell */}
        <mesh>
          <sphereGeometry args={[1.17, 24, 16]} />
          <meshBasicMaterial
            color="#22d3ee"
            wireframe
            transparent
            opacity={0.14}
          />
        </mesh>

        {/* Atmospheric Fresnel Halo */}
        <mesh>
          <sphereGeometry args={[1.26, 36, 36]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.12}
            side={THREE.BackSide}
          />
        </mesh>
      </group>

      {/* Orbital Ring A + Satellite */}
      <group ref={satRingARef} rotation={[1.15, 0.35, 0]}>
        <mesh>
          <torusGeometry args={[1.65, 0.008, 12, 96]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.48} />
        </mesh>
        <mesh position={[1.65, 0, 0]}>
          <octahedronGeometry args={[0.06, 0]} />
          <meshStandardMaterial
            color="#67e8f9"
            emissive="#22d3ee"
            emissiveIntensity={1.6}
          />
        </mesh>
      </group>

      {/* Orbital Ring B + Satellite */}
      <group ref={satRingBRef} rotation={[-0.9, -0.55, 0.4]}>
        <mesh>
          <torusGeometry args={[1.88, 0.006, 12, 96]} />
          <meshBasicMaterial color="#818cf8" transparent opacity={0.35} />
        </mesh>
        <mesh position={[-1.88, 0, 0]}>
          <boxGeometry args={[0.08, 0.04, 0.04]} />
          <meshStandardMaterial
            color="#a5b4fc"
            emissive="#818cf8"
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>
    </group>
  )
}
