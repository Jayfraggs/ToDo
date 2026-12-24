'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'

const lettersOnly = /^[a-zA-ZÀ-ÖØ-öø-ÿ\s'-]+$/

type Field = 'firstName' | 'lastName' | 'email' | 'password' | null

export default function SignupForm() {
  const router = useRouter()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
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

    const trimmedFirst = firstName.trim()
    const trimmedLast = lastName.trim()
    const trimmedEmail = email.trim()

    if (!trimmedFirst) {
      setInvalidField('firstName')
      setError('First name is required.')
      return
    }
    if (!lettersOnly.test(trimmedFirst)) {
      setInvalidField('firstName')
      setError('First name must contain only letters.')
      return
    }
    if (!trimmedLast) {
      setInvalidField('lastName')
      setError('Last name is required.')
      return
    }
    if (!lettersOnly.test(trimmedLast)) {
      setInvalidField('lastName')
      setError('Last name must contain only letters.')
      return
    }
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
    if (password.length < 6) {
      setInvalidField('password')
      setError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            first_name: trimmedFirst,
            last_name: trimmedLast,
          },
        },
      })

      if (error) {
        const msg = error.message ?? ''
        if (
          error.code === 'user_already_exists' ||
          error.code === 'email_exists' ||
          /already registered|already exists/i.test(msg)
        ) {
          setInvalidField('email')
          setError('An account with this email already exists. Log in instead.')
        } else if (/failed to fetch|network/i.test(msg)) {
          setError('Network error. Try again.')
        } else if (error.code === 'weak_password' || /password/i.test(msg)) {
          setInvalidField('password')
          setError(msg)
        } else {
          setError('Could not create account. Please try again.')
        }
        return
      }

      if (data.user?.identities?.length === 0) {
        setInvalidField('email')
        setError('An account with this email already exists. Log in instead.')
        return
      }

      if (data.session) {
        router.push('/dashboard')
      } else {
        setError('Check your email to confirm your account.')
      }
    } catch {
      setError('Network error. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="firstName" className="text-sm font-semibold text-ink-secondary">
          First name
        </label>
        <input
          id="firstName"
          type="text"
          required
          aria-invalid={invalidField === 'firstName'}
          value={firstName}
          onChange={e => {
            setFirstName(e.target.value)
            clearError('firstName')
          }}
          className="px-4 py-3 rounded-xl border border-line bg-surface-muted text-ink-body placeholder:text-subtle text-base focus:outline-none focus:ring-2 focus:ring-turquoise"
          placeholder="Astrid"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="lastName" className="text-sm font-semibold text-ink-secondary">
          Last name
        </label>
        <input
          id="lastName"
          type="text"
          required
          aria-invalid={invalidField === 'lastName'}
          value={lastName}
          onChange={e => {
            setLastName(e.target.value)
            clearError('lastName')
          }}
          className="px-4 py-3 rounded-xl border border-line bg-surface-muted text-ink-body placeholder:text-subtle text-base focus:outline-none focus:ring-2 focus:ring-turquoise"
          placeholder="Lindqvist"
        />
      </div>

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
          minLength={6}
          aria-invalid={invalidField === 'password'}
          value={password}
          onChange={e => {
            setPassword(e.target.value)
            clearError('password')
          }}
          className="px-4 py-3 rounded-xl border border-line bg-surface-muted text-ink-body placeholder:text-subtle text-base focus:outline-none focus:ring-2 focus:ring-turquoise"
          placeholder="Min. 6 characters"
        />
      </div>

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="mt-2 px-6 py-3 bg-coral text-coral-ink font-semibold rounded-full hover:bg-coral/85 transition-colors disabled:opacity-50"
      >
        {loading ? 'Creating account…' : 'Create account'}
      </button>

      <p className="text-center text-sm text-muted">
        Already have an account?{' '}
        <a href="/login" className="text-coral-text hover:underline">
          Log in
        </a>
      </p>
    </form>
  )
}
