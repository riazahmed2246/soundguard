import type { Metadata } from 'next'
import EditorShell from '@/components/editor/EditorShell'
import Navbar from '@/components/landing/Navbar'

export const metadata: Metadata = {
  title: 'Audio Editing Studio',
  description: 'Cut, trim, split, and enhance audio with professional tools and AI assistance.',
}

export default function EditorPage() {
  return (
    <>
      <Navbar />
      <div className="pt-16 min-h-screen" style={{ background: 'var(--bg-secondary)' }}>
        <EditorShell />
      </div>
    </>
  )
}
