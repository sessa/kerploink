// ═══════════════════════════════════════════════════════════════════
//  Level Definitions — 9 levels with mixed peg shapes
// ═══════════════════════════════════════════════════════════════════

import type { LevelDef, PegDef, PegType, V2 } from './types'
import { W, PEG_RADIUS, PEG_FIELD_TOP, PEG_FIELD_BOTTOM, PEG_RECT_W, PEG_RECT_H, SPINNER_W, SPINNER_H } from './constants'

const CX = W / 2
const FIELD_H = PEG_FIELD_BOTTOM - PEG_FIELD_TOP
const FIELD_CY = (PEG_FIELD_TOP + PEG_FIELD_BOTTOM) / 2

// ── Helpers ──────────────────────────────────────────────────────

function inBounds(p: V2): boolean {
  return p.x > 16 && p.x < W - 16 && p.y > PEG_FIELD_TOP && p.y < PEG_FIELD_BOTTOM
}

/** Deterministic pseudo-random from seed */
function seededRand(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807 + 0) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** Assign peg types to a set of positions/shapes */
function assignTypes(defs: PegDef[], levelIdx: number): PegDef[] {
  const rand = seededRand(levelIdx * 77 + 13)
  const n = defs.length
  const orangeCount = Math.max(5, Math.round(n * 0.25))
  const greenCount = Math.max(1, Math.round(n * 0.03))
  const purpleCount = Math.max(1, Math.round(n * 0.04))

  // Shuffle indices
  const indices = defs.map((_, i) => i)
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[indices[i], indices[j]] = [indices[j], indices[i]]
  }

  const typeMap = new Map<number, PegType>()
  let idx = 0
  for (let i = 0; i < orangeCount && idx < indices.length; i++, idx++) typeMap.set(indices[idx], 'orange')
  for (let i = 0; i < greenCount && idx < indices.length; i++, idx++) typeMap.set(indices[idx], 'green')
  for (let i = 0; i < purpleCount && idx < indices.length; i++, idx++) typeMap.set(indices[idx], 'purple')

  return defs.map((def, i) => ({
    ...def,
    type: typeMap.get(i) || 'blue',
  }))
}

/** Filter too-close positions */
function dedup(defs: PegDef[], minDist = PEG_RADIUS * 2.4): PegDef[] {
  const result: PegDef[] = []
  for (const d of defs) {
    if (!inBounds(d.pos)) continue
    let tooClose = false
    for (const r of result) {
      const dx = d.pos.x - r.pos.x
      const dy = d.pos.y - r.pos.y
      if (Math.sqrt(dx * dx + dy * dy) < minDist) { tooClose = true; break }
    }
    if (!tooClose) result.push(d)
  }
  return result
}

function circ(pos: V2, radius = PEG_RADIUS): PegDef {
  return { shape: 'circle', type: 'blue', pos, radius }
}
function tri(pos: V2, angle = 0, radius = PEG_RADIUS): PegDef {
  return { shape: 'triangle', type: 'blue', pos, angle, radius }
}
function rect(pos: V2, angle = 0, w = PEG_RECT_W, h = PEG_RECT_H): PegDef {
  return { shape: 'rectangle', type: 'blue', pos, angle, width: w, height: h }
}
function hex(pos: V2, radius = PEG_RADIUS): PegDef {
  return { shape: 'hexagon', type: 'blue', pos, radius }
}
function bump(pos: V2, radius = PEG_RADIUS * 1.1): PegDef {
  return { shape: 'bumper', type: 'blue', pos, radius }
}
function spin(pos: V2, angle = 0, w = SPINNER_W, h = SPINNER_H, speed = 0.03): PegDef {
  return { shape: 'spinner', type: 'blue', pos, angle, width: w, height: h, spinSpeed: speed }
}

// ═══════════════════════════════════════════════════════════════════
//  Level Definitions
// ═══════════════════════════════════════════════════════════════════

const LEVELS: LevelDef[] = [

  // ── Level 1: "Cascade" — Classic intro with circle pegs ────────
  {
    name: 'Cascade',
    pegs: (() => {
      const pegs: PegDef[] = []
      const rows = 11
      const rowH = FIELD_H / (rows + 1)
      for (let r = 0; r < rows; r++) {
        const y = PEG_FIELD_TOP + 25 + r * rowH
        const cols = r % 2 === 0 ? 7 : 6
        const sp = 52
        for (let c = 0; c < cols; c++) {
          pegs.push(circ({ x: CX + (c - (cols - 1) / 2) * sp, y }))
        }
      }
      return pegs
    })(),
  },

  // ── Level 2: "Diamond" — Dense diamond with triangles at edges ─
  {
    name: 'Diamond',
    pegs: (() => {
      const pegs: PegDef[] = []
      const rows = 14
      const sp = 28
      for (let r = 0; r < rows; r++) {
        const progress = r / (rows - 1)
        const half = rows / 2
        const width = r < half
          ? Math.round(2 + 8 * (r / (half - 1)))
          : Math.round(2 + 8 * ((rows - 1 - r) / half))
        const w = Math.min(width, 10)
        for (let c = 0; c < w; c++) {
          const x = CX + (c - (w - 1) / 2) * sp
          const y = PEG_FIELD_TOP + 15 + r * (FIELD_H / rows)
          // Edge pegs are triangles
          if (c === 0 || c === w - 1) {
            pegs.push(tri({ x, y }, c === 0 ? -0.3 : 0.3))
          } else {
            pegs.push(circ({ x, y }))
          }
        }
      }
      return pegs
    })(),
  },

  // ── Level 3: "Bumper Alley" — Bumpers + rectangles ─────────────
  {
    name: 'Bumper Alley',
    pegs: (() => {
      const pegs: PegDef[] = []
      // Central bumper column
      for (let i = 0; i < 6; i++) {
        const y = PEG_FIELD_TOP + 50 + i * 85
        pegs.push(bump({ x: CX, y }, PEG_RADIUS * 1.3))
      }
      // Side circle pegs
      for (let r = 0; r < 10; r++) {
        const y = PEG_FIELD_TOP + 30 + r * (FIELD_H / 10)
        const offset = r % 2 === 0 ? 50 : 70
        pegs.push(circ({ x: CX - offset, y }))
        pegs.push(circ({ x: CX + offset, y }))
        if (r % 2 === 0) {
          pegs.push(circ({ x: CX - offset - 45, y }))
          pegs.push(circ({ x: CX + offset + 45, y }))
        }
      }
      // Horizontal bar deflectors
      pegs.push(rect({ x: CX - 80, y: PEG_FIELD_TOP + 180 }, 0.15, 48, 8))
      pegs.push(rect({ x: CX + 80, y: PEG_FIELD_TOP + 180 }, -0.15, 48, 8))
      pegs.push(rect({ x: CX - 80, y: PEG_FIELD_TOP + 380 }, -0.15, 48, 8))
      pegs.push(rect({ x: CX + 80, y: PEG_FIELD_TOP + 380 }, 0.15, 48, 8))
      return pegs
    })(),
  },

  // ── Level 4: "Hexagons" — Honeycomb pattern ────────────────────
  {
    name: 'Honeycomb',
    pegs: (() => {
      const pegs: PegDef[] = []
      const rows = 12
      const sp = 36
      const rowH = 31
      for (let r = 0; r < rows; r++) {
        const cols = r % 2 === 0 ? 9 : 8
        const ox = r % 2 === 0 ? 0 : sp / 2
        for (let c = 0; c < cols; c++) {
          const x = (W - (9 - 1) * sp) / 2 + c * sp + ox
          const y = PEG_FIELD_TOP + 25 + r * rowH
          pegs.push(hex({ x, y }, PEG_RADIUS * 0.9))
        }
      }
      return pegs
    })(),
  },

  // ── Level 5: "Spiral Galaxy" — Spiral arms with spinners ───────
  {
    name: 'Spiral',
    pegs: (() => {
      const pegs: PegDef[] = []
      const arms = 3
      const pegsPerArm = 22
      for (let arm = 0; arm < arms; arm++) {
        const baseAngle = (arm / arms) * Math.PI * 2
        for (let i = 0; i < pegsPerArm; i++) {
          const t = i / pegsPerArm
          const angle = baseAngle + t * Math.PI * 2.5
          const radius = 18 + t * 175
          pegs.push(circ({
            x: CX + Math.cos(angle) * radius,
            y: FIELD_CY + Math.sin(angle) * radius * 0.82,
          }))
        }
      }
      // Center spinner
      pegs.push(spin({ x: CX, y: FIELD_CY }, 0, 55, 6, 0.04))
      // Corner bumpers
      pegs.push(bump({ x: CX - 140, y: PEG_FIELD_TOP + 40 }))
      pegs.push(bump({ x: CX + 140, y: PEG_FIELD_TOP + 40 }))
      pegs.push(bump({ x: CX - 140, y: PEG_FIELD_BOTTOM - 40 }))
      pegs.push(bump({ x: CX + 140, y: PEG_FIELD_BOTTOM - 40 }))
      return pegs
    })(),
  },

  // ── Level 6: "Gauntlet" — Spinners + deflectors ────────────────
  {
    name: 'Gauntlet',
    pegs: (() => {
      const pegs: PegDef[] = []
      // Alternating rows: spinner + circle pegs
      for (let r = 0; r < 7; r++) {
        const y = PEG_FIELD_TOP + 35 + r * 78
        if (r % 2 === 0) {
          // Spinner row
          pegs.push(spin({ x: CX, y }, r * 0.2, 65, 6, r % 4 === 0 ? 0.035 : -0.035))
          // Side pegs
          pegs.push(circ({ x: CX - 100, y }))
          pegs.push(circ({ x: CX + 100, y }))
          pegs.push(circ({ x: CX - 150, y }))
          pegs.push(circ({ x: CX + 150, y }))
        } else {
          // Dense peg row
          for (let c = 0; c < 9; c++) {
            const x = CX + (c - 4) * 40
            pegs.push(circ({ x, y }))
          }
          // Deflector triangles at edges
          pegs.push(tri({ x: CX - 180, y }, Math.PI / 6))
          pegs.push(tri({ x: CX + 180, y }, -Math.PI / 6))
        }
      }
      return pegs
    })(),
  },

  // ── Level 7: "Pinball" — Bumpers + launchers ───────────────────
  {
    name: 'Pinball',
    pegs: (() => {
      const pegs: PegDef[] = []
      // Top bumper triangle
      pegs.push(bump({ x: CX, y: PEG_FIELD_TOP + 60 }, PEG_RADIUS * 1.5))
      pegs.push(bump({ x: CX - 65, y: PEG_FIELD_TOP + 120 }, PEG_RADIUS * 1.3))
      pegs.push(bump({ x: CX + 65, y: PEG_FIELD_TOP + 120 }, PEG_RADIUS * 1.3))
      // Mid-section circle grid
      for (let r = 0; r < 6; r++) {
        const y = PEG_FIELD_TOP + 180 + r * 50
        const cols = r % 2 === 0 ? 8 : 7
        for (let c = 0; c < cols; c++) {
          pegs.push(circ({ x: CX + (c - (cols - 1) / 2) * 46, y }))
        }
      }
      // Side flippers (rectangle angled)
      pegs.push(rect({ x: CX - 100, y: PEG_FIELD_BOTTOM - 80 }, 0.4, 55, 8))
      pegs.push(rect({ x: CX + 100, y: PEG_FIELD_BOTTOM - 80 }, -0.4, 55, 8))
      // Bottom bumpers
      pegs.push(bump({ x: CX - 50, y: PEG_FIELD_BOTTOM - 30 }, PEG_RADIUS * 1.1))
      pegs.push(bump({ x: CX + 50, y: PEG_FIELD_BOTTOM - 30 }, PEG_RADIUS * 1.1))
      return pegs
    })(),
  },

  // ── Level 8: "All Shapes" — Showcase every shape type ──────────
  {
    name: 'Medley',
    pegs: (() => {
      const pegs: PegDef[] = []
      // Top row: hexagons
      for (let c = 0; c < 8; c++) {
        pegs.push(hex({ x: CX + (c - 3.5) * 45, y: PEG_FIELD_TOP + 30 }))
      }
      // Row 2: triangles pointing alternating directions
      for (let c = 0; c < 7; c++) {
        pegs.push(tri({ x: CX + (c - 3) * 50, y: PEG_FIELD_TOP + 90 }, c % 2 === 0 ? 0 : Math.PI))
      }
      // Row 3: rectangle bars
      pegs.push(rect({ x: CX - 100, y: PEG_FIELD_TOP + 155 }, 0.2, 50, 8))
      pegs.push(rect({ x: CX, y: PEG_FIELD_TOP + 155 }, 0, 50, 8))
      pegs.push(rect({ x: CX + 100, y: PEG_FIELD_TOP + 155 }, -0.2, 50, 8))
      // Row 4-5: classic circles
      for (let r = 0; r < 3; r++) {
        const y = PEG_FIELD_TOP + 220 + r * 45
        const cols = r % 2 === 0 ? 8 : 7
        for (let c = 0; c < cols; c++) {
          pegs.push(circ({ x: CX + (c - (cols - 1) / 2) * 45, y }))
        }
      }
      // Spinner
      pegs.push(spin({ x: CX, y: PEG_FIELD_TOP + 380 }, 0, 70, 6, 0.03))
      // Row 6-7: more circles
      for (let r = 0; r < 3; r++) {
        const y = PEG_FIELD_TOP + 420 + r * 45
        const cols = r % 2 === 0 ? 7 : 8
        for (let c = 0; c < cols; c++) {
          pegs.push(circ({ x: CX + (c - (cols - 1) / 2) * 45, y }))
        }
      }
      // Bottom bumpers
      pegs.push(bump({ x: CX - 80, y: PEG_FIELD_BOTTOM - 30 }))
      pegs.push(bump({ x: CX + 80, y: PEG_FIELD_BOTTOM - 30 }))
      pegs.push(bump({ x: CX, y: PEG_FIELD_BOTTOM - 60 }))
      return pegs
    })(),
  },

  // ── Level 9: "Fortress" — Dense shape mix ──────────────────────
  {
    name: 'Fortress',
    pegs: (() => {
      const pegs: PegDef[] = []
      // Outer walls (rectangles)
      for (let i = 0; i < 8; i++) {
        const y = PEG_FIELD_TOP + 40 + i * 65
        pegs.push(rect({ x: 50, y }, Math.PI / 2, 40, 8))
        pegs.push(rect({ x: W - 50, y }, Math.PI / 2, 40, 8))
      }
      // Inner grid: alternating shapes
      for (let r = 0; r < 10; r++) {
        const y = PEG_FIELD_TOP + 30 + r * 55
        const cols = r % 2 === 0 ? 6 : 5
        for (let c = 0; c < cols; c++) {
          const x = CX + (c - (cols - 1) / 2) * 48
          const shapes = [circ, hex, tri, circ, hex, circ]
          pegs.push(shapes[c % shapes.length]({ x, y }))
        }
      }
      // Central spinner
      pegs.push(spin({ x: CX, y: FIELD_CY }, Math.PI / 4, 55, 6, -0.025))
      // Guard bumpers
      pegs.push(bump({ x: CX - 60, y: FIELD_CY - 80 }))
      pegs.push(bump({ x: CX + 60, y: FIELD_CY - 80 }))
      pegs.push(bump({ x: CX - 60, y: FIELD_CY + 80 }))
      pegs.push(bump({ x: CX + 60, y: FIELD_CY + 80 }))
      return pegs
    })(),
  },
]

// ── Export ────────────────────────────────────────────────────────

export const TOTAL_LEVELS = LEVELS.length

export function getLevelDef(levelIdx: number): LevelDef {
  const level = LEVELS[levelIdx % TOTAL_LEVELS]
  return {
    name: level.name,
    pegs: assignTypes(dedup(level.pegs), levelIdx),
  }
}

export function getLevelName(levelIdx: number): string {
  return LEVELS[levelIdx % TOTAL_LEVELS].name
}
