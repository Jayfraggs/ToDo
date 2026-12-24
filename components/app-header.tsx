import Logo from '@/components/logo'
import ThemeToggle from '@/components/theme-toggle'
import SnowToggle from '@/components/snow-toggle'
import ChristmasCountdown from '@/components/christmas-countdown'

type Props = {
  left: React.ReactNode
  right?: React.ReactNode
}

export default function AppHeader({ left, right }: Props) {
  return (
    <header className="relative flex h-[68px] items-center justify-between border-b border-line bg-surface px-4 md:px-6 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        {left}
        <div className="hidden md:flex">
          <ChristmasCountdown />
        </div>
      </div>
      <div className="absolute left-1/2 -translate-x-1/2 scale-65 md:scale-80 pointer-events-none">
        <Logo />
      </div>
      <div className="flex items-center justify-end gap-1.5 sm:gap-2 min-w-0 shrink-0">
        <SnowToggle />
        <ThemeToggle />
        {right ?? null}
      </div>
    </header>
  )
}
