// ═══════════════════════════════════════════════════════════════════
//  Core Types for Kerploink
// ═══════════════════════════════════════════════════════════════════

import type { Body, Engine, Composite } from 'matter-js'

/** 2D vector shorthand */
export interface V2 {
  x: number
  y: number
}

/** Visual shape types for pegs/obstacles */
export type PegShape =
  | 'circle'
  | 'triangle'
  | 'rectangle'
  | 'hexagon'
  | 'bumper'
  | 'spinner'

/** Gameplay type determines color and scoring */
export type PegType = 'blue' | 'orange' | 'green' | 'purple'

/** A single peg/obstacle in the level */
export interface Peg {
  id: number
  shape: PegShape
  type: PegType
  pos: V2
  angle: number
  width: number        // for rectangles/spinners
  height: number       // for rectangles/spinners
  radius: number       // for circles/hexagons/bumpers/triangles
  hit: boolean
  flash: number        // flash timer frames when hit
  fadeOut: number       // fade-out timer after round clears
  points: number
  body: Body | null     // Matter.js body reference
  spinSpeed?: number    // for spinners — radians per frame
}

/** Level definition for peg placement */
export interface PegDef {
  shape: PegShape
  type: PegType
  pos: V2
  angle?: number
  radius?: number
  width?: number
  height?: number
  spinSpeed?: number
}

/** The game ball */
export interface Ball {
  pos: V2
  vel: V2
  radius: number
  active: boolean
  trail: V2[]
  body: Body | null
}

/** A visual particle */
export interface Particle {
  pos: V2
  vel: V2
  life: number
  maxLife: number
  color: string
  size: number
  shape?: 'circle' | 'square' | 'star'
}

/** Floating score popup */
export interface ScorePopup {
  pos: V2
  value: number
  life: number
  maxLife: number
  color: string
  text?: string  // optional custom text (e.g. "EXTRA BALL!")
}

/** The moving bucket at the bottom */
export interface Bucket {
  x: number
  width: number
  dir: number  // 1 or -1
}

/** Screen shake state */
export interface ScreenShake {
  intensity: number
  decay: number
  offsetX: number
  offsetY: number
}

/** Level definition */
export interface LevelDef {
  name: string
  pegs: PegDef[]
}

/** Game phase */
export type GamePhase = 'aiming' | 'shooting' | 'clearing' | 'gameover' | 'win'

/** Complete game state */
export interface GameState {
  phase: GamePhase
  ball: Ball
  pegs: Peg[]
  particles: Particle[]
  scorePopups: ScorePopup[]
  bucket: Bucket
  shake: ScreenShake
  score: number
  highScore: number
  ballsLeft: number
  aimAngle: number
  orangeTotal: number
  orangeHit: number
  lastHitPegIds: Set<number>
  clearTimer: number
  freeBall: boolean
  feverMode: boolean
  combo: number
  level: number
  stuckFrames: number
  lastBallPos: V2
  frameCount: number
}

/** Matter.js engine references */
export interface PhysicsWorld {
  engine: Engine
  world: Composite
}

/** Color palette derived from accent color */
export interface PegPalette {
  normal: Record<PegType, string>
  hit: Record<PegType, string>
  glow: Record<PegType, string>
}
