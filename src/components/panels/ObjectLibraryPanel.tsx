import { Box, CheckCircle2, Globe, Atom, Cog, Hexagon } from 'lucide-react'
import {
  ENVIRONMENT_PRESETS,
  HOLO_OBJECTS,
  HOLO_OBJECT_ORDER,
  useInteractionStore,
} from '../../store/interactionStore'
import type { HoloObjectId } from '../../store/interactionStore'
import { HoloPanel } from '../holographic/HoloPanel'

const OBJECT_ICONS: Record<HoloObjectId, typeof Globe> = {
  earth: Globe,
  geometric: Hexagon,
  molecule: Atom,
  mechanical: Cog,
}

export function ObjectLibraryPanel() {
  const selectedObjectId = useInteractionStore((s) => s.selectedObjectId)
  const selectObject = useInteractionStore((s) => s.selectObject)
  const environmentPreset = useInteractionStore((s) => s.environmentPreset)
  const setEnvironmentPreset = useInteractionStore((s) => s.setEnvironmentPreset)
  const setActiveSection = useInteractionStore((s) => s.setActiveSection)
  const setExplorerMode = useInteractionStore((s) => s.setExplorerMode)

  return (
    <HoloPanel
      title="3D Object Library"
      subtitle="Select holographic model or spatial environment"
      icon={<Box className="h-4 w-4" />}
      onClose={() => setActiveSection('explorer')}
      closeLabel="Return to 3D Explorer"
      className="pointer-events-auto w-full max-w-2xl max-h-full"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {HOLO_OBJECT_ORDER.map((id) => {
          const item = HOLO_OBJECTS[id]
          const Icon = OBJECT_ICONS[id]
          const selected = selectedObjectId === id

          return (
            <button
              key={id}
              type="button"
              data-holo-interactive="true"
              data-holo-object={id}
              data-holo-swipe="objects"
              data-holo-label={`Load ${item.name}`}
              onClick={() => {
                selectObject(id)
                setExplorerMode('objects')
                setActiveSection('explorer')
              }}
              className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                selected
                  ? 'border-cyan-400/80 bg-cyan-500/20 shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                  : 'border-cyan-500/20 bg-slate-950/60 hover:border-cyan-400/50 hover:bg-cyan-500/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/35 bg-cyan-500/15 text-cyan-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  {selected && (
                    <span className="font-mono-hud inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-300 uppercase">
                      <CheckCircle2 className="h-3 w-3" />
                      Active
                    </span>
                  )}
                </div>

                <h3 className="font-display mt-2.5 text-sm font-semibold text-white">
                  {item.name}
                </h3>
                <p className="font-mono-hud text-[10px] text-cyan-400/80 uppercase">
                  {item.category}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-cyan-100/75">
                  {item.description}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-cyan-500/15 pt-2.5">
                {item.specs.slice(0, 2).map((s) => (
                  <span
                    key={s.label}
                    className="font-mono-hud rounded bg-slate-900/80 px-2 py-0.5 text-[10px] text-cyan-200"
                  >
                    {s.value}
                  </span>
                ))}
              </div>
            </button>
          )
        })}
      </div>

      {/* Environment Selection */}
      <div className="mt-4 rounded-xl border border-cyan-500/20 bg-slate-950/55 p-3.5">
        <p className="font-mono-hud mb-2 text-[10px] tracking-widest text-cyan-400 uppercase">
          Spatial Environment Preset
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          {ENVIRONMENT_PRESETS.map((env) => {
            const active = environmentPreset === env.id
            return (
              <button
                key={env.id}
                type="button"
                data-holo-interactive="true"
                data-holo-swipe-group="library-environments"
                data-holo-swipe-mode="apply"
                data-holo-label={`Environment ${env.name}`}
                onClick={() => setEnvironmentPreset(env.id)}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border py-2 text-xs font-medium transition ${
                  active
                    ? 'border-cyan-400/80 bg-cyan-500/20 text-white'
                    : 'border-cyan-500/20 bg-slate-900/60 text-cyan-200/75 hover:border-cyan-400/50'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: env.accent }}
                />
                <span>{env.name}</span>
              </button>
            )
          })}
        </div>
      </div>
    </HoloPanel>
  )
}
