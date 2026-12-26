import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  getBrainPartInfo,
  getSkullPartInfo,
  type AnatomyHitInfo,
} from '../data/anatomyMetadata'
import type { CursorVisualState } from '../interaction/cursorController'
import { interactionManager } from '../interaction/interactionManager'
import { useInteractionStore } from '../store/interactionStore'

interface AnatomyRaycasterProps {
  targetGroup: THREE.Group | null
}

const HOVER_STABILITY_MS = 65

/**
 * Connects MediaPipe index-finger cursor coordinates to Three.js raycasting
 * over the active anatomical model (Skull or Brain) with anti-flicker stability.
 */
export function AnatomyRaycaster({ targetGroup }: AnatomyRaycasterProps) {
  const { camera, gl } = useThree()
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const cursorRef = useRef<CursorVisualState | null>(null)
  const hadHandHoverRef = useRef(false)
  const pendingKeyRef = useRef<string | null>(null)
  const pendingSinceRef = useRef(0)

  useEffect(() => {
    return interactionManager.subscribeCursor((state) => {
      cursorRef.current = state
    })
  }, [])

  const clearHandHover = () => {
    if (!hadHandHoverRef.current) return
    hadHandHoverRef.current = false
    pendingKeyRef.current = null
    const store = useInteractionStore.getState()
    if (store.skullHoveredPart) store.setSkullHoveredPart(null)
    if (store.brainHoveredPart) store.setBrainHoveredPart(null)
    if (store.hoveredElementLabel) store.setHoveredElementLabel(null)
  }

  useFrame(() => {
    const store = useInteractionStore.getState()
    const cursor = cursorRef.current

    if (
      !targetGroup ||
      store.activeSection !== 'explorer' ||
      store.explorerMode === 'objects' ||
      !cursor ||
      !cursor.visible ||
      cursor.isHoveringUI ||
      cursor.gesturePaused ||
      store.isGrabbing3D
    ) {
      clearHandHover()
      return
    }

    const rect = gl.domElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return

    ndc.set(
      ((cursor.x - rect.left) / rect.width) * 2 - 1,
      -((cursor.y - rect.top) / rect.height) * 2 + 1,
    )

    raycaster.setFromCamera(ndc, camera)
    const intersects = raycaster.intersectObject(targetGroup, true)
    const firstVisible = intersects.find(
      (hit) => hit.object.visible && Boolean(hit.object.userData?.meshName),
    )

    let nextInfo: AnatomyHitInfo | null = null
    if (firstVisible) {
      const meshName = firstVisible.object.userData.meshName as string
      if (store.explorerMode === 'skull') {
        nextInfo = getSkullPartInfo(meshName)
      } else if (store.explorerMode === 'brain') {
        const parentGroupName =
          (firstVisible.object.userData.parentGroupName as string) || 'Brain'
        nextInfo = getBrainPartInfo(
          meshName,
          parentGroupName,
          store.brainSelectionMode,
        )
      }
    }

    const nextKey = nextInfo
      ? `${store.explorerMode}:${nextInfo.meshName}:${nextInfo.lobeKey ?? ''}`
      : 'none'
    const now = performance.now()

    if (pendingKeyRef.current !== nextKey) {
      pendingKeyRef.current = nextKey
      pendingSinceRef.current = now
      return
    }

    if (now - pendingSinceRef.current < HOVER_STABILITY_MS) {
      return
    }

    if (!nextInfo) {
      clearHandHover()
      return
    }

    hadHandHoverRef.current = true
    if (store.explorerMode === 'skull') {
      if (store.skullHoveredPart?.meshName !== nextInfo.meshName) {
        store.setSkullHoveredPart(nextInfo)
        store.setHoveredElementLabel(nextInfo.displayName)
      }
    } else if (store.explorerMode === 'brain') {
      if (
        store.brainHoveredPart?.meshName !== nextInfo.meshName ||
        store.brainHoveredPart?.lobeKey !== nextInfo.lobeKey
      ) {
        store.setBrainHoveredPart(nextInfo)
        store.setHoveredElementLabel(nextInfo.displayName)
      }
    }
  })

  return null
}
