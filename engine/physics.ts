// ═══════════════════════════════════════════════════════════════════
//  Physics Engine — Matter.js wrapper
// ═══════════════════════════════════════════════════════════════════

import Matter from 'matter-js'
import type { Peg, Ball, PhysicsWorld, PegDef, V2 } from './types'
import {
  W, H, GRAVITY, BALL_RADIUS, BALL_RESTITUTION, BALL_FRICTION,
  PEG_RADIUS, PEG_RESTITUTION, PEG_FRICTION, PEG_RECT_W, PEG_RECT_H,
  BUMPER_RESTITUTION, SPINNER_W, SPINNER_H, WALL_RESTITUTION,
  MAX_BALL_SPEED,
} from './constants'

const { Engine, World, Bodies, Body, Events, Composite, Constraint } = Matter

// ── World Setup ──────────────────────────────────────────────────

export function createPhysicsWorld(): PhysicsWorld {
  const engine = Engine.create({
    gravity: { x: 0, y: GRAVITY * 1000, scale: 0.001 },
  })

  // Walls: left, right, top (no bottom — ball falls through)
  const wallThickness = 40
  const walls = [
    // left
    Bodies.rectangle(-wallThickness / 2, H / 2, wallThickness, H + 100, {
      isStatic: true, restitution: WALL_RESTITUTION, friction: 0,
      label: 'wall',
    }),
    // right
    Bodies.rectangle(W + wallThickness / 2, H / 2, wallThickness, H + 100, {
      isStatic: true, restitution: WALL_RESTITUTION, friction: 0,
      label: 'wall',
    }),
    // top
    Bodies.rectangle(W / 2, -wallThickness / 2, W + 100, wallThickness, {
      isStatic: true, restitution: WALL_RESTITUTION, friction: 0,
      label: 'wall',
    }),
  ]

  Composite.add(engine.world, walls)

  return { engine, world: engine.world }
}

// ── Body Creation for each shape ─────────────────────────────────

export function createPegBody(def: PegDef): Matter.Body {
  const { shape, pos, angle = 0 } = def
  const r = def.radius ?? PEG_RADIUS

  const baseOpts: Matter.IBodyDefinition = {
    isStatic: true,
    restitution: PEG_RESTITUTION,
    friction: PEG_FRICTION,
    angle,
    label: 'peg',
  }

  switch (shape) {
    case 'circle':
      return Bodies.circle(pos.x, pos.y, r, baseOpts)

    case 'triangle': {
      // Equilateral triangle inscribed in circle of radius r*1.3
      const tr = r * 1.3
      const verts: V2[] = []
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2
        verts.push({ x: Math.cos(a) * tr, y: Math.sin(a) * tr })
      }
      return Bodies.fromVertices(pos.x, pos.y, [verts], baseOpts)
    }

    case 'rectangle': {
      const w = def.width ?? PEG_RECT_W
      const h = def.height ?? PEG_RECT_H
      return Bodies.rectangle(pos.x, pos.y, w, h, baseOpts)
    }

    case 'hexagon': {
      const hr = r * 1.1
      const verts: V2[] = []
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6
        verts.push({ x: Math.cos(a) * hr, y: Math.sin(a) * hr })
      }
      return Bodies.fromVertices(pos.x, pos.y, [verts], baseOpts)
    }

    case 'bumper':
      return Bodies.circle(pos.x, pos.y, r * 1.2, {
        ...baseOpts,
        restitution: BUMPER_RESTITUTION,
        label: 'bumper',
      })

    case 'spinner': {
      const w = def.width ?? SPINNER_W
      const h = def.height ?? SPINNER_H
      // Spinner is NOT static — it rotates, but is pinned in place
      const body = Bodies.rectangle(pos.x, pos.y, w, h, {
        isStatic: false,
        restitution: PEG_RESTITUTION,
        friction: PEG_FRICTION,
        angle,
        label: 'spinner',
        density: 0.01,
        frictionAir: 0,
      })
      return body
    }

    default:
      return Bodies.circle(pos.x, pos.y, r, baseOpts)
  }
}

export function createSpinnerConstraint(body: Matter.Body): Matter.Constraint {
  return Constraint.create({
    pointA: { x: body.position.x, y: body.position.y },
    bodyB: body,
    pointB: { x: 0, y: 0 },
    length: 0,
    stiffness: 1,
  })
}

// ── Ball body ────────────────────────────────────────────────────

export function createBallBody(x: number, y: number): Matter.Body {
  return Bodies.circle(x, y, BALL_RADIUS, {
    restitution: BALL_RESTITUTION,
    friction: BALL_FRICTION,
    frictionAir: 0.0003,
    density: 0.002,
    label: 'ball',
  })
}

// ── Launch the ball ──────────────────────────────────────────────

export function launchBall(body: Matter.Body, angle: number, speed: number) {
  const vx = Math.sin(angle) * speed
  const vy = Math.cos(angle) * speed
  Body.setVelocity(body, { x: vx, y: vy })
}

// ── Clamp ball speed ─────────────────────────────────────────────

export function clampBallSpeed(body: Matter.Body) {
  const vx = body.velocity.x
  const vy = body.velocity.y
  const speed = Math.sqrt(vx * vx + vy * vy)
  if (speed > MAX_BALL_SPEED) {
    const scale = MAX_BALL_SPEED / speed
    Body.setVelocity(body, { x: vx * scale, y: vy * scale })
  }
}

// ── Step the physics world ───────────────────────────────────────

export function stepPhysics(pw: PhysicsWorld, dt: number = 1000 / 60) {
  Engine.update(pw.engine, dt)
}

// ── Add / remove bodies ──────────────────────────────────────────

export function addBody(pw: PhysicsWorld, body: Matter.Body) {
  Composite.add(pw.world, body)
}

export function addConstraint(pw: PhysicsWorld, constraint: Matter.Constraint) {
  Composite.add(pw.world, constraint)
}

export function removeBody(pw: PhysicsWorld, body: Matter.Body) {
  Composite.remove(pw.world, body)
}

// ── Collision event wiring ───────────────────────────────────────

export type CollisionCallback = (
  ballBody: Matter.Body,
  pegBody: Matter.Body
) => void

export function onCollision(pw: PhysicsWorld, callback: CollisionCallback) {
  Events.on(pw.engine, 'collisionStart', (event) => {
    for (const pair of event.pairs) {
      const { bodyA, bodyB } = pair
      if (bodyA.label === 'ball' && (bodyB.label === 'peg' || bodyB.label === 'bumper' || bodyB.label === 'spinner')) {
        callback(bodyA, bodyB)
      } else if (bodyB.label === 'ball' && (bodyA.label === 'peg' || bodyA.label === 'bumper' || bodyA.label === 'spinner')) {
        callback(bodyB, bodyA)
      }
    }
  })
}

export function clearCollisionEvents(pw: PhysicsWorld) {
  Events.off(pw.engine, 'collisionStart')
}

// ── Update spinner rotation ──────────────────────────────────────

export function updateSpinners(pegs: Peg[]) {
  for (const peg of pegs) {
    if (peg.shape === 'spinner' && peg.body && peg.spinSpeed) {
      Body.setAngularVelocity(peg.body, peg.spinSpeed)
    }
  }
}

// ── Nudge ball (for stuck detection) ─────────────────────────────

export function nudgeBall(body: Matter.Body) {
  Body.setVelocity(body, {
    x: body.velocity.x + (Math.random() - 0.5) * 3,
    y: body.velocity.y + 3,
  })
}

// ── Destroy world ────────────────────────────────────────────────

export function destroyPhysicsWorld(pw: PhysicsWorld) {
  Events.off(pw.engine, 'collisionStart')
  Composite.clear(pw.world, false)
  Engine.clear(pw.engine)
}
