import { useEffect, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import {
  BRAIN_LOBE_INFO,
  getBrainPartInfo,
  inferBrainHemisphere,
  inferBrainLobeKey,
  type BrainLobeKey,
} from '../../data/anatomyMetadata'
import { useInteractionStore } from '../../store/interactionStore'
import { lerp } from '../../utils/smoothing'
import { loadCachedGlb } from './glbCache'

interface BrainMeshEntry {
  mesh: THREE.Mesh
  meshName: string
  parentGroupName: string
  lobeKey?: BrainLobeKey
  hemisphere: 'left' | 'right' | 'midline'
  origPos: THREE.Vector3
  material: THREE.MeshStandardMaterial
}

const BRAIN_URL = '/models/gestura_brain.glb'
const MAX_HEMISPHERE_OFFSET = 0.055

const COLOR_UNIFIED = new THREE.Color('#c2e4f5')
const COLOR_OTHER_LOBE_MODE = new THREE.Color('#738fa6')
const COLOR_HOVER = new THREE.Color('#22d3ee')
const COLOR_SELECT = new THREE.Color('#38bdf8')
const EMISSIVE_NONE = new THREE.Color('#081826')
const EMISSIVE_HOVER = new THREE.Color('#0891b2')
const EMISSIVE_SELECT = new THREE.Color('#0284c7')

function applyBrainViewingMode(
  list: BrainMeshEntry[],
  viewingMode: 'whole' | 'right' | 'left',
) {
  for (const entry of list) {
    if (viewingMode === 'whole') {
      entry.mesh.visible = true
    } else if (viewingMode === 'right') {
      entry.mesh.visible = entry.hemisphere !== 'left'
    } else {
      entry.mesh.visible = entry.hemisphere !== 'right'
    }
  }
}

function applyBrainMaterials(
  list: BrainMeshEntry[],
  selectionMode: 'lobes' | 'parts',
  lobeColorEnabled: boolean,
  hoveredLobe?: BrainLobeKey,
  hoveredMeshName?: string,
  selectedLobe?: BrainLobeKey,
  selectedMeshName?: string,
) {
  for (const entry of list) {
    const isSelected =
      selectionMode === 'lobes'
        ? Boolean(selectedLobe && entry.lobeKey === selectedLobe)
        : entry.meshName === selectedMeshName

    const isHovered =
      selectionMode === 'lobes'
        ? Boolean(hoveredLobe && entry.lobeKey === hoveredLobe)
        : entry.meshName === hoveredMeshName

    const mat = entry.material
    if (lobeColorEnabled) {
      if (entry.lobeKey) {
        mat.color.set(BRAIN_LOBE_INFO[entry.lobeKey].color)
      } else {
        mat.color.copy(COLOR_OTHER_LOBE_MODE)
      }
    } else {
      mat.color.copy(COLOR_UNIFIED)
    }

    if (isSelected) {
      if (!lobeColorEnabled) mat.color.copy(COLOR_SELECT)
      mat.emissive.copy(EMISSIVE_SELECT)
      mat.emissiveIntensity = 0.9
    } else if (isHovered) {
      if (!lobeColorEnabled) mat.color.copy(COLOR_HOVER)
      mat.emissive.copy(EMISSIVE_HOVER)
      mat.emissiveIntensity = 0.72
    } else {
      mat.emissive.copy(EMISSIVE_NONE)
      mat.emissiveIntensity = lobeColorEnabled ? 0.22 : 0.35
    }
  }
}

function stepBrainHemisphereSeparation(
  list: BrainMeshEntry[],
  separate: number,
  alpha: number,
) {
  for (const entry of list) {
    const dirX =
      entry.hemisphere === 'left' ? -1 : entry.hemisphere === 'right' ? 1 : 0
    const targetX = entry.origPos.x + dirX * separate * MAX_HEMISPHERE_OFFSET

    if (separate === 0 && Math.abs(entry.mesh.position.x - entry.origPos.x) < 1e-5) {
      entry.mesh.position.x = entry.origPos.x
    } else {
      entry.mesh.position.x = lerp(entry.mesh.position.x, targetX, alpha)
    }
  }
}

export function BrainModel({
  onRootReady,
}: {
  onRootReady?: (root: THREE.Group | null) => void
}) {
  const rootRef = useRef<THREE.Group>(null)
  const entriesRef = useRef<BrainMeshEntry[]>([])
  const [loadedScene, setLoadedScene] = useState<THREE.Group | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const selectionMode = useInteractionStore((s) => s.brainSelectionMode)
  const viewingMode = useInteractionStore((s) => s.brainViewingMode)
  const lobeColorEnabled = useInteractionStore((s) => s.brainLobeColorEnabled)
  const hoveredPart = useInteractionStore((s) => s.brainHoveredPart)
  const selectedPart = useInteractionStore((s) => s.brainSelectedPart)
  const setHoveredPart = useInteractionStore((s) => s.setBrainHoveredPart)
  const setSelectedPart = useInteractionStore((s) => s.setBrainSelectedPart)

  useEffect(() => {
    let cancelled = false
    loadCachedGlb(BRAIN_URL)
      .then((cached) => {
        if (!cancelled) {
          setLoadedScene(cached.clone(true))
          setLoadError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('[BrainModel] Failed to load GLB:', err)
          setLoadError(err instanceof Error ? err.message : 'Failed to load brain model')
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

    const list: BrainMeshEntry[] = []
    loadedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return

      const meshName = mesh.name || 'Unnamed_region'
      const parentGroupName = mesh.parent?.name || 'Brain'
      const lobeKey = inferBrainLobeKey(parentGroupName)
      const hemisphere = inferBrainHemisphere(meshName, parentGroupName)

      const partInfo = getBrainPartInfo(meshName, parentGroupName, 'parts')
      mesh.userData.anatomyType = 'brain'
      mesh.userData.meshName = meshName
      mesh.userData.parentGroupName = parentGroupName
      mesh.userData.lobeKey = lobeKey
      mesh.userData.hemisphere = hemisphere
      mesh.userData.displayName = partInfo?.displayName ?? meshName

      const origMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
      const mat =
        origMat && (origMat as THREE.MeshStandardMaterial).isMeshStandardMaterial
          ? ((origMat as THREE.MeshStandardMaterial).clone() as THREE.MeshStandardMaterial)
          : new THREE.MeshStandardMaterial()

      mat.color.copy(COLOR_UNIFIED)
      mat.roughness = 0.52
      mat.metalness = 0.08
      mat.emissive.copy(EMISSIVE_NONE)
      mat.emissiveIntensity = 0.35
      mesh.material = mat
      mesh.castShadow = true
      mesh.receiveShadow = true

      list.push({
        mesh,
        meshName,
        parentGroupName,
        lobeKey,
        hemisphere,
        origPos: mesh.position.clone(),
        material: mat,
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

  // Viewing Mode: Whole Brain / Right Half / Left Half
  useEffect(() => {
    applyBrainViewingMode(entriesRef.current, viewingMode)
  }, [loadedScene, viewingMode])

  // Lobe Color + Selection / Hover Highlighting
  useEffect(() => {
    applyBrainMaterials(
      entriesRef.current,
      selectionMode,
      lobeColorEnabled,
      hoveredPart?.lobeKey,
      hoveredPart?.meshName,
      selectedPart?.lobeKey,
      selectedPart?.meshName,
    )
  }, [loadedScene, selectionMode, lobeColorEnabled, hoveredPart, selectedPart])

  // Hemisphere separation slider
  useFrame((_, delta) => {
    const list = entriesRef.current
    if (list.length === 0) return
    const separate = useInteractionStore.getState().brainSeparateHemispheres
    stepBrainHemisphereSeparation(list, separate, Math.min(1, delta * 12))
  })

  const resolveHit = (obj: THREE.Object3D) => {
    const meshName = obj.userData?.meshName as string | undefined
    const parentGroupName = obj.userData?.parentGroupName as string | undefined
    if (!meshName || !parentGroupName) return null
    const mode = useInteractionStore.getState().brainSelectionMode
    return getBrainPartInfo(meshName, parentGroupName, mode)
  }

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const info = resolveHit(e.object)
    const current = useInteractionStore.getState().brainHoveredPart
    if (current?.meshName === info?.meshName && current?.lobeKey === info?.lobeKey) {
      return
    }
    setHoveredPart(info)
  }

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (useInteractionStore.getState().brainHoveredPart) {
      setHoveredPart(null)
    }
  }

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 5) return
    const info = resolveHit(e.object)
    if (info) {
      setSelectedPart(info)
    }
  }

  if (loadError) {
    return null
  }

  if (!loadedScene) {
    return (
      <mesh>
        <sphereGeometry args={[0.7, 24, 24]} />
        <meshStandardMaterial color="#38bdf8" wireframe transparent opacity={0.35} />
      </mesh>
    )
  }

  return (
    <group
      ref={rootRef}
      name="BrainExplorerRoot"
      position={[0, -0.15, 0]}
      scale={10.5}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      <primitive object={loadedScene} />
    </group>
  )
}
