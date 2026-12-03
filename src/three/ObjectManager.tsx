import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { interactionManager } from '../interaction/interactionManager'
import { useInteractionStore } from '../store/interactionStore'
import { clamp, lerp } from '../utils/smoothing'
import { GestureKind } from '../vision/gestureTypes'
import * as THREE from 'three'
import { SelectionAura } from './effects/SelectionAura'
import { EarthGlobe } from './models/EarthGlobe'
import { GeometricArtifact } from './models/GeometricArtifact'
import { MechanicalTurbine } from './models/MechanicalTurbine'
import { MolecularLattice } from './models/MolecularLattice'

export function ObjectManager() {
  const groupRef = useRef<THREE.Group>(null)
  const selectedObjectId = useInteractionStore((s) => s.selectedObjectId)
  const isGrabbing3D = useInteractionStore((s) => s.isGrabbing3D)
  const currentGesture = useInteractionStore((s) => s.currentGesture)

  const isManipulating =
    isGrabbing3D ||
    currentGesture === GestureKind.HAND_ROTATE ||
    currentGesture === GestureKind.TWO_FINGER_ZOOM

  useFrame((_, delta) => {
    const group = groupRef.current
    if (!group) return

    const state = useInteractionStore.getState()
    const base = state.objectTransforms[state.selectedObjectId]
    const live = interactionManager.getLiveTransformDelta()

    const targetRotX = base.rotation[0] + live.rx
    const targetRotY = base.rotation[1] + live.ry
    const targetRotZ = base.rotation[2] + live.rz
    const targetZoom = clamp(base.zoom + live.zoom, 0.45, 2.4)

    const alpha = Math.min(1, delta * 14)

    group.rotation.x = lerp(group.rotation.x, targetRotX, alpha)
    group.rotation.y = lerp(group.rotation.y, targetRotY, alpha)
    group.rotation.z = lerp(group.rotation.z, targetRotZ, alpha)

    group.position.x = lerp(group.position.x, base.position[0], alpha)
    group.position.y = lerp(group.position.y, base.position[1], alpha)
    group.position.z = lerp(group.position.z, base.position[2], alpha)

    const nextScale = lerp(group.scale.x, targetZoom, alpha)
    group.scale.setScalar(nextScale)
  })

  return (
    <group>
      <group ref={groupRef}>
        {selectedObjectId === 'earth' && <EarthGlobe />}
        {selectedObjectId === 'geometric' && <GeometricArtifact />}
        {selectedObjectId === 'molecule' && <MolecularLattice />}
        {selectedObjectId === 'mechanical' && <MechanicalTurbine />}
      </group>

      <SelectionAura active={isManipulating} isGrabbing={isGrabbing3D} />
    </group>
  )
}
