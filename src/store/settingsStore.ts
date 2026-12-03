import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CalibrationProfile } from '../vision/gestureTypes'

export interface SettingsState {
  selectedCameraId: string | null
  cameraPreviewVisible: boolean
  debugMode: boolean
  pointerSensitivity: number
  cursorSmoothing: number
  gestureSensitivity: number
  mouseFallbackMode: boolean
  calibration: CalibrationProfile
  onboardingCompleted: boolean

  setSelectedCameraId: (id: string | null) => void
  setCameraPreviewVisible: (visible: boolean) => void
  toggleCameraPreview: () => void
  setDebugMode: (debug: boolean) => void
  toggleDebugMode: () => void
  setPointerSensitivity: (value: number) => void
  setCursorSmoothing: (value: number) => void
  setGestureSensitivity: (value: number) => void
  setMouseFallbackMode: (enabled: boolean) => void
  setCalibration: (profile: Partial<CalibrationProfile>) => void
  setOnboardingCompleted: (done: boolean) => void
  resetSettings: () => void
}

export const DEFAULT_CALIBRATION: CalibrationProfile = {
  centerX: 0.5,
  centerY: 0.52,
  spanX: 0.62,
  spanY: 0.56,
  baselinePalmSize: 0.18,
  calibratedAt: null,
}

const DEFAULT_SETTINGS = {
  selectedCameraId: null as string | null,
  cameraPreviewVisible: true,
  debugMode: false,
  pointerSensitivity: 1.0,
  cursorSmoothing: 0.55,
  gestureSensitivity: 1.0,
  mouseFallbackMode: false,
  calibration: DEFAULT_CALIBRATION,
  onboardingCompleted: false,
}

const SETTINGS_STORAGE_KEY = 'gestura-holo-settings-v1'
const LEGACY_SETTINGS_STORAGE_KEY = 'aether-holo-settings-v1'

if (typeof localStorage !== 'undefined' && !localStorage.getItem(SETTINGS_STORAGE_KEY)) {
  const legacy = localStorage.getItem(LEGACY_SETTINGS_STORAGE_KEY)
  if (legacy) localStorage.setItem(SETTINGS_STORAGE_KEY, legacy)
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,

      setSelectedCameraId: (id) => set({ selectedCameraId: id }),
      setCameraPreviewVisible: (visible) => set({ cameraPreviewVisible: visible }),
      toggleCameraPreview: () =>
        set((state) => ({ cameraPreviewVisible: !state.cameraPreviewVisible })),
      setDebugMode: (debug) => set({ debugMode: debug }),
      toggleDebugMode: () => set((state) => ({ debugMode: !state.debugMode })),
      setPointerSensitivity: (value) =>
        set({ pointerSensitivity: Math.min(2.0, Math.max(0.5, value)) }),
      setCursorSmoothing: (value) =>
        set({ cursorSmoothing: Math.min(0.9, Math.max(0.1, value)) }),
      setGestureSensitivity: (value) =>
        set({ gestureSensitivity: Math.min(1.6, Math.max(0.6, value)) }),
      setMouseFallbackMode: (enabled) => set({ mouseFallbackMode: enabled }),
      setCalibration: (profile) =>
        set((state) => ({
          calibration: { ...state.calibration, ...profile },
        })),
      setOnboardingCompleted: (done) => set({ onboardingCompleted: done }),
      resetSettings: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      // Only persist explicit scalar configuration & calibration bounds, never camera frames or biometric landmarks
      partialize: (state) => ({
        selectedCameraId: state.selectedCameraId,
        cameraPreviewVisible: state.cameraPreviewVisible,
        debugMode: state.debugMode,
        pointerSensitivity: state.pointerSensitivity,
        cursorSmoothing: state.cursorSmoothing,
        gestureSensitivity: state.gestureSensitivity,
        calibration: state.calibration,
        onboardingCompleted: state.onboardingCompleted,
      }),
    },
  ),
)
