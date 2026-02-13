import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Kerploink',
  description: 'A high-fidelity physics-based peg game',
  icons: { icon: '/favicon.ico' },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-[var(--bg)] text-[var(--fg)]">{children}</body>
    </html>
  )
}
