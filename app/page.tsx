'use client'

import dynamic from 'next/dynamic'

const Game = dynamic(() => import('@/components/Game').then((m) => m.Game), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen w-screen items-center justify-center bg-[var(--bg)]">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
          KERPLOINK
        </h1>
        <p className="mt-2 text-sm text-[var(--fg)]/40">Loading...</p>
      </div>
    </div>
  ),
})

export default function Page() {
  return (
    <main className="h-screen w-screen overflow-hidden bg-[var(--bg)]">
      <Game />
    </main>
  )
}
