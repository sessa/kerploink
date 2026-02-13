'use client'

import React, { useRef, useEffect, useCallback, useState } from 'react'
import type { GameState, Peg, Ball, V2, PegDef } from '@/engine/types'
import {
  W, H, BALL_RADIUS, LAUNCH_Y, LAUNCH_SPEED,
  BUCKET_W, BUCKET_H, BUCKET_SPEED,
  MAX_BALLS, TRAIL_LENGTH, CLEAR_DELAY, FADE_DURATION,
  STUCK_THRESHOLD, POINTS, PEG_RADIUS,
  PEG_HIT_COLORS, BG_COLOR, ACCENT_COLOR,
  SPINNER_W, SPINNER_H, PEG_RECT_W, PEG_RECT_H,
} from '@/engine/constants'
import {
  createPhysicsWorld, createPegBody, createBallBody, createSpinnerConstraint,
  launchBall, clampBallSpeed, stepPhysics,
  addBody, addConstraint, removeBody, onCollision, clearCollisionEvents,
  updateSpinners, nudgeBall, destroyPhysicsWorld,
} from '@/engine/physics'
import type { PhysicsWorld } from '@/engine/types'
import {
  spawnParticles, spawnRingBurst, spawnConfetti,
  updateParticles, spawnScorePopup, updateScorePopups,
  triggerShake, updateShake, createShake,
} from '@/engine/particles'
import { draw, setupCanvas } from '@/engine/renderer'
import { AudioEngine } from '@/engine/audio'
import { getLevelDef, getLevelName, TOTAL_LEVELS } from '@/engine/levels'

// ── Helpers ──────────────────────────────────────────────────────

function v2dist(a: V2, b: V2): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.sqrt(dx * dx + dy * dy)
}

// ── Build Pegs from level definition ─────────────────────────────

let pegIdCounter = 0

function buildPeg(def: PegDef, pw: PhysicsWorld): Peg {
  const body = createPegBody(def)
  addBody(pw, body)

  const peg: Peg = {
    id: pegIdCounter++,
    shape: def.shape,
    type: def.type,
    pos: { x: def.pos.x, y: def.pos.y },
    angle: def.angle || 0,
    width: def.width ?? PEG_RECT_W,
    height: def.height ?? PEG_RECT_H,
    radius: def.radius ?? PEG_RADIUS,
    hit: false,
    flash: 0,
    fadeOut: 0,
    points: POINTS[def.type] || 10,
    body,
    spinSpeed: def.spinSpeed,
  }

  // If spinner, add constraint + initial rotation
  if (def.shape === 'spinner') {
    const constraint = createSpinnerConstraint(body)
    addConstraint(pw, constraint)
    peg.width = def.width ?? SPINNER_W
    peg.height = def.height ?? SPINNER_H
  }

  return peg
}

// ── Create initial game state ────────────────────────────────────

function createInitialState(level: number, pw: PhysicsWorld): GameState {
  pegIdCounter = 0
  const levelDef = getLevelDef(level)
  const pegs = levelDef.pegs.map((def) => buildPeg(def, pw))
  const orangeTotal = pegs.filter((p) => p.type === 'orange').length
  const hs = typeof window !== 'undefined' ? Number(localStorage.getItem('kerploink_hs') || 0) : 0

  return {
    phase: 'aiming',
    ball: {
      pos: { x: W / 2, y: LAUNCH_Y },
      vel: { x: 0, y: 0 },
      radius: BALL_RADIUS,
      active: false,
      trail: [],
      body: null,
    },
    pegs,
    particles: [],
    scorePopups: [],
    bucket: { x: W / 2 - BUCKET_W / 2, width: BUCKET_W, dir: 1 },
    shake: createShake(),
    score: 0,
    highScore: hs,
    ballsLeft: MAX_BALLS,
    aimAngle: 0,
    orangeTotal,
    orangeHit: 0,
    lastHitPegIds: new Set(),
    clearTimer: 0,
    freeBall: false,
    feverMode: false,
    combo: 0,
    level,
    stuckFrames: 0,
    lastBallPos: { x: W / 2, y: LAUNCH_Y },
    frameCount: 0,
  }
}

// ═══════════════════════════════════════════════════════════════════
//  Game Component
// ═══════════════════════════════════════════════════════════════════

export function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<GameState | null>(null)
  const pwRef = useRef<PhysicsWorld | null>(null)
  const mouseRef = useRef<V2>({ x: W / 2, y: H / 2 })
  const rafRef = useRef<number>(0)
  const audioRef = useRef<AudioEngine | null>(null)
  const isTouchRef = useRef(false)
  const [, setTick] = useState(0)
  const [muted, setMuted] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('kerploink_muted') === '1'
    return false
  })
  const [trackIdx, setTrackIdx] = useState(0)

  // ── Audio lifecycle ──

  useEffect(() => {
    const audio = new AudioEngine()
    audioRef.current = audio
    audio.setMuted(muted)
    return () => { audio.destroy(); audioRef.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    audioRef.current?.setMuted(muted)
    localStorage.setItem('kerploink_muted', muted ? '1' : '0')
  }, [muted])

  const toggleMuted = useCallback(() => setMuted((m) => !m), [])
  const switchTrack = useCallback((dir: 1 | -1) => {
    const audio = audioRef.current
    if (!audio) return
    const wasPlaying = audio.musicPlaying
    audio.stopMusic()
    const next = (audio.currentTrack + dir + audio.getTrackCount()) % audio.getTrackCount()
    audio.currentTrack = next
    setTrackIdx(next)
    if (wasPlaying) audio.startMusic(next)
  }, [])

  // ── Collision handler (wired per level) ──

  const pegBodyMap = useRef<Map<number, Peg>>(new Map()) // Matter body id -> Peg

  const wireCollisions = useCallback((pw: PhysicsWorld, g: GameState) => {
    clearCollisionEvents(pw)
    // Rebuild body map
    pegBodyMap.current.clear()
    for (const peg of g.pegs) {
      if (peg.body) pegBodyMap.current.set(peg.body.id, peg)
    }

    onCollision(pw, (_ballBody, pegBody) => {
      const peg = pegBodyMap.current.get(pegBody.id)
      if (!peg || peg.hit || peg.fadeOut > 0) return

      peg.hit = true
      peg.flash = 15
      g.lastHitPegIds.add(peg.id)
      g.combo++

      // Score
      let pts = peg.points
      if (g.combo > 1) pts *= Math.min(g.combo, 10)
      if (g.feverMode) pts *= 10
      g.score += pts

      if (peg.type === 'orange') {
        g.orangeHit++
        if (g.orangeTotal - g.orangeHit <= 2 && !g.feverMode) {
          g.feverMode = true
          audioRef.current?.feverStart()
        }
      }

      // Particles
      const color = PEG_HIT_COLORS[peg.type]
      if (peg.shape === 'bumper') {
        spawnRingBurst(g.particles, peg.pos, color, 14, 3.5)
        triggerShake(g.shake, 4)
      } else {
        spawnParticles(g.particles, peg.pos, color, 8, 3)
      }
      spawnScorePopup(g.scorePopups, peg.pos, pts, color)

      // Sound
      audioRef.current?.pegHit(peg.shape, peg.type, g.combo - 1)

      // Green = extra ball
      if (peg.type === 'green') {
        g.ballsLeft = Math.min(g.ballsLeft + 1, MAX_BALLS + 5)
        spawnScorePopup(g.scorePopups, { x: peg.pos.x, y: peg.pos.y - 15 }, 0, '#6cffaa', 'EXTRA BALL!')
        audioRef.current?.extraBall()
      }
    })
  }, [])

  // ── Initialize / reset ──

  const initLevel = useCallback((level: number, keepScore = false) => {
    // Destroy old world if exists
    if (pwRef.current) destroyPhysicsWorld(pwRef.current)
    const pw = createPhysicsWorld()
    pwRef.current = pw

    const g = createInitialState(level, pw)
    if (keepScore && gameRef.current) {
      g.score = gameRef.current.score
      g.highScore = gameRef.current.highScore
      g.ballsLeft = gameRef.current.ballsLeft
    }
    gameRef.current = g
    wireCollisions(pw, g)
  }, [wireCollisions])

  // ── Shoot ──

  const shoot = useCallback(() => {
    const g = gameRef.current
    const pw = pwRef.current
    if (!g || !pw || g.phase !== 'aiming') return

    // Create ball body
    const ballBody = createBallBody(W / 2, LAUNCH_Y)
    addBody(pw, ballBody)
    launchBall(ballBody, g.aimAngle, LAUNCH_SPEED)

    g.ball = {
      pos: { x: W / 2, y: LAUNCH_Y },
      vel: { x: 0, y: 0 },
      radius: BALL_RADIUS,
      active: true,
      trail: [],
      body: ballBody,
    }
    g.phase = 'shooting'
    g.lastHitPegIds = new Set()
    g.combo = 0
    g.freeBall = false
    g.stuckFrames = 0
    g.lastBallPos = { x: W / 2, y: LAUNCH_Y }

    audioRef.current?.launch()
    if (!audioRef.current?.musicPlaying) audioRef.current?.startMusic()
  }, [])

  // ── Update loop ──

  const update = useCallback((g: GameState, pw: PhysicsWorld) => {
    g.frameCount++

    // Bucket movement
    g.bucket.x += BUCKET_SPEED * g.bucket.dir
    if (g.bucket.x + g.bucket.width > W) { g.bucket.x = W - g.bucket.width; g.bucket.dir = -1 }
    if (g.bucket.x < 0) { g.bucket.x = 0; g.bucket.dir = 1 }

    // ── Aiming ──
    if (g.phase === 'aiming') {
      const dx = mouseRef.current.x - W / 2
      const dy = mouseRef.current.y - LAUNCH_Y
      g.aimAngle = Math.atan2(dx, dy)
      g.aimAngle = Math.max(-1.5, Math.min(1.5, g.aimAngle))
      g.ball.pos = { x: W / 2, y: LAUNCH_Y }
      g.ball.active = false
      g.ball.trail = []
    }

    // ── Shooting ──
    if (g.phase === 'shooting' && g.ball.active && g.ball.body) {
      // Step physics
      stepPhysics(pw)
      updateSpinners(g.pegs)
      clampBallSpeed(g.ball.body)

      // Sync ball pos from physics
      g.ball.pos = { x: g.ball.body.position.x, y: g.ball.body.position.y }
      g.ball.vel = { x: g.ball.body.velocity.x, y: g.ball.body.velocity.y }

      // Trail
      g.ball.trail.push({ ...g.ball.pos })
      if (g.ball.trail.length > TRAIL_LENGTH) g.ball.trail.shift()

      // Stuck detection
      const movedDist = v2dist(g.ball.pos, g.lastBallPos)
      g.lastBallPos = { ...g.ball.pos }
      if (movedDist < 0.4) {
        g.stuckFrames++
      } else {
        g.stuckFrames = 0
      }

      if (g.stuckFrames >= STUCK_THRESHOLD) {
        // Remove nearby pegs and nudge
        for (const peg of g.pegs) {
          if (peg.fadeOut > 0) continue
          if (v2dist(g.ball.pos, peg.pos) < BALL_RADIUS + peg.radius + 5) {
            if (!peg.hit) {
              peg.hit = true
              g.lastHitPegIds.add(peg.id)
              g.combo++
              let pts = peg.points
              if (g.combo > 1) pts *= Math.min(g.combo, 10)
              g.score += pts
              if (peg.type === 'orange') g.orangeHit++
              if (peg.type === 'green') g.ballsLeft = Math.min(g.ballsLeft + 1, MAX_BALLS + 5)
            }
            peg.fadeOut = 12
            spawnParticles(g.particles, peg.pos, PEG_HIT_COLORS[peg.type], 5, 2)
          }
        }
        nudgeBall(g.ball.body)
        g.stuckFrames = 0
      }

      // Bucket catch
      const bucketTop = H - BUCKET_H - 6
      if (
        g.ball.pos.y + BALL_RADIUS >= bucketTop &&
        g.ball.pos.y - BALL_RADIUS <= bucketTop + BUCKET_H &&
        g.ball.pos.x >= g.bucket.x &&
        g.ball.pos.x <= g.bucket.x + g.bucket.width
      ) {
        g.freeBall = true
        g.ball.active = false
        spawnParticles(g.particles, g.ball.pos, ACCENT_COLOR, 18, 4)
        audioRef.current?.bucketCatch()
        if (g.ball.body) { removeBody(pw, g.ball.body); g.ball.body = null }
      }

      // Ball fell off bottom
      if (g.ball.pos.y > H + 30) {
        g.ball.active = false
        if (!g.freeBall) audioRef.current?.ballLost()
        if (g.ball.body) { removeBody(pw, g.ball.body); g.ball.body = null }
      }

      // Ball done?
      if (!g.ball.active) {
        g.phase = 'clearing'
        g.clearTimer = CLEAR_DELAY
      }
    }

    // ── Clearing ──
    if (g.phase === 'clearing') {
      g.clearTimer--
      if (g.clearTimer === 0) {
        for (const peg of g.pegs) {
          if (peg.hit && g.lastHitPegIds.has(peg.id)) {
            peg.fadeOut = FADE_DURATION
          }
        }
      }

      if (g.clearTimer <= 0) {
        let anyFading = false
        for (const peg of g.pegs) {
          if (peg.fadeOut > 0) {
            peg.fadeOut--
            anyFading = true
          }
        }

        if (!anyFading) {
          // Remove faded pegs
          for (const peg of g.pegs) {
            if (peg.hit && peg.fadeOut <= 0 && peg.body) {
              removeBody(pw, peg.body)
              peg.body = null
            }
          }
          g.pegs = g.pegs.filter((p) => !(p.hit && p.fadeOut <= 0))

          // Update body map
          pegBodyMap.current.clear()
          for (const peg of g.pegs) {
            if (peg.body) pegBodyMap.current.set(peg.body.id, peg)
          }

          g.lastHitPegIds = new Set()
          g.combo = 0

          if (g.freeBall) {
            g.freeBall = false
          } else {
            g.ballsLeft--
          }

          // Check win
          const orangeLeft = g.pegs.filter((p) => p.type === 'orange' && !p.hit).length
          if (orangeLeft === 0) {
            g.phase = 'win'
            g.score += g.ballsLeft * 10000
            if (g.score > g.highScore) {
              g.highScore = g.score
              localStorage.setItem('kerploink_hs', String(g.score))
            }
            spawnConfetti(g.particles, { x: W / 2, y: H / 2 }, 50)
            audioRef.current?.win()
            audioRef.current?.stopMusic()
          } else if (g.ballsLeft <= 0) {
            g.phase = 'gameover'
            if (g.score > g.highScore) {
              g.highScore = g.score
              localStorage.setItem('kerploink_hs', String(g.score))
            }
            audioRef.current?.gameOver()
            audioRef.current?.stopMusic()
          } else {
            g.phase = 'aiming'
          }
        }
      }
    }

    // Particles + popups + shake
    updateParticles(g.particles)
    updateScorePopups(g.scorePopups)
    updateShake(g.shake)

    // Flash timers
    for (const peg of g.pegs) {
      if (peg.flash > 0) peg.flash--
    }
  }, [])

  // ── Handle end phase ──

  const handleEndPhase = useCallback(() => {
    const g = gameRef.current
    if (!g) return
    if (g.phase === 'win') {
      const nextLevel = (g.level + 1) % TOTAL_LEVELS
      initLevel(nextLevel, true)
      audioRef.current?.stopMusic()
      audioRef.current?.nextTrack()
      setTrackIdx(audioRef.current?.getTrackIndex() ?? 0)
    } else if (g.phase === 'gameover') {
      initLevel(0, false)
      audioRef.current?.stopMusic()
      audioRef.current?.nextTrack()
      setTrackIdx(audioRef.current?.getTrackIndex() ?? 0)
    }
  }, [initLevel])

  // ── Input handlers ──

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const getCanvasPos = (e: MouseEvent | TouchEvent): V2 => {
      const rect = canvas.getBoundingClientRect()
      const scaleX = W / rect.width
      const scaleY = H / rect.height
      if ('touches' in e && e.touches.length > 0) {
        return { x: (e.touches[0].clientX - rect.left) * scaleX, y: (e.touches[0].clientY - rect.top) * scaleY }
      }
      if ('clientX' in e) {
        return { x: ((e as MouseEvent).clientX - rect.left) * scaleX, y: ((e as MouseEvent).clientY - rect.top) * scaleY }
      }
      return { x: W / 2, y: H / 2 }
    }

    const onMouseMove = (e: MouseEvent) => { mouseRef.current = getCanvasPos(e) }
    const onTouchMove = (e: TouchEvent) => { e.preventDefault(); mouseRef.current = getCanvasPos(e) }

    const onClick = (e: MouseEvent) => {
      mouseRef.current = getCanvasPos(e)
      const g = gameRef.current
      if (!g) return
      if (g.phase === 'gameover' || g.phase === 'win') { handleEndPhase(); return }
      shoot()
    }

    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault()
      isTouchRef.current = true
      mouseRef.current = getCanvasPos(e)
      const g = gameRef.current
      if (!g) return
      if (g.phase === 'gameover' || g.phase === 'win') { handleEndPhase(); return }

      // Check launch button
      const pos = mouseRef.current
      const btnW = 96, btnH = 34
      const btnX = W / 2 - btnW / 2, btnY = H - 52
      if (g.phase === 'aiming' && pos.x >= btnX && pos.x <= btnX + btnW && pos.y >= btnY && pos.y <= btnY + btnH) {
        shoot()
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const g = gameRef.current
      if (!g) return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (g.phase === 'gameover' || g.phase === 'win') { handleEndPhase() }
        else { shoot() }
      }
      if (e.key === 'm' || e.key === 'M') toggleMuted()
      if (e.key === ',' || e.key === '<') switchTrack(-1)
      if (e.key === '.' || e.key === '>') switchTrack(1)
      if (e.key === 'ArrowLeft') g.aimAngle = Math.max(g.aimAngle - 0.05, -1.5)
      if (e.key === 'ArrowRight') g.aimAngle = Math.min(g.aimAngle + 0.05, 1.5)
    }

    canvas.addEventListener('mousemove', onMouseMove)
    canvas.addEventListener('click', onClick)
    canvas.addEventListener('touchmove', onTouchMove, { passive: false })
    canvas.addEventListener('touchstart', onTouchStart, { passive: false })
    window.addEventListener('keydown', onKeyDown)

    return () => {
      canvas.removeEventListener('mousemove', onMouseMove)
      canvas.removeEventListener('click', onClick)
      canvas.removeEventListener('touchmove', onTouchMove)
      canvas.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [shoot, handleEndPhase, toggleMuted, switchTrack])

  // ── Init game ──

  useEffect(() => {
    initLevel(0, false)
    return () => {
      if (pwRef.current) destroyPhysicsWorld(pwRef.current)
    }
  }, [initLevel])

  // ── Game loop ──

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    setupCanvas(canvas)

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const loop = () => {
      const g = gameRef.current
      const pw = pwRef.current
      if (g && pw) {
        update(g, pw)
        const levelName = getLevelName(g.level)
        draw(
          ctx, g,
          mouseRef.current.x, mouseRef.current.y,
          muted,
          audioRef.current?.getTrackName() ?? '',
          levelName,
          TOTAL_LEVELS,
          isTouchRef.current,
        )
      }
      setTick((t) => t + 1)
      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [update, muted])

  // ── Resize canvas to container ──

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const observer = new ResizeObserver(() => {
      const cw = container.clientWidth
      const ch = container.clientHeight
      const aspect = W / H
      let w: number, h: number
      if (cw / ch > aspect) { h = ch; w = h * aspect } else { w = cw; h = w / aspect }
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  // ── Render ──

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center w-full h-full overflow-hidden"
      style={{ background: BG_COLOR }}
    >
      <canvas
        ref={canvasRef}
        className="cursor-crosshair"
        style={{ imageRendering: 'auto', maxWidth: '100%', maxHeight: '100%' }}
        tabIndex={0}
      />
      {/* Music controls pill */}
      <div
        className="absolute flex items-center gap-1.5 rounded-full px-2 py-1"
        style={{
          bottom: 8, right: 8,
          background: 'rgba(0,0,0,0.6)',
          border: `1px solid ${ACCENT_COLOR}18`,
          backdropFilter: 'blur(8px)',
          zIndex: 10,
        }}
      >
        <button
          onClick={(e) => { e.stopPropagation(); switchTrack(-1) }}
          className="flex items-center justify-center transition-opacity hover:opacity-80 active:scale-90"
          style={{ width: 18, height: 18, background: 'none', border: 'none', color: '#e8e8ec', cursor: 'pointer', padding: 0, opacity: 0.6 }}
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" /></svg>
        </button>
        <span
          className="select-none text-center"
          style={{ color: '#e8e8eccc', fontSize: 11, fontFamily: 'monospace', minWidth: 80, letterSpacing: '0.02em' }}
        >
          {audioRef.current?.getAllTrackNames()[trackIdx] ?? 'Crystal Falls'}
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); switchTrack(1) }}
          className="flex items-center justify-center transition-opacity hover:opacity-80 active:scale-90"
          style={{ width: 18, height: 18, background: 'none', border: 'none', color: '#e8e8ec', cursor: 'pointer', padding: 0, opacity: 0.6 }}
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" /></svg>
        </button>
        <div style={{ width: 1, height: 14, background: '#e8e8ec22', margin: '0 2px' }} />
        <button
          onClick={(e) => { e.stopPropagation(); toggleMuted() }}
          className="flex items-center justify-center transition-opacity hover:opacity-80 active:scale-90"
          style={{ width: 18, height: 18, background: 'none', border: 'none', color: muted ? '#e8e8ec44' : '#e8e8ec', cursor: 'pointer', padding: 0, opacity: muted ? 0.4 : 0.7 }}
        >
          {muted ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          )}
        </button>
      </div>
    </div>
  )
}
