// ═══════════════════════════════════════════════════════════════════
//  Particle System + Screen Shake
// ═══════════════════════════════════════════════════════════════════

import type { Particle, ScorePopup, ScreenShake, V2 } from './types'

// ── Spawn particles at a point ───────────────────────────────────

export function spawnParticles(
  particles: Particle[],
  pos: V2,
  color: string,
  count: number,
  speed: number = 2.5,
  shape: Particle['shape'] = 'circle',
): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const spd = Math.random() * speed + 0.3
    particles.push({
      pos: { x: pos.x, y: pos.y },
      vel: { x: Math.cos(angle) * spd, y: Math.sin(angle) * spd },
      life: 25 + Math.random() * 25,
      maxLife: 50,
      color,
      size: 1.5 + Math.random() * 3,
      shape,
    })
  }
}

// ── Spawn a ring burst (for bumper hits) ─────────────────────────

export function spawnRingBurst(
  particles: Particle[],
  pos: V2,
  color: string,
  count: number = 16,
  radius: number = 3,
): void {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2
    particles.push({
      pos: { x: pos.x, y: pos.y },
      vel: { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius },
      life: 18 + Math.random() * 12,
      maxLife: 30,
      color,
      size: 2 + Math.random() * 1.5,
      shape: 'circle',
    })
  }
}

// ── Spawn confetti (for win screen) ──────────────────────────────

export function spawnConfetti(
  particles: Particle[],
  pos: V2,
  count: number = 40,
): void {
  const colors = ['#6c9fff', '#ff7a5c', '#ffcc44', '#6cffaa', '#c49cff', '#ff6cb5']
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const spd = Math.random() * 5 + 2
    particles.push({
      pos: { x: pos.x, y: pos.y },
      vel: { x: Math.cos(angle) * spd, y: Math.sin(angle) * spd - 3 },
      life: 60 + Math.random() * 40,
      maxLife: 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 2 + Math.random() * 4,
      shape: Math.random() > 0.5 ? 'square' : 'circle',
    })
  }
}

// ── Update particles ─────────────────────────────────────────────

export function updateParticles(particles: Particle[]): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.pos.x += p.vel.x
    p.pos.y += p.vel.y
    p.vel.y += 0.04  // slight gravity
    p.vel.x *= 0.99  // air resistance
    p.vel.y *= 0.99
    p.life--
    if (p.life <= 0) {
      particles.splice(i, 1)
    }
  }
}

// ── Score popups ─────────────────────────────────────────────────

export function spawnScorePopup(
  popups: ScorePopup[],
  pos: V2,
  value: number,
  color: string,
  text?: string,
): void {
  popups.push({
    pos: { x: pos.x, y: pos.y },
    value,
    life: 55,
    maxLife: 55,
    color,
    text,
  })
}

export function updateScorePopups(popups: ScorePopup[]): void {
  for (let i = popups.length - 1; i >= 0; i--) {
    const sp = popups[i]
    // Ease out movement
    const t = sp.life / sp.maxLife
    sp.pos.y -= 0.6 + (1 - t) * 0.3
    sp.life--
    if (sp.life <= 0) {
      popups.splice(i, 1)
    }
  }
}

// ── Screen shake ─────────────────────────────────────────────────

export function triggerShake(shake: ScreenShake, intensity: number): void {
  shake.intensity = Math.max(shake.intensity, intensity)
  shake.decay = 0.88
}

export function updateShake(shake: ScreenShake): void {
  if (shake.intensity > 0.1) {
    shake.offsetX = (Math.random() - 0.5) * shake.intensity * 2
    shake.offsetY = (Math.random() - 0.5) * shake.intensity * 2
    shake.intensity *= shake.decay
  } else {
    shake.intensity = 0
    shake.offsetX = 0
    shake.offsetY = 0
  }
}

export function createShake(): ScreenShake {
  return { intensity: 0, decay: 0.88, offsetX: 0, offsetY: 0 }
}
