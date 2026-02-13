// ═══════════════════════════════════════════════════════════════════
//  Game Constants
// ═══════════════════════════════════════════════════════════════════

/** Canvas logical dimensions */
export const W = 440
export const H = 720

/** Physics */
export const GRAVITY = 0.0012          // Matter.js gravity scale
export const BALL_RADIUS = 7
export const BALL_RESTITUTION = 0.5
export const BALL_FRICTION = 0.001
export const LAUNCH_SPEED = 9
export const LAUNCH_Y = 50
export const MAX_BALL_SPEED = 16
export const WALL_RESTITUTION = 0.6

/** Peg defaults */
export const PEG_RADIUS = 9
export const PEG_RECT_W = 40
export const PEG_RECT_H = 10
export const PEG_RESTITUTION = 0.6
export const PEG_FRICTION = 0.05
export const BUMPER_RESTITUTION = 1.6
export const SPINNER_W = 60
export const SPINNER_H = 6

/** Bucket */
export const BUCKET_W = 58
export const BUCKET_H = 14
export const BUCKET_SPEED = 1.1

/** Gameplay */
export const MAX_BALLS = 10
export const TRAIL_LENGTH = 14
export const CLEAR_DELAY = 70         // frames before clearing hit pegs
export const FADE_DURATION = 25       // frames for peg fade-out
export const STUCK_THRESHOLD = 180    // frames (~3s at 60fps)

/** Visual */
export const BG_COLOR = '#0a0b10'
export const FG_COLOR = '#e8e8ec'
export const ACCENT_COLOR = '#6c9fff'
export const ACCENT_WARM = '#ff7a5c'

/** Scoring */
export const POINTS: Record<string, number> = {
  blue: 10,
  orange: 100,
  green: 10,
  purple: 500,
}

/** Peg type colors */
export const PEG_COLORS: Record<string, string> = {
  blue: '#4a7ccc',
  orange: '#e88a45',
  green: '#45b87a',
  purple: '#9a6ccc',
}

export const PEG_HIT_COLORS: Record<string, string> = {
  blue: '#7aacff',
  orange: '#ffb86c',
  green: '#6cffaa',
  purple: '#c49cff',
}

export const PEG_GLOW_COLORS: Record<string, string> = {
  blue: 'rgba(74, 124, 204, 0.5)',
  orange: 'rgba(232, 138, 69, 0.7)',
  green: 'rgba(69, 184, 122, 0.5)',
  purple: 'rgba(154, 108, 204, 0.5)',
}

/** HUD layout */
export const HUD_HEIGHT = 88
export const HUD_MARGIN = 8
export const PEG_FIELD_TOP = 100
export const PEG_FIELD_BOTTOM = 650
