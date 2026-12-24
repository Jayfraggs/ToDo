import { createClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

export async function GET() {
  const supabase = await createClient()

  // Step 1: verify session — reject unauthenticated requests
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Step 2: query only this user's lists
  // Supabase RLS enforces user_id filtering at the DB level,
  // but we also filter explicitly here as a safety net
  const { data: lists, error } = await supabase
    .from('lists')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })

  if (error) {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }

  // Step 3: return the results
  return NextResponse.json(lists)
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { title } = await request.json()

  if (typeof title !== 'string' || title.trim().length < 1 || title.trim().length > 100) {
    return NextResponse.json({ error: 'Title must be between 1 and 100 characters' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('lists')
    .insert({ title: title.trim(), user_id: user.id })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }

  return NextResponse.json(data, { status: 201 })
}
