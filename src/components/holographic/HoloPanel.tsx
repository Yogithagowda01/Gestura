import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'

interface HoloPanelProps {
  title: string
  subtitle?: string
  icon?: ReactNode
  onClose?: () => void
  closeLabel?: string
  className?: string
  children: ReactNode
}

export function HoloPanel({
  title,
  subtitle,
  icon,
  onClose,
  closeLabel = 'Close panel',
  className = '',
  children,
}: HoloPanelProps) {
  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 8 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      data-holo-block="true"
      className={`holo-panel relative flex flex-col overflow-hidden rounded-xl ${className}`}
    >
      {/* Glowing HUD corner brackets */}
      <span className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-cyan-400/80" />
      <span className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-cyan-400/80" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-cyan-400/80" />
      <span className="pointer-events-none absolute right-0 bottom-0 h-3 w-3 border-r-2 border-b-2 border-cyan-400/80" />

      {/* Header */}
      <header className="flex items-center justify-between border-b border-cyan-500/20 bg-cyan-950/25 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {icon && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-cyan-400/35 bg-cyan-500/10 text-cyan-300">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="font-display truncate text-xs font-semibold tracking-widest text-cyan-100 uppercase">
              {title}
            </h2>
            {subtitle && (
              <p className="font-mono-hud truncate text-[10px] text-cyan-400/75">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            data-holo-interactive="true"
            data-holo-label={closeLabel}
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-cyan-500/30 bg-slate-900/60 text-cyan-300 hover:border-cyan-400 hover:bg-cyan-500/20"
            aria-label={closeLabel}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </header>

      {/* Body */}
      <div className="holo-scroll flex-1 overflow-y-auto p-3.5">{children}</div>
    </motion.section>
  )
}
