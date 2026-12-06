import {
  BookOpen,
  Camera,
  Crosshair,
  RotateCcw,
  Sliders,
} from 'lucide-react'
import { interactionManager } from '../../interaction/interactionManager'
import { useInteractionStore } from '../../store/interactionStore'
import { useSettingsStore } from '../../store/settingsStore'
import { HoloPanel } from '../holographic/HoloPanel'

interface SettingsPanelProps {
  onSwitchCamera: (deviceId: string) => void
}

export function SettingsPanel({ onSwitchCamera }: SettingsPanelProps) {
  const availableCameras = useInteractionStore((s) => s.availableCameras)
  const calibrating = useInteractionStore((s) => s.calibrating)
  const setActiveSection = useInteractionStore((s) => s.setActiveSection)
  const pushToast = useInteractionStore((s) => s.pushToast)

  const selectedCameraId = useSettingsStore((s) => s.selectedCameraId)
  const cameraPreviewVisible = useSettingsStore((s) => s.cameraPreviewVisible)
  const toggleCameraPreview = useSettingsStore((s) => s.toggleCameraPreview)
  const debugMode = useSettingsStore((s) => s.debugMode)
  const toggleDebugMode = useSettingsStore((s) => s.toggleDebugMode)
  const pointerSensitivity = useSettingsStore((s) => s.pointerSensitivity)
  const setPointerSensitivity = useSettingsStore((s) => s.setPointerSensitivity)
  const cursorSmoothing = useSettingsStore((s) => s.cursorSmoothing)
  const setCursorSmoothing = useSettingsStore((s) => s.setCursorSmoothing)
  const gestureSensitivity = useSettingsStore((s) => s.gestureSensitivity)
  const setGestureSensitivity = useSettingsStore((s) => s.setGestureSensitivity)
  const mouseFallbackMode = useSettingsStore((s) => s.mouseFallbackMode)
  const setMouseFallbackMode = useSettingsStore((s) => s.setMouseFallbackMode)
  const calibration = useSettingsStore((s) => s.calibration)
  const resetSettings = useSettingsStore((s) => s.resetSettings)

  return (
    <HoloPanel
      title="Interaction Settings & Calibration"
      subtitle="Persisted locally (no video frames stored)"
      icon={<Sliders className="h-4 w-4" />}
      onClose={() => setActiveSection('explorer')}
      closeLabel="Return to 3D Explorer"
      className="pointer-events-auto w-full max-w-2xl max-h-full"
    >
      <div className="space-y-4">
        {/* Camera Selection */}
        <div className="rounded-xl border border-cyan-500/20 bg-slate-950/55 p-3.5">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <Camera className="h-4 w-4" />
            <span>Camera Input & Preview</span>
          </div>

          {availableCameras.length > 0 ? (
            <div className="mb-3 flex flex-wrap gap-2">
              {availableCameras.map((cam, idx) => {
                const active =
                  selectedCameraId === cam.deviceId ||
                  (!selectedCameraId && idx === 0)
                return (
                  <button
                    key={cam.deviceId}
                    type="button"
                    data-holo-interactive="true"
                    data-holo-swipe-group="settings-controls"
                    data-holo-label={`Select ${cam.label}`}
                    onClick={() => onSwitchCamera(cam.deviceId)}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs transition ${
                      active
                        ? 'border-cyan-400/80 bg-cyan-500/20 text-white'
                        : 'border-cyan-500/25 bg-slate-900/60 text-cyan-200/75 hover:border-cyan-400'
                    }`}
                  >
                    {cam.label}
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="mb-3 text-xs text-cyan-100/60">
              Only default or no camera device detected.
            </p>
          )}

          <div className="grid gap-2 sm:grid-cols-3">
            <ToggleButton
              label="Camera Preview"
              active={cameraPreviewVisible}
              onClick={toggleCameraPreview}
            />
            <ToggleButton
              label="Debug Skeleton"
              active={debugMode}
              onClick={toggleDebugMode}
            />
            <ToggleButton
              label="Mouse Fallback"
              active={mouseFallbackMode}
              onClick={() => setMouseFallbackMode(!mouseFallbackMode)}
            />
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-3 rounded-xl border border-cyan-500/20 bg-slate-950/55 p-3.5">
          <SliderControl
            label="Pointer Sensitivity"
            value={pointerSensitivity}
            min={0.5}
            max={2.0}
            step={0.05}
            display={`${pointerSensitivity.toFixed(2)}x`}
            onChange={setPointerSensitivity}
          />
          <SliderControl
            label="Cursor Smoothing"
            value={cursorSmoothing}
            min={0.1}
            max={0.9}
            step={0.05}
            display={`${Math.round(cursorSmoothing * 100)}%`}
            onChange={setCursorSmoothing}
          />
          <SliderControl
            label="Gesture Sensitivity"
            value={gestureSensitivity}
            min={0.6}
            max={1.6}
            step={0.05}
            display={`${gestureSensitivity.toFixed(2)}x`}
            onChange={setGestureSensitivity}
          />
        </div>

        {/* Calibration & Reset */}
        <div className="rounded-xl border border-cyan-500/20 bg-slate-950/55 p-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-cyan-200">
                Hand Zone Calibration
              </p>
              <p className="font-mono-hud mt-0.5 text-[11px] text-cyan-400/80">
                Center ({calibration.centerX.toFixed(2)},{' '}
                {calibration.centerY.toFixed(2)}) •{' '}
                {calibration.calibratedAt
                  ? `Calibrated ${new Date(calibration.calibratedAt).toLocaleTimeString()}`
                  : 'Default bounds'}
              </p>
            </div>

            <button
              type="button"
              data-holo-interactive="true"
              data-holo-swipe-group="settings-controls"
              data-holo-label="Recalibrate Hand Zone"
              onClick={() => interactionManager.beginCalibration()}
              disabled={calibrating}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-cyan-400/60 bg-cyan-500/20 px-4 py-2 text-xs font-medium text-white hover:bg-cyan-500/35 disabled:opacity-50"
            >
              <Crosshair className="h-3.5 w-3.5 text-cyan-300" />
              <span>{calibrating ? 'Sampling Hand...' : 'Recalibrate'}</span>
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            data-holo-interactive="true"
            data-holo-swipe-group="settings-controls"
            data-holo-label="Open Gesture Reference"
            onClick={() => setActiveSection('guide')}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-cyan-500/35 bg-slate-900/70 px-3.5 py-2 text-xs text-cyan-200 hover:border-cyan-400"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Gesture Reference Guide</span>
          </button>

          <button
            type="button"
            data-holo-interactive="true"
            data-holo-swipe-group="settings-controls"
            data-holo-label="Reset Interaction Settings"
            onClick={() => {
              resetSettings()
              pushToast('Interaction settings reset to defaults')
            }}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200 hover:border-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Settings</span>
          </button>
        </div>
      </div>
    </HoloPanel>
  )
}

function ToggleButton({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      data-holo-interactive="true"
      data-holo-swipe-group="settings-controls"
      data-holo-label={label}
      onClick={onClick}
      className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
        active
          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
          : 'border-cyan-500/25 bg-slate-900/60 text-cyan-200/75 hover:border-cyan-400'
      }`}
    >
      <span>{label}</span>
      <span className="font-mono-hud text-[10px] uppercase">
        {active ? 'ON' : 'OFF'}
      </span>
    </button>
  )
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (val: number) => void
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-cyan-100/85">{label}</span>
        <span className="font-mono-hud text-cyan-300">{display}</span>
      </div>
      <input
        type="range"
        data-holo-interactive="true"
        data-holo-swipe-group="settings-controls"
        data-holo-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
      />
    </div>
  )
}
