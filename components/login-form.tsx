'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'

type Field = 'email' | 'password' | null

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [invalidField, setInvalidField] = useState<Field>(null)
  const [loading, setLoading] = useState(false)

  function clearError(field: Field) {
    if (invalidField === field || error) {
      setInvalidField(null)
      setError(null)
    }
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setInvalidField(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setInvalidField('email')
      setError('Email is required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setInvalidField('email')
      setError('Please enter a valid email address.')
      return
    }
    if (!password) {
      setInvalidField('password')
      setError('Password is required.')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password })

      if (error) {
        if (error.message === 'Invalid login credentials') {
          setError('Incorrect email or password.')
        } else {
          setError('Could not log in. Please try again.')
        }
        return
      }

      router.push('/dashboard')
    } catch {
      setError('Could not log in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-semibold text-ink-secondary">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          aria-invalid={invalidField === 'email'}
          value={email}
          onChange={e => {
            setEmail(e.target.value)
            clearError('email')
          }}
          className="px-4 py-3 rounded-xl border border-line bg-surface-muted text-ink-body placeholder:text-subtle text-base focus:outline-none focus:ring-2 focus:ring-turquoise"
          placeholder="you@example.com"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-semibold text-ink-secondary">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          aria-invalid={invalidField === 'password'}
          value={password}
          onChange={e => {
            setPassword(e.target.value)
            clearError('password')
          }}
          className="px-4 py-3 rounded-xl border border-line bg-surface-muted text-ink-body placeholder:text-subtle text-base focus:outline-none focus:ring-2 focus:ring-turquoise"
          placeholder="Your password"
        />
      </div>

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="mt-2 px-6 py-3 bg-coral text-coral-ink font-semibold rounded-full hover:bg-coral/85 transition-colors disabled:opacity-50"
      >
        {loading ? 'Logging in…' : 'Log in'}
      </button>

      <p className="text-center text-sm text-muted">
        Don&apos;t have an account?{' '}
        <a href="/signup" className="text-coral-text hover:underline">
          Sign up
        </a>
      </p>
    </form>
  )
}
