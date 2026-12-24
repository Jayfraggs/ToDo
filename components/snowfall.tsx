'use client'

import { useEffect, useState } from 'react'

type Flake = {
  x: number
  y: number
  radius: number
  speedY: number
  speedX: number
  swayPhase: number
  swayAmp: number
  opacity: number
}

const STORAGE_KEY = 'snowEnabled'
const SNOW_EVENT = 'todo-snow-change'

export function readSnowPreference(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'false') return false
    if (stored === 'true') return true
  } catch {
    // Ignore storage access errors
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function setSnowPreference(enabled: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled))
  } catch {
    // Ignore storage access errors
  }
  window.dispatchEvent(new CustomEvent(SNOW_EVENT, { detail: enabled }))
}

export default function Snowfall() {
  const [enabled, setEnabled] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setEnabled(readSnowPreference())
    setMounted(true)

    const onSnowChange = (e: Event) => {
      const custom = e as CustomEvent<boolean>
      setEnabled(Boolean(custom.detail))
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setEnabled(readSnowPreference())
      }
    }

    window.addEventListener(SNOW_EVENT, onSnowChange)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(SNOW_EVENT, onSnowChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    if (!mounted || !enabled) return

    const canvas = document.getElementById('christmas-snowfall-canvas') as HTMLCanvasElement | null
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let frameId = 0

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    // Scale density cleanly to viewport size for a fuller, sleek snowfall
    const count = Math.min(Math.max(Math.floor((width * height) / 9000), 75), 185)
    const createFlake = (randomY: boolean): Flake => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10 - Math.random() * 40,
      radius: 1.3 + Math.random() * 3.0,
      speedY: 0.5 + Math.random() * 1.25,
      speedX: (Math.random() - 0.5) * 0.38,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.35 + Math.random() * 0.75,
      opacity: 0.4 + Math.random() * 0.55,
    })

    const flakes: Flake[] = Array.from({ length: count }, () => createFlake(true))

    const render = () => {
      const isDark = document.documentElement.classList.contains('dark')
      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.swayPhase += 0.012
        f.y += f.speedY
        f.x += f.speedX + Math.sin(f.swayPhase) * f.swayAmp * 0.5

        if (f.y > height + 10) {
          f.y = -10
          f.x = Math.random() * width
        }
        if (f.x > width + 10) f.x = -10
        if (f.x < -10) f.x = width + 10

        ctx.beginPath()
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2)
        if (isDark) {
          ctx.fillStyle = `rgba(235, 245, 255, ${f.opacity})`
        } else {
          // Subtle icy-slate tint on light backgrounds so snow stays clearly visible
          ctx.fillStyle = `rgba(148, 178, 200, ${f.opacity * 0.75})`
        }
        ctx.fill()
      }

      frameId = window.requestAnimationFrame(render)
    }

    frameId = window.requestAnimationFrame(render)
    window.addEventListener('resize', resize)

    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('resize', resize)
    }
  }, [mounted, enabled])

  if (!mounted || !enabled) return null

  return (
    <canvas
      id="christmas-snowfall-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40"
    />
  )
}
