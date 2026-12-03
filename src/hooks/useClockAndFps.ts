import { useEffect, useState } from 'react'
import { useInteractionStore } from '../store/interactionStore'

export function useClockAndFps(): { timeString: string; dateString: string } {
  const [now, setNow] = useState(() => new Date())
  const setFps = useInteractionStore((s) => s.setFps)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date())
    }, 1000)

    let frames = 0
    let lastSample = performance.now()
    let rafId = 0

    const measureFps = (ts: number) => {
      frames += 1
      if (ts - lastSample >= 500) {
        const fps = Math.round((frames * 1000) / (ts - lastSample))
        setFps(fps)
        frames = 0
        lastSample = ts
      }
      rafId = requestAnimationFrame(measureFps)
    }

    rafId = requestAnimationFrame(measureFps)

    return () => {
      window.clearInterval(timer)
      cancelAnimationFrame(rafId)
    }
  }, [setFps])

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })

  const dateString = now.toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })

  return { timeString, dateString }
}
