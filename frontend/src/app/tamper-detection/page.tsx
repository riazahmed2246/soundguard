import type { Metadata } from "next"
import Navbar from "@/components/landing/Navbar"
import TamperShell from "@/components/tamper/TamperShell"

export const metadata: Metadata = {
  title: "Tamper Detection — SoundGuard",
  description: "AI-powered audio forensics. Detect splices, insertions, deletions, and AI-generated audio.",
}

export default function TamperDetectionPage() {
  return (
    <>
      <Navbar />
      <div className="pt-16 min-h-screen" style={{ background: "var(--bg-secondary)" }}>
        <TamperShell />
      </div>
    </>
  )
}
