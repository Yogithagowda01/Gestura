import { useEffect, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { getSkullPartInfo } from '../../data/anatomyMetadata'
import { useInteractionStore } from '../../store/interactionStore'
import { lerp } from '../../utils/smoothing'
import { loadCachedGlb } from './glbCache'

interface SkullMeshEntry {
  mesh: THREE.Mesh
  meshName: string
  origPos: THREE.Vector3
  explodeDir: THREE.Vector3
  material: THREE.MeshStandardMaterial
  isTooth: boolean
}

const SKULL_URL = '/models/gestura_skull.glb'
const MAX_EXPLODE_OFFSET = 0.085

const COLOR_BONE = new THREE.Color('#cce7f5')
const COLOR_TOOTH = new THREE.Color('#eef7fc')
const COLOR_HOVER = new THREE.Color('#22d3ee')
const COLOR_SELECT = new THREE.Color('#38bdf8')
const EMISSIVE_NONE = new THREE.Color('#091926')
const EMISSIVE_HOVER = new THREE.Color('#0891b2')
const EMISSIVE_SELECT = new THREE.Color('#0284c7')

function applySkullHighlights(
  list: SkullMeshEntry[],
  hoveredName: string | null,
  selectedName: string | null,
) {
  for (const entry of list) {
    const isSelected = entry.meshName === selectedName
    const isHovered = entry.meshName === hoveredName
    const mat = entry.material

    if (isSelected) {
      mat.color.copy(COLOR_SELECT)
      mat.emissive.copy(EMISSIVE_SELECT)
      mat.emissiveIntensity = 0.95
    } else if (isHovered) {
      mat.color.copy(COLOR_HOVER)
      mat.emissive.copy(EMISSIVE_HOVER)
      mat.emissiveIntensity = 0.75
    } else {
      mat.color.copy(entry.isTooth ? COLOR_TOOTH : COLOR_BONE)
      mat.emissive.copy(EMISSIVE_NONE)
      mat.emissiveIntensity = 0.35
    }
  }
}

export function SkullModel({
  onRootReady,
}: {
  onRootReady?: (root: THREE.Group | null) => void
}) {
  const rootRef = useRef<THREE.Group>(null)
  const entriesRef = useRef<SkullMeshEntry[]>([])
  const [loadedScene, setLoadedScene] = useState<THREE.Group | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const hoveredPart = useInteractionStore((s) => s.skullHoveredPart)
  const selectedPart = useInteractionStore((s) => s.skullSelectedPart)
  const setHoveredPart = useInteractionStore((s) => s.setSkullHoveredPart)
  const setSelectedPart = useInteractionStore((s) => s.setSkullSelectedPart)

  useEffect(() => {
    let cancelled = false
    loadCachedGlb(SKULL_URL)
      .then((cached) => {
        if (!cancelled) {
          setLoadedScene(cached.clone(true))
          setLoadError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('[SkullModel] Failed to load GLB:', err)
          setLoadError(err instanceof Error ? err.message : 'Failed to load skull model')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!loadedScene) {
      entriesRef.current = []
      return
    }

    loadedScene.updateMatrixWorld(true)
    const skullBox = new THREE.Box3().setFromObject(loadedScene)
    const skullCenter = new THREE.Vector3()
    skullBox.getCenter(skullCenter)

    const list: SkullMeshEntry[] = []
    loadedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return

      const meshName = mesh.name || 'Unnamed_bone'
      const info = getSkullPartInfo(meshName)
      mesh.userData.anatomyType = 'skull'
      mesh.userData.meshName = meshName
      mesh.userData.displayName = info.displayName

      const isTooth =
        meshName.includes('incisor') ||
        meshName.includes('canine') ||
        meshName.includes('premolar') ||
        meshName.includes('molar')

      const origMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
      const mat =
        origMat && (origMat as THREE.MeshStandardMaterial).isMeshStandardMaterial
          ? ((origMat as THREE.MeshStandardMaterial).clone() as THREE.MeshStandardMaterial)
          : new THREE.MeshStandardMaterial()

      mat.color.copy(isTooth ? COLOR_TOOTH : COLOR_BONE)
      mat.roughness = isTooth ? 0.35 : 0.62
      mat.metalness = 0.08
      mat.emissive.copy(EMISSIVE_NONE)
      mat.emissiveIntensity = 0.35
      mesh.material = mat
      mesh.castShadow = true
      mesh.receiveShadow = true

      const meshBox = new THREE.Box3().setFromObject(mesh)
      const meshCenter = new THREE.Vector3()
      meshBox.getCenter(meshCenter)

      const dir = meshCenter.sub(skullCenter)
      if (dir.lengthSq() < 1e-6) {
        dir.set(0, 1, 0)
      } else {
        dir.normalize()
      }

      list.push({
        mesh,
        meshName,
        origPos: mesh.position.clone(),
        explodeDir: dir,
        material: mat,
        isTooth,
      })
    })

    entriesRef.current = list
    onRootReady?.(rootRef.current)
    return () => {
      onRootReady?.(null)
      list.forEach((e) => e.material.dispose())
      entriesRef.current = []
    }
  }, [loadedScene, onRootReady])

  // Update highlight colors when hovered or selected part changes
  useEffect(() => {
    applySkullHighlights(
      entriesRef.current,
      hoveredPart?.meshName ?? null,
      selectedPart?.meshName ?? null,
    )
  }, [loadedScene, hoveredPart, selectedPart])

  // Smooth exploded-view bone separation
  useFrame((_, delta) => {
    const list = entriesRef.current
    if (list.length === 0) return
    const separate = useInteractionStore.getState().skullSeparateBones
    const alpha = Math.min(1, delta * 12)

    for (const entry of list) {
      const tx = entry.origPos.x + entry.explodeDir.x * separate * MAX_EXPLODE_OFFSET
      const ty = entry.origPos.y + entry.explodeDir.y * separate * MAX_EXPLODE_OFFSET
      const tz = entry.origPos.z + entry.explodeDir.z * separate * MAX_EXPLODE_OFFSET

      if (separate === 0 && entry.mesh.position.distanceToSquared(entry.origPos) < 1e-8) {
        entry.mesh.position.copy(entry.origPos)
      } else {
        entry.mesh.position.set(
          lerp(entry.mesh.position.x, tx, alpha),
          lerp(entry.mesh.position.y, ty, alpha),
          lerp(entry.mesh.position.z, tz, alpha),
        )
      }
    }
  })

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const meshName = e.object.userData?.meshName as string | undefined
    if (!meshName) return
    const current = useInteractionStore.getState().skullHoveredPart
    if (current?.meshName === meshName) return
    setHoveredPart(getSkullPartInfo(meshName))
  }

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (useInteractionStore.getState().skullHoveredPart) {
      setHoveredPart(null)
    }
  }

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 5) return
    const meshName = e.object.userData?.meshName as string | undefined
    if (!meshName) return
    setSelectedPart(getSkullPartInfo(meshName))
  }

  if (loadError) {
    return null
  }

  if (!loadedScene) {
    return (
      <mesh>
        <sphereGeometry args={[0.75, 24, 24]} />
        <meshStandardMaterial color="#22d3ee" wireframe transparent opacity={0.35} />
      </mesh>
    )
  }

  return (
    <group
      ref={rootRef}
      name="SkullExplorerRoot"
      scale={9.5}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      <primitive object={loadedScene} />
    </group>
  )
}
