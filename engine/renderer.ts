// ═══════════════════════════════════════════════════════════════════
//  Canvas Renderer — All drawing logic
// ═══════════════════════════════════════════════════════════════════

import type { GameState, Peg, Particle, ScorePopup, ScreenShake } from './types'
import {
  W, H, BALL_RADIUS, LAUNCH_Y, BUCKET_H,
  BG_COLOR, FG_COLOR, ACCENT_COLOR,
  PEG_COLORS, PEG_HIT_COLORS, PEG_GLOW_COLORS,
  HUD_HEIGHT, HUD_MARGIN,
} from './constants'

// ── Utility ──────────────────────────────────────────────────────

function drawRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawGlassPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 8, opacity = 0.55) {
  drawRoundRect(ctx, x, y, w, h, r)
  ctx.fillStyle = `rgba(0,0,0,${opacity})`
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'
  ctx.lineWidth = 1
  ctx.stroke()
}

// ── Shape Drawing ────────────────────────────────────────────────

function drawPegShape(ctx: CanvasRenderingContext2D, peg: Peg, color: string) {
  ctx.save()
  ctx.translate(peg.pos.x, peg.pos.y)

  // Use the physics body angle for rotation
  const angle = peg.body ? peg.body.angle : peg.angle
  ctx.rotate(angle)

  switch (peg.shape) {
    case 'circle':
    case 'bumper': {
      const r = peg.shape === 'bumper' ? peg.radius * 1.2 : peg.radius
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()

      // Inner highlight
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 0, 0, 0, r)
      grad.addColorStop(0, 'rgba(255,255,255,0.35)')
      grad.addColorStop(1, 'transparent')
      ctx.fillStyle = grad
      ctx.fill()

      // Outline
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = 0.5
      ctx.stroke()

      // Bumper ring
      if (peg.shape === 'bumper') {
        ctx.beginPath()
        ctx.arc(0, 0, r + 2, 0, Math.PI * 2)
        ctx.strokeStyle = `${color}88`
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
      break
    }

    case 'triangle': {
      const r = peg.radius * 1.3
      ctx.beginPath()
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2
        const px = Math.cos(a) * r
        const py = Math.sin(a) * r
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()

      // Inner highlight
      const grad = ctx.createRadialGradient(0, -r * 0.2, 0, 0, 0, r)
      grad.addColorStop(0, 'rgba(255,255,255,0.3)')
      grad.addColorStop(1, 'transparent')
      ctx.fillStyle = grad
      ctx.fill()

      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = 0.5
      ctx.stroke()
      break
    }

    case 'rectangle': {
      const hw = peg.width / 2
      const hh = peg.height / 2
      const cornerR = Math.min(2, hh * 0.4)

      drawRoundRect(ctx, -hw, -hh, peg.width, peg.height, cornerR)
      ctx.fillStyle = color
      ctx.fill()

      // Gradient highlight
      const grad = ctx.createLinearGradient(-hw, -hh, -hw, hh)
      grad.addColorStop(0, 'rgba(255,255,255,0.2)')
      grad.addColorStop(1, 'transparent')
      ctx.fillStyle = grad
      ctx.fill()

      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = 0.5
      ctx.stroke()
      break
    }

    case 'hexagon': {
      const r = peg.radius * 1.1
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6
        const px = Math.cos(a) * r
        const py = Math.sin(a) * r
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()

      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 0, 0, 0, r)
      grad.addColorStop(0, 'rgba(255,255,255,0.3)')
      grad.addColorStop(1, 'transparent')
      ctx.fillStyle = grad
      ctx.fill()

      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = 0.5
      ctx.stroke()
      break
    }

    case 'spinner': {
      const hw = peg.width / 2
      const hh = peg.height / 2
      const cornerR = Math.min(3, hh)

      drawRoundRect(ctx, -hw, -hh, peg.width, peg.height, cornerR)
      ctx.fillStyle = color
      ctx.fill()

      // Center pivot dot
      ctx.beginPath()
      ctx.arc(0, 0, 3, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.fill()

      // Ends
      ctx.beginPath()
      ctx.arc(-hw + 3, 0, 2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.2)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(hw - 3, 0, 2, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = 'rgba(255,255,255,0.1)'
      ctx.lineWidth = 0.5
      drawRoundRect(ctx, -hw, -hh, peg.width, peg.height, cornerR)
      ctx.stroke()
      break
    }
  }

  ctx.restore()
}

// ── Main Draw Function ───────────────────────────────────────────

export function draw(
  ctx: CanvasRenderingContext2D,
  g: GameState,
  mouseX: number,
  mouseY: number,
  isMuted: boolean,
  trackName: string,
  levelName: string,
  totalLevels: number,
  isTouch: boolean,
) {
  const dpr = window.devicePixelRatio || 1
  ctx.save()
  ctx.scale(dpr, dpr)

  // Apply screen shake
  if (g.shake.intensity > 0) {
    ctx.translate(g.shake.offsetX, g.shake.offsetY)
  }

  const now = Date.now()

  // ── Background ──
  ctx.fillStyle = BG_COLOR
  ctx.fillRect(-10, -10, W + 20, H + 20)

  // Radial ambient glow
  const bgGlow = ctx.createRadialGradient(W / 2, H * 0.38, 0, W / 2, H * 0.38, W * 0.85)
  bgGlow.addColorStop(0, 'rgba(108, 159, 255, 0.04)')
  bgGlow.addColorStop(0.5, 'rgba(108, 159, 255, 0.015)')
  bgGlow.addColorStop(1, 'transparent')
  ctx.fillStyle = bgGlow
  ctx.fillRect(0, 0, W, H)

  // Subtle dot grid
  ctx.fillStyle = 'rgba(255,255,255,0.012)'
  for (let x = 15; x < W; x += 32) {
    for (let y = HUD_HEIGHT + 20; y < H - 25; y += 32) {
      ctx.beginPath()
      ctx.arc(x, y, 0.8, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // ── Pegs ──
  for (const peg of g.pegs) {
    const alpha = peg.fadeOut > 0 ? peg.fadeOut / 25 : 1
    if (alpha <= 0) continue

    // Sync position from physics body
    if (peg.body) {
      peg.pos.x = peg.body.position.x
      peg.pos.y = peg.body.position.y
    }

    ctx.globalAlpha = alpha

    // Glow for hit pegs
    if (peg.hit || peg.flash > 0) {
      const glowR = peg.radius * 3.5
      const grad = ctx.createRadialGradient(peg.pos.x, peg.pos.y, peg.radius * 0.4, peg.pos.x, peg.pos.y, glowR)
      grad.addColorStop(0, PEG_GLOW_COLORS[peg.type])
      grad.addColorStop(1, 'transparent')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(peg.pos.x, peg.pos.y, glowR, 0, Math.PI * 2)
      ctx.fill()
    }

    // Peg body with flash brightness
    const color = peg.hit ? PEG_HIT_COLORS[peg.type] : PEG_COLORS[peg.type]
    drawPegShape(ctx, peg, color)

    // Flash white overlay
    if (peg.flash > 0) {
      ctx.globalAlpha = alpha * (peg.flash / 15) * 0.4
      drawPegShape(ctx, peg, '#ffffff')
    }

    ctx.globalAlpha = 1
  }

  // ── Ball trail ──
  if (g.ball.active && g.ball.trail.length > 1) {
    for (let i = 1; i < g.ball.trail.length; i++) {
      const t = i / g.ball.trail.length
      ctx.beginPath()
      ctx.arc(g.ball.trail[i].x, g.ball.trail[i].y, BALL_RADIUS * t * 0.65, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(108, 159, 255, ${t * 0.25})`
      ctx.fill()
    }
  }

  // ── Ball ──
  const showBall = g.ball.active || g.phase === 'aiming'
  if (showBall) {
    let bx: number, by: number
    if (g.ball.body && g.ball.active) {
      bx = g.ball.body.position.x
      by = g.ball.body.position.y
    } else {
      bx = g.ball.pos.x
      by = g.ball.pos.y
    }

    // Ball outer glow
    const ballGlow = ctx.createRadialGradient(bx, by, 0, bx, by, BALL_RADIUS * 3.5)
    ballGlow.addColorStop(0, 'rgba(108, 159, 255, 0.25)')
    ballGlow.addColorStop(1, 'transparent')
    ctx.fillStyle = ballGlow
    ctx.beginPath()
    ctx.arc(bx, by, BALL_RADIUS * 3.5, 0, Math.PI * 2)
    ctx.fill()

    // Ball body
    const ballGrad = ctx.createRadialGradient(bx - BALL_RADIUS * 0.3, by - BALL_RADIUS * 0.3, 0, bx, by, BALL_RADIUS)
    ballGrad.addColorStop(0, '#ffffff')
    ballGrad.addColorStop(1, ACCENT_COLOR)
    ctx.fillStyle = ballGrad
    ctx.beginPath()
    ctx.arc(bx, by, BALL_RADIUS, 0, Math.PI * 2)
    ctx.fill()

    // Specular highlight
    ctx.beginPath()
    ctx.arc(bx - BALL_RADIUS * 0.2, by - BALL_RADIUS * 0.2, BALL_RADIUS * 0.35, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.fill()
  }

  // ── Launcher ──
  if (g.phase === 'aiming') {
    const cx = W / 2
    const cy = LAUNCH_Y

    // Base ring
    ctx.beginPath()
    ctx.arc(cx, cy, 11, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(18, 20, 28, 0.85)'
    ctx.fill()
    ctx.strokeStyle = `${ACCENT_COLOR}55`
    ctx.lineWidth = 1.5
    ctx.stroke()

    // Inner accent dot
    ctx.beginPath()
    ctx.arc(cx, cy, 3, 0, Math.PI * 2)
    ctx.fillStyle = ACCENT_COLOR
    ctx.fill()

    // Trajectory
    const dirX = Math.sin(g.aimAngle)
    const dirY = Math.cos(g.aimAngle)
    const pts: { x: number; y: number }[] = [{ x: cx, y: cy }]
    let px = cx, py = cy
    let pvx = dirX * 9, pvy = dirY * 9
    let totalLen = 0

    for (let i = 0; i < 70; i++) {
      pvy += 0.18
      const nx = px + pvx
      const ny = py + pvy
      const segLen = Math.sqrt((nx - px) ** 2 + (ny - py) ** 2)
      totalLen += segLen
      if (totalLen > 130) break
      px = nx
      py = ny
      if (px < 0 || px > W || py > H) break
      pts.push({ x: px, y: py })
    }

    if (pts.length > 2) {
      ctx.lineCap = 'round'
      for (let i = 1; i < pts.length; i++) {
        const t = 1 - i / pts.length
        ctx.beginPath()
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y)
        ctx.lineTo(pts[i].x, pts[i].y)
        const alpha = Math.round(t * 0.35 * 255).toString(16).padStart(2, '0')
        ctx.strokeStyle = `${ACCENT_COLOR}${alpha}`
        ctx.lineWidth = 1.5 * t + 0.5
        ctx.stroke()
      }
    }
  }

  // ── Bucket ──
  const bucketY = H - BUCKET_H - 6
  const bkX = g.bucket.x
  const bkW = g.bucket.width

  // Bucket glow
  const bucketAura = ctx.createRadialGradient(bkX + bkW / 2, bucketY + BUCKET_H, 0, bkX + bkW / 2, bucketY + BUCKET_H, bkW * 0.6)
  bucketAura.addColorStop(0, 'rgba(108, 159, 255, 0.12)')
  bucketAura.addColorStop(1, 'transparent')
  ctx.fillStyle = bucketAura
  ctx.fillRect(bkX - 10, bucketY - 5, bkW + 20, BUCKET_H + 15)

  // Bucket body
  drawRoundRect(ctx, bkX, bucketY, bkW, BUCKET_H, 4)
  const bucketGrad = ctx.createLinearGradient(bkX, bucketY, bkX, bucketY + BUCKET_H)
  bucketGrad.addColorStop(0, `${ACCENT_COLOR}aa`)
  bucketGrad.addColorStop(1, `${ACCENT_COLOR}44`)
  ctx.fillStyle = bucketGrad
  ctx.fill()
  ctx.strokeStyle = `${ACCENT_COLOR}88`
  ctx.lineWidth = 1
  ctx.stroke()

  // Bucket label
  ctx.font = 'bold 7px monospace'
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  ctx.fillText('FREE BALL', bkX + bkW / 2, bucketY + BUCKET_H - 3.5)
  ctx.fillStyle = '#fff'
  ctx.fillText('FREE BALL', bkX + bkW / 2, bucketY + BUCKET_H - 4)

  // ── Particles ──
  for (const p of g.particles) {
    const t = p.life / p.maxLife
    ctx.globalAlpha = t
    ctx.fillStyle = p.color

    if (p.shape === 'square') {
      const s = p.size * t
      ctx.fillRect(p.pos.x - s / 2, p.pos.y - s / 2, s, s)
    } else {
      ctx.beginPath()
      ctx.arc(p.pos.x, p.pos.y, p.size * t, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1

  // ── Score Popups ──
  for (const sp of g.scorePopups) {
    const t = sp.life / sp.maxLife
    ctx.globalAlpha = t
    const sz = 11 + (1 - t) * 5
    ctx.font = `bold ${sz}px monospace`
    ctx.textAlign = 'center'

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    const displayText = sp.text || (sp.value > 0 ? `+${sp.value}` : '')
    ctx.fillText(displayText, sp.pos.x + 1, sp.pos.y + 1)

    // Colored text
    ctx.fillStyle = sp.color
    ctx.fillText(displayText, sp.pos.x, sp.pos.y)
  }
  ctx.globalAlpha = 1

  // ── HUD ──
  drawHUD(ctx, g, isMuted, trackName, levelName, totalLevels, now)

  // ── Fever Mode Banner ──
  if (g.feverMode && g.phase !== 'gameover' && g.phase !== 'win') {
    const pulse = Math.sin(now / 150) * 0.3 + 0.7
    const bannerY = HUD_HEIGHT + 10
    ctx.globalAlpha = pulse
    const feverGrad = ctx.createLinearGradient(W / 2 - 80, bannerY, W / 2 + 80, bannerY)
    feverGrad.addColorStop(0, 'transparent')
    feverGrad.addColorStop(0.2, 'rgba(255,60,60,0.22)')
    feverGrad.addColorStop(0.5, 'rgba(255,60,60,0.3)')
    feverGrad.addColorStop(0.8, 'rgba(255,60,60,0.22)')
    feverGrad.addColorStop(1, 'transparent')
    ctx.fillStyle = feverGrad
    ctx.fillRect(W / 2 - 80, bannerY - 10, 160, 20)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ff4444'
    ctx.font = 'bold 12px monospace'
    ctx.fillText('FEVER MODE', W / 2, bannerY + 3)
    ctx.globalAlpha = 1
  }

  // ── Combo Badge ──
  if (g.combo > 2 && g.phase === 'shooting') {
    const comboY = HUD_HEIGHT + (g.feverMode ? 28 : 10)
    const comboText = `${g.combo}x COMBO`
    ctx.font = 'bold 10px monospace'
    const tw = ctx.measureText(comboText).width
    const pillW = tw + 14
    const pillH = 16
    const pillX = W / 2 - pillW / 2
    const pillY = comboY - 10

    drawRoundRect(ctx, pillX, pillY, pillW, pillH, 8)
    ctx.fillStyle = `${ACCENT_COLOR}28`
    ctx.fill()
    ctx.strokeStyle = `${ACCENT_COLOR}55`
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = ACCENT_COLOR
    ctx.fillText(comboText, W / 2, comboY)
  }

  // ── Touch launch button ──
  if (isTouch && g.phase === 'aiming') {
    const btnW = 96
    const btnH = 34
    const btnX = W / 2 - btnW / 2
    const btnY = H - 52

    drawRoundRect(ctx, btnX, btnY, btnW, btnH, 8)
    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH)
    btnGrad.addColorStop(0, `${ACCENT_COLOR}cc`)
    btnGrad.addColorStop(1, `${ACCENT_COLOR}77`)
    ctx.fillStyle = btnGrad
    ctx.fill()
    ctx.strokeStyle = ACCENT_COLOR
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.fillStyle = BG_COLOR
    ctx.font = 'bold 12px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('LAUNCH', btnX + btnW / 2, btnY + btnH / 2 + 4)
  }

  // ── Game Over / Win Overlay ──
  if (g.phase === 'gameover' || g.phase === 'win') {
    drawEndScreen(ctx, g, now)
  }

  ctx.restore()
}

// ── HUD Panel ────────────────────────────────────────────────────

function drawHUD(
  ctx: CanvasRenderingContext2D,
  g: GameState,
  _isMuted: boolean,
  _trackName: string,
  levelName: string,
  _totalLevels: number,
  _now: number,
) {
  const hx = HUD_MARGIN
  const hy = HUD_MARGIN
  const hw = W - HUD_MARGIN * 2
  const hh = HUD_HEIGHT

  // Glass panel
  drawGlassPanel(ctx, hx, hy, hw, hh, 10, 0.5)

  // Top highlight
  const hudGlow = ctx.createLinearGradient(hx, hy, hx, hy + hh)
  hudGlow.addColorStop(0, 'rgba(255,255,255,0.025)')
  hudGlow.addColorStop(1, 'transparent')
  drawRoundRect(ctx, hx, hy, hw, hh, 10)
  ctx.fillStyle = hudGlow
  ctx.fill()

  // Score
  ctx.textAlign = 'left'
  ctx.fillStyle = FG_COLOR
  ctx.font = 'bold 22px monospace'
  ctx.fillText(g.score.toLocaleString(), hx + 12, hy + 28)

  // Score label
  ctx.font = 'bold 8px monospace'
  ctx.fillStyle = `${ACCENT_COLOR}88`
  ctx.fillText('SCORE', hx + 12, hy + 40)

  // Level badge (right)
  ctx.textAlign = 'right'
  ctx.fillStyle = `${ACCENT_COLOR}cc`
  ctx.font = 'bold 10px monospace'
  ctx.fillText(`LVL ${g.level + 1}`, hx + hw - 12, hy + 20)
  ctx.fillStyle = `${FG_COLOR}44`
  ctx.font = '8px monospace'
  ctx.fillText(levelName.toUpperCase(), hx + hw - 12, hy + 32)

  // High score
  ctx.fillStyle = `${FG_COLOR}44`
  ctx.font = '9px monospace'
  ctx.fillText(`BEST ${g.highScore.toLocaleString()}`, hx + hw - 12, hy + 46)

  // Progress bar
  const barX = hx + 12
  const barY = hy + 56
  const barW = hw - 24
  const barH = 5
  const progress = g.orangeTotal > 0 ? g.orangeHit / g.orangeTotal : 0

  drawRoundRect(ctx, barX, barY, barW, barH, 2.5)
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  ctx.fill()

  if (progress > 0) {
    const fillW = Math.max(barH, barW * progress)
    drawRoundRect(ctx, barX, barY, fillW, barH, 2.5)
    const barGrad = ctx.createLinearGradient(barX, barY, barX + fillW, barY)
    barGrad.addColorStop(0, '#e88a45')
    barGrad.addColorStop(1, '#ffaa55')
    ctx.fillStyle = barGrad
    ctx.fill()
    ctx.shadowColor = '#e88a45'
    ctx.shadowBlur = 5
    ctx.fill()
    ctx.shadowBlur = 0
  }

  // Progress text
  ctx.textAlign = 'left'
  ctx.fillStyle = '#e88a45'
  ctx.font = 'bold 8px monospace'
  ctx.fillText(`${g.orangeHit}/${g.orangeTotal}`, barX, barY + barH + 11)

  ctx.textAlign = 'right'
  ctx.fillStyle = `${FG_COLOR}33`
  ctx.font = '8px monospace'
  ctx.fillText('CLEAR ALL ORANGE TO WIN', barX + barW, barY + barH + 11)

  // Ball indicators (left sidebar)
  const ballColX = 15
  const ballColStartY = LAUNCH_Y + 25
  const ballSpacing = 12
  const ballPanelH = g.ballsLeft * ballSpacing + 8

  drawGlassPanel(ctx, 3, ballColStartY - 8, 22, Math.max(ballPanelH, 22), 6, 0.35)

  for (let i = 0; i < g.ballsLeft; i++) {
    const bx = ballColX
    const by = ballColStartY + i * ballSpacing
    const grad = ctx.createRadialGradient(bx - 1, by - 1, 0, bx, by, 4.5)
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(1, ACCENT_COLOR)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(bx, by, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

// ── End Screen (Win / Game Over) ─────────────────────────────────

function drawEndScreen(ctx: CanvasRenderingContext2D, g: GameState, now: number) {
  // Dark overlay
  ctx.fillStyle = 'rgba(0,0,0,0.6)'
  ctx.fillRect(-10, -10, W + 20, H + 20)

  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.8)
  vig.addColorStop(0, 'transparent')
  vig.addColorStop(1, 'rgba(0,0,0,0.35)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, W, H)

  // Card
  const cardW = 280
  const cardH = 200
  const cardX = W / 2 - cardW / 2
  const cardY = H / 2 - cardH / 2

  ctx.shadowColor = g.phase === 'win' ? 'rgba(255,204,68,0.15)' : 'rgba(0,0,0,0.4)'
  ctx.shadowBlur = 35
  drawGlassPanel(ctx, cardX, cardY, cardW, cardH, 14, 0.7)
  ctx.shadowBlur = 0

  drawRoundRect(ctx, cardX, cardY, cardW, cardH, 14)
  ctx.strokeStyle = g.phase === 'win' ? 'rgba(255,204,68,0.2)' : `${ACCENT_COLOR}22`
  ctx.lineWidth = 1
  ctx.stroke()

  // Level subtitle
  ctx.textAlign = 'center'
  ctx.fillStyle = `${FG_COLOR}44`
  ctx.font = '9px monospace'
  ctx.fillText(`LEVEL ${g.level + 1}`, W / 2, cardY + 24)

  // Title
  const isWin = g.phase === 'win'
  ctx.fillStyle = isWin ? '#ffcc44' : FG_COLOR
  ctx.font = `bold ${isWin ? 24 : 22}px monospace`
  ctx.fillText(isWin ? 'LEVEL CLEAR!' : 'GAME OVER', W / 2, cardY + 52)

  // Decorative line
  const lineGrad = ctx.createLinearGradient(W / 2 - 30, 0, W / 2 + 30, 0)
  lineGrad.addColorStop(0, 'transparent')
  lineGrad.addColorStop(0.5, isWin ? 'rgba(255,204,68,0.5)' : `${ACCENT_COLOR}55`)
  lineGrad.addColorStop(1, 'transparent')
  ctx.strokeStyle = lineGrad
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(W / 2 - 30, cardY + 62)
  ctx.lineTo(W / 2 + 30, cardY + 62)
  ctx.stroke()

  // Score
  ctx.fillStyle = `${FG_COLOR}77`
  ctx.font = '10px monospace'
  ctx.fillText(isWin ? 'SCORE' : 'FINAL SCORE', W / 2, cardY + 82)

  ctx.fillStyle = FG_COLOR
  ctx.font = 'bold 28px monospace'
  ctx.fillText(g.score.toLocaleString(), W / 2, cardY + 112)

  // High score badge
  if (g.score >= g.highScore && g.score > 0) {
    const badgeW = 130
    const badgeH = 18
    const badgeX = W / 2 - badgeW / 2
    const badgeY = cardY + 120

    drawRoundRect(ctx, badgeX, badgeY, badgeW, badgeH, 9)
    ctx.fillStyle = 'rgba(255,204,68,0.12)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,204,68,0.3)'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.fillStyle = '#ffcc44'
    ctx.font = 'bold 9px monospace'
    ctx.fillText('NEW HIGH SCORE', W / 2, badgeY + 13)
  }

  // Continue prompt
  const promptPulse = Math.sin(now / 600) * 0.2 + 0.6
  ctx.globalAlpha = promptPulse
  ctx.fillStyle = `${FG_COLOR}77`
  ctx.font = '10px monospace'
  if (isWin) {
    ctx.fillText('Click or Space to continue', W / 2, cardY + cardH - 16)
  } else {
    ctx.fillText('Click or Space to try again', W / 2, cardY + cardH - 16)
  }
  ctx.globalAlpha = 1
}

// ── Setup canvas dimensions ──────────────────────────────────────

export function setupCanvas(canvas: HTMLCanvasElement) {
  const dpr = window.devicePixelRatio || 1
  canvas.width = W * dpr
  canvas.height = H * dpr
  canvas.style.width = `${W}px`
  canvas.style.height = `${H}px`
}
