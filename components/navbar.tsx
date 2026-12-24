import Link from 'next/link'
import Logo from '@/components/logo'
import ThemeToggle from '@/components/theme-toggle'
import SnowToggle from '@/components/snow-toggle'

export default function Navbar() {
  return (
    <nav className="flex h-[68px] items-center justify-between px-4 md:px-30 border-b border-line bg-surface shrink-0">
      <Link href="/" className="scale-65 md:scale-80 origin-left">
        <Logo />
      </Link>
      <div className="flex items-center gap-1">
        <SnowToggle />
        <ThemeToggle />
        <Link
          href="/login"
          className="px-3 py-3 text-sm font-semibold text-muted hover:text-ink transition-colors whitespace-nowrap"
        >
          Log in
        </Link>
        <Link
          href="/signup"
          className="px-4 py-2.5 text-sm font-semibold text-coral-ink bg-coral rounded-full hover:bg-coral/85 transition-colors whitespace-nowrap"
        >
          Sign up
        </Link>
      </div>
    </nav>
  )
}
