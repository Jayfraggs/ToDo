import SignupForm from '@/components/signup-form'
import AppHeader from '@/components/app-header'
import Link from 'next/link'

export default function SignupPage() {
  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <AppHeader
        left={
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-muted transition-colors hover:bg-surface-subtle hover:text-ink-body"
            aria-label="Back to home"
          >
            <svg viewBox="0 0 16 16" className="h-5 w-5 shrink-0" fill="none">
              <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-sm font-medium">Back</span>
          </Link>
        }
      />

      <div className="flex flex-1 flex-col items-center px-4 py-8 md:py-12">
        <div className="w-full max-w-md border-2 border-line bg-surface rounded-2xl p-8 md:p-14">
          <h1 className="text-4xl font-bold text-ink-body mb-2 text-center">Create an account</h1>
          <p className="text-muted mb-8 text-center">Start managing your tasks today</p>
          <SignupForm />
        </div>
      </div>
    </div>
  )
}
