# Kerploink

A high-fidelity, physics-based peg game built with Next.js, Matter.js, and procedural Web Audio.

## Play

Clear all orange pegs to win each level. Aim with your mouse, click to launch. Catch the ball in the moving bucket for a free ball.

**Controls:**
- **Mouse** — aim the launcher
- **Click / Space / Enter** — launch ball
- **Arrow keys** — fine-tune aim
- **M** — toggle mute
- **< / >** — switch music tracks

## Tech Stack

- **Next.js 15** (App Router)
- **Matter.js** — 2D rigid-body physics
- **Canvas 2D** — rendering with glow/bloom compositing
- **Web Audio API** — fully procedural audio (no asset files)
- **Tailwind CSS v4**
- **TypeScript**

## Features

- 9 unique levels with mixed peg shapes (circles, triangles, rectangles, hexagons, bumpers, spinners)
- Real physics: rotation, angular momentum, friction, restitution
- Screen shake, particle effects, score popups
- 3 procedural music tracks
- Shape-specific hit sounds
- Combo system, fever mode, free ball bucket
- Mobile touch support
- Responsive canvas scaling

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy

Push to GitHub and connect to [Vercel](https://vercel.com) — it auto-detects Next.js and deploys.

```bash
npx vercel
```

## License

MIT
