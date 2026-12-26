import { create } from 'zustand'
import { GestureKind } from '../vision/gestureTypes'
import type { CameraStatus, TrackingStatus } from '../vision/gestureTypes'
import type { CameraDeviceInfo } from '../services/cameraService'
import type { AnatomyHitInfo } from '../data/anatomyMetadata'

export type AppPhase = 'welcome' | 'initializing' | 'workspace'
export type WorkspaceSection = 'explorer' | 'dashboard' | 'library' | 'settings' | 'guide'
export type ExplorerMode = 'skull' | 'brain' | 'objects'
export type BrainSelectionMode = 'lobes' | 'parts'
export type BrainViewingMode = 'whole' | 'right' | 'left'
export type HoloObjectId = 'earth' | 'geometric' | 'molecule' | 'mechanical'
export type EnvironmentPreset = 'deep-space' | 'cyber-grid' | 'orbital-lab'

export interface HoloObjectMetadata {
  id: HoloObjectId
  name: string
  category: string
  description: string
  specs: Array<{ label: string; value: string }>
}

export const HOLO_OBJECTS: Record<HoloObjectId, HoloObjectMetadata> = {
  earth: {
    id: 'earth',
    name: 'Terra Orbital Telemetry',
    category: 'Planetary Projection',
    description:
      'Interactive 3D Earth globe with atmospheric scattering shell, axial tilt, and real-time orbital satellite rings.',
    specs: [
      { label: 'Equatorial Radius', value: '6,378.1 km' },
      { label: 'Axial Tilt', value: '23.44°' },
      { label: 'Orbital Nodes', value: '3 Active Rings' },
      { label: 'Render Mode', value: 'Procedural Shader' },
    ],
  },
  geometric: {
    id: 'geometric',
    name: 'Hyper-Icosahedron Core',
    category: 'Sacred Geometry',
    description:
      'Multi-layered geodesic polyhedron suspended inside dual counter-rotating holographic gimbal rings.',
    specs: [
      { label: 'Topology', value: 'Subdivided Icosahedron' },
      { label: 'Gimbal Axes', value: '2 Concentric Rings' },
      { label: 'Core Symmetry', value: 'Icosahedral (Ih)' },
      { label: 'Energy Core', value: 'Volumetric Crystal' },
    ],
  },
  molecule: {
    id: 'molecule',
    name: 'Crystalline Lattice H2O-X',
    category: 'Molecular Structure',
    description:
      '3D atomic cluster featuring bonded valence nodes, covalent struts, and orbital electron probability shells.',
    specs: [
      { label: 'Atomic Nodes', value: '13 Bonded Atoms' },
      { label: 'Valence Links', value: '18 Covalent Bonds' },
      { label: 'Electron Shells', value: '3 Orbital Paths' },
      { label: 'Bond Geometry', value: 'Octahedral Lattice' },
    ],
  },
  mechanical: {
    id: 'mechanical',
    name: 'Gestura Mk-IV Reactor',
    category: 'Mechanical Assembly',
    description:
      'Precision-engineered turbine and plasma containment assembly with interlocking gear rings and radial fins.',
    specs: [
      { label: 'Rotor Blades', value: '12 Radial Vanes' },
      { label: 'Stator Rings', value: 'Dual Titanium Housing' },
      { label: 'Core Shaft', value: 'Axial Drive Spindle' },
      { label: 'Thermal Output', value: 'Nominal (Telemetry N/A)' },
    ],
  },
}

export const HOLO_OBJECT_ORDER: HoloObjectId[] = [
  'earth',
  'geometric',
  'molecule',
  'mechanical',
]

export const WORKSPACE_SECTIONS: WorkspaceSection[] = [
  'explorer',
  'dashboard',
  'library',
  'settings',
  'guide',
]

export const SECTION_LABELS: Record<WorkspaceSection, string> = {
  explorer: '3D Explorer',
  dashboard: 'System Dashboard',
  library: 'Object Library',
  settings: 'Interaction Settings',
  guide: 'Gesture Guide',
}

export const ENVIRONMENT_PRESETS: Array<{
  id: EnvironmentPreset
  name: string
  accent: string
}> = [
  { id: 'deep-space', name: 'Deep Space', accent: '#22d3ee' },
  { id: 'cyber-grid', name: 'Cyber Grid', accent: '#38bdf8' },
  { id: 'orbital-lab', name: 'Orbital Lab', accent: '#818cf8' },
]

export interface ObjectTransformState {
  rotation: [number, number, number]
  position: [number, number, number]
  zoom: number
}

const DEFAULT_OBJECT_TRANSFORM: ObjectTransformState = {
  rotation: [0.22, -0.45, 0],
  position: [0, 0, 0],
  zoom: 1,
}

export interface InteractionState {
  appPhase: AppPhase
  initStep: string
  initError: string | null

  cameraStatus: CameraStatus
  cameraError: string | null
  cameraEnabled: boolean
  availableCameras: CameraDeviceInfo[]

  trackingStatus: TrackingStatus
  handDetected: boolean
  handedness: 'Left' | 'Right' | 'Unknown'
  currentGesture: GestureKind
  gestureConfidence: number
  isPausedByFist: boolean
  isGrabbing3D: boolean
  hoveredElementLabel: string | null
  fps: number

  activeSection: WorkspaceSection
  explorerMode: ExplorerMode
  leftNavOpen: boolean
  rightInspectorOpen: boolean
  selectedObjectId: HoloObjectId
  environmentPreset: EnvironmentPreset
  objectTransforms: Record<HoloObjectId, ObjectTransformState>
  anatomyTransforms: Record<'skull' | 'brain', ObjectTransformState>

  skullSeparateBones: number
  skullHoveredPart: AnatomyHitInfo | null
  skullSelectedPart: AnatomyHitInfo | null

  brainSelectionMode: BrainSelectionMode
  brainViewingMode: BrainViewingMode
  brainSeparateHemispheres: number
  brainLobeColorEnabled: boolean
  brainHoveredPart: AnatomyHitInfo | null
  brainSelectedPart: AnatomyHitInfo | null

  onboardingOpen: boolean
  calibrating: boolean
  lastActionToast: { id: number; message: string } | null

  setAppPhase: (phase: AppPhase) => void
  setInitStatus: (step: string, error?: string | null) => void
  setCameraState: (status: CameraStatus, error?: string | null) => void
  setCameraEnabled: (enabled: boolean) => void
  setAvailableCameras: (devices: CameraDeviceInfo[]) => void
  setTrackingTelemetry: (payload: {
    trackingStatus?: TrackingStatus
    handDetected?: boolean
    handedness?: 'Left' | 'Right' | 'Unknown'
    currentGesture?: GestureKind
    gestureConfidence?: number
    isPausedByFist?: boolean
  }) => void
  setIsGrabbing3D: (grabbing: boolean) => void
  setHoveredElementLabel: (label: string | null) => void
  setFps: (fps: number) => void

  setActiveSection: (section: WorkspaceSection) => void
  setExplorerMode: (mode: ExplorerMode) => void
  cycleSection: (direction: 1 | -1) => void
  setLeftNavOpen: (open: boolean) => void
  toggleLeftNav: () => void
  setRightInspectorOpen: (open: boolean) => void
  toggleRightInspector: () => void
  selectObject: (id: HoloObjectId) => void
  cycleObject: (direction: 1 | -1) => void
  setEnvironmentPreset: (preset: EnvironmentPreset) => void
  cycleEnvironment: (direction: 1 | -1) => void

  updateSelectedTransform: (
    updater: (prev: ObjectTransformState) => Partial<ObjectTransformState>,
  ) => void
  resetSelectedTransform: () => void

  setOnboardingOpen: (open: boolean) => void
  setCalibrating: (calibrating: boolean) => void
  pushToast: (message: string) => void

  setSkullSeparateBones: (value: number) => void
  setSkullHoveredPart: (part: AnatomyHitInfo | null) => void
  setSkullSelectedPart: (part: AnatomyHitInfo | null) => void

  setBrainSelectionMode: (mode: BrainSelectionMode) => void
  setBrainViewingMode: (mode: BrainViewingMode) => void
  setBrainSeparateHemispheres: (value: number) => void
  setBrainLobeColorEnabled: (enabled: boolean) => void
  setBrainHoveredPart: (part: AnatomyHitInfo | null) => void
  setBrainSelectedPart: (part: AnatomyHitInfo | null) => void
  selectHoveredAnatomyPart: () => AnatomyHitInfo | null
}

export const useInteractionStore = create<InteractionState>((set) => ({
  appPhase: 'welcome',
  initStep: 'Standby — Awaiting system boot',
  initError: null,

  cameraStatus: 'idle',
  cameraError: null,
  cameraEnabled: false,
  availableCameras: [],

  trackingStatus: 'idle',
  handDetected: false,
  handedness: 'Unknown',
  currentGesture: GestureKind.NONE,
  gestureConfidence: 0,
  isPausedByFist: false,
  isGrabbing3D: false,
  hoveredElementLabel: null,
  fps: 0,

  activeSection: 'explorer',
  explorerMode: 'skull',
  leftNavOpen: true,
  rightInspectorOpen: true,
  selectedObjectId: 'earth',
  environmentPreset: 'deep-space',
  objectTransforms: {
    earth: { ...DEFAULT_OBJECT_TRANSFORM },
    geometric: { ...DEFAULT_OBJECT_TRANSFORM },
    molecule: { ...DEFAULT_OBJECT_TRANSFORM },
    mechanical: { ...DEFAULT_OBJECT_TRANSFORM },
  },
  anatomyTransforms: {
    skull: { ...DEFAULT_OBJECT_TRANSFORM },
    brain: { ...DEFAULT_OBJECT_TRANSFORM },
  },

  skullSeparateBones: 0,
  skullHoveredPart: null,
  skullSelectedPart: null,

  brainSelectionMode: 'lobes',
  brainViewingMode: 'whole',
  brainSeparateHemispheres: 0,
  brainLobeColorEnabled: false,
  brainHoveredPart: null,
  brainSelectedPart: null,

  onboardingOpen: false,
  calibrating: false,
  lastActionToast: null,

  setAppPhase: (appPhase) => set({ appPhase }),
  setInitStatus: (initStep, initError = null) => set({ initStep, initError }),
  setCameraState: (cameraStatus, cameraError = null) =>
    set({ cameraStatus, cameraError }),
  setCameraEnabled: (cameraEnabled) => set({ cameraEnabled }),
  setAvailableCameras: (availableCameras) => set({ availableCameras }),
  setTrackingTelemetry: (payload) => set((state) => ({ ...state, ...payload })),
  setIsGrabbing3D: (isGrabbing3D) => set({ isGrabbing3D }),
  setHoveredElementLabel: (hoveredElementLabel) => set({ hoveredElementLabel }),
  setFps: (fps) => set({ fps }),

  setActiveSection: (activeSection) => set({ activeSection }),
  setExplorerMode: (explorerMode) =>
    set({
      explorerMode,
      activeSection: 'explorer',
      skullHoveredPart: null,
      brainHoveredPart: null,
    }),
  cycleSection: (direction) =>
    set((state) => {
      const idx = WORKSPACE_SECTIONS.indexOf(state.activeSection)
      const nextIdx =
        (idx + direction + WORKSPACE_SECTIONS.length) % WORKSPACE_SECTIONS.length
      return {
        activeSection: WORKSPACE_SECTIONS[nextIdx],
        leftNavOpen: true,
      }
    }),
  setLeftNavOpen: (leftNavOpen) => set({ leftNavOpen }),
  toggleLeftNav: () => set((state) => ({ leftNavOpen: !state.leftNavOpen })),
  setRightInspectorOpen: (rightInspectorOpen) => set({ rightInspectorOpen }),
  toggleRightInspector: () =>
    set((state) => ({ rightInspectorOpen: !state.rightInspectorOpen })),

  selectObject: (selectedObjectId) => set({ selectedObjectId }),
  cycleObject: (direction) =>
    set((state) => {
      const idx = HOLO_OBJECT_ORDER.indexOf(state.selectedObjectId)
      const nextIdx =
        (idx + direction + HOLO_OBJECT_ORDER.length) % HOLO_OBJECT_ORDER.length
      return { selectedObjectId: HOLO_OBJECT_ORDER[nextIdx] }
    }),

  setEnvironmentPreset: (environmentPreset) => set({ environmentPreset }),
  cycleEnvironment: (direction) =>
    set((state) => {
      const idx = ENVIRONMENT_PRESETS.findIndex((p) => p.id === state.environmentPreset)
      const nextIdx =
        (idx + direction + ENVIRONMENT_PRESETS.length) % ENVIRONMENT_PRESETS.length
      return { environmentPreset: ENVIRONMENT_PRESETS[nextIdx].id }
    }),

  updateSelectedTransform: (updater) =>
    set((state) => {
      if (state.explorerMode === 'skull' || state.explorerMode === 'brain') {
        const key = state.explorerMode
        const current = state.anatomyTransforms[key]
        const patch = updater(current)
        return {
          anatomyTransforms: {
            ...state.anatomyTransforms,
            [key]: {
              rotation: patch.rotation ?? current.rotation,
              position: patch.position ?? current.position,
              zoom:
                patch.zoom !== undefined
                  ? Math.min(2.4, Math.max(0.45, patch.zoom))
                  : current.zoom,
            },
          },
        }
      }
      const id = state.selectedObjectId
      const current = state.objectTransforms[id]
      const patch = updater(current)
      return {
        objectTransforms: {
          ...state.objectTransforms,
          [id]: {
            rotation: patch.rotation ?? current.rotation,
            position: patch.position ?? current.position,
            zoom:
              patch.zoom !== undefined
                ? Math.min(2.4, Math.max(0.45, patch.zoom))
                : current.zoom,
          },
        },
      }
    }),

  resetSelectedTransform: () =>
    set((state) => {
      if (state.explorerMode === 'skull' || state.explorerMode === 'brain') {
        const key = state.explorerMode
        return {
          anatomyTransforms: {
            ...state.anatomyTransforms,
            [key]: {
              rotation: [...DEFAULT_OBJECT_TRANSFORM.rotation],
              position: [...DEFAULT_OBJECT_TRANSFORM.position],
              zoom: DEFAULT_OBJECT_TRANSFORM.zoom,
            },
          },
        }
      }
      return {
        objectTransforms: {
          ...state.objectTransforms,
          [state.selectedObjectId]: {
            rotation: [...DEFAULT_OBJECT_TRANSFORM.rotation],
            position: [...DEFAULT_OBJECT_TRANSFORM.position],
            zoom: DEFAULT_OBJECT_TRANSFORM.zoom,
          },
        },
      }
    }),

  setOnboardingOpen: (onboardingOpen) => set({ onboardingOpen }),
  setCalibrating: (calibrating) => set({ calibrating }),
  pushToast: (message) => {
    const id = Date.now() + Math.random()
    set({ lastActionToast: { id, message } })
    window.setTimeout(() => {
      set((state) =>
        state.lastActionToast?.id === id ? { lastActionToast: null } : state,
      )
    }, 2400)
  },

  setSkullSeparateBones: (skullSeparateBones) =>
    set({ skullSeparateBones: Math.min(1, Math.max(0, skullSeparateBones)) }),
  setSkullHoveredPart: (skullHoveredPart) => set({ skullHoveredPart }),
  setSkullSelectedPart: (skullSelectedPart) => set({ skullSelectedPart }),

  setBrainSelectionMode: (brainSelectionMode) =>
    set({ brainSelectionMode, brainHoveredPart: null, brainSelectedPart: null }),
  setBrainViewingMode: (brainViewingMode) => set({ brainViewingMode }),
  setBrainSeparateHemispheres: (brainSeparateHemispheres) =>
    set({ brainSeparateHemispheres: Math.min(1, Math.max(0, brainSeparateHemispheres)) }),
  setBrainLobeColorEnabled: (brainLobeColorEnabled) => set({ brainLobeColorEnabled }),
  setBrainHoveredPart: (brainHoveredPart) => set({ brainHoveredPart }),
  setBrainSelectedPart: (brainSelectedPart) => set({ brainSelectedPart }),
  selectHoveredAnatomyPart: () => {
    let selected: AnatomyHitInfo | null = null
    set((state) => {
      if (state.explorerMode === 'skull' && state.skullHoveredPart) {
        selected = state.skullHoveredPart
        return { skullSelectedPart: state.skullHoveredPart }
      }
      if (state.explorerMode === 'brain' && state.brainHoveredPart) {
        selected = state.brainHoveredPart
        return { brainSelectedPart: state.brainHoveredPart }
      }
      return {}
    })
    return selected
  },
}))
