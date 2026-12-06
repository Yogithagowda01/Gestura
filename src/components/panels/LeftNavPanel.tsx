import {
  BookOpen,
  Box,
  Compass,
  LayoutDashboard,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Sliders,
} from 'lucide-react'
import {
  ENVIRONMENT_PRESETS,
  useInteractionStore,
} from '../../store/interactionStore'
import type { WorkspaceSection } from '../../store/interactionStore'
import { HoloPanel } from '../holographic/HoloPanel'

const NAV_ITEMS: Array<{
  id: WorkspaceSection
  label: string
  icon: typeof Compass
}> = [
  { id: 'explorer', label: '3D Explorer', icon: Compass },
  { id: 'dashboard', label: 'System Dashboard', icon: LayoutDashboard },
  { id: 'library', label: 'Object Library', icon: Box },
  { id: 'settings', label: 'Interaction Settings', icon: Sliders },
  { id: 'guide', label: 'Gesture Guide', icon: BookOpen },
]

export function LeftNavPanel() {
  const leftNavOpen = useInteractionStore((s) => s.leftNavOpen)
  const setLeftNavOpen = useInteractionStore((s) => s.setLeftNavOpen)
  const activeSection = useInteractionStore((s) => s.activeSection)
  const setActiveSection = useInteractionStore((s) => s.setActiveSection)
  const environmentPreset = useInteractionStore((s) => s.environmentPreset)
  const setEnvironmentPreset = useInteractionStore((s) => s.setEnvironmentPreset)

  if (!leftNavOpen) {
    return (
      <button
        type="button"
        data-holo-interactive="true"
        data-holo-label="Open Navigation"
        onClick={() => setLeftNavOpen(true)}
        className="holo-panel pointer-events-auto flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-cyan-200 hover:border-cyan-400"
      >
        <PanelLeftOpen className="h-4 w-4 text-cyan-400" />
        <span className="font-display tracking-wider uppercase">Menu</span>
      </button>
    )
  }

  return (
    <HoloPanel
      title="Navigation"
      subtitle="Open Palm to summon"
      icon={<Layers className="h-4 w-4" />}
      onClose={() => setLeftNavOpen(false)}
      closeLabel="Collapse Navigation"
      className="pointer-events-auto w-60"
    >
      <nav role="tablist" aria-orientation="vertical" className="space-y-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeSection === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-holo-interactive="true"
              data-holo-section={item.id}
              data-holo-swipe-group="nav-sections"
              data-holo-swipe-mode="apply"
              data-holo-label={item.label}
              onClick={() => setActiveSection(item.id)}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                active
                  ? 'border-cyan-400/75 bg-cyan-500/20 text-white shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                  : 'border-cyan-500/15 bg-slate-900/45 text-cyan-100/80 hover:border-cyan-400/45 hover:bg-cyan-500/10'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-cyan-300' : 'text-cyan-400/70'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Virtual Environment Switcher */}
      <div className="mt-4 border-t border-cyan-500/20 pt-3">
        <p className="font-mono-hud mb-2 text-[10px] tracking-widest text-cyan-400/80 uppercase">
          Virtual Environment
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {ENVIRONMENT_PRESETS.map((env) => {
            const active = environmentPreset === env.id
            return (
              <button
                key={env.id}
                type="button"
                data-holo-interactive="true"
                data-holo-swipe-group="nav-environments"
                data-holo-swipe-mode="apply"
                data-holo-label={`Environment ${env.name}`}
                onClick={() => setEnvironmentPreset(env.id)}
                className={`flex cursor-pointer items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] transition ${
                  active
                    ? 'border-cyan-400/65 bg-cyan-500/15 text-cyan-100'
                    : 'border-cyan-500/15 bg-slate-950/45 text-cyan-200/70 hover:border-cyan-400/40'
                }`}
              >
                <span>{env.name}</span>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: env.accent,
                    boxShadow: active ? `0 0 8px ${env.accent}` : 'none',
                  }}
                />
              </button>
            )
          })}
        </div>
      </div>

      <button
        type="button"
        data-holo-interactive="true"
        data-holo-label="Collapse Menu"
        onClick={() => setLeftNavOpen(false)}
        className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-cyan-500/20 bg-slate-950/40 py-1.5 text-[11px] text-cyan-300/80 hover:border-cyan-400/40"
      >
        <PanelLeftClose className="h-3.5 w-3.5" />
        <span>Hide Panel</span>
      </button>
    </HoloPanel>
  )
}
