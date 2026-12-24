import { createClient } from '@/lib/supabase-server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const listId = request.nextUrl.searchParams.get('list_id')

  if (!listId) {
    return NextResponse.json({ error: 'list_id is required' }, { status: 400 })
  }

  // Verify the list exists and belongs to the authenticated user
  // This prevents users from accessing todos from lists they don't own
  const { data: list } = await supabase
    .from('lists')
    .select('id')
    .eq('id', listId)
    .eq('user_id', user.id)
    .single()

  if (!list) {
    return NextResponse.json({ error: 'List not found' }, { status: 404 })
  }

  // Fetch todos for the verified list in chronological order
  const { data: todos, error } = await supabase
    .from('todos')
    .select('*')
    .eq('list_id', listId)
    .order('created_at', { ascending: true })

  if (error) {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }

  return NextResponse.json(todos)
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { title, list_id } = await request.json()

  if (typeof title !== 'string' || title.trim().length < 1 || title.trim().length > 500) {
    return NextResponse.json({ error: 'title must be between 1 and 500 characters' }, { status: 400 })
  }

  if (typeof list_id !== 'string' || !list_id) {
    return NextResponse.json({ error: 'list_id is required' }, { status: 400 })
  }

  const { data: list } = await supabase
    .from('lists')
    .select('id')
    .eq('id', list_id)
    .eq('user_id', user.id)
    .single()

  if (!list) {
    return NextResponse.json({ error: 'List not found' }, { status: 404 })
  }

  const { data: todo, error } = await supabase
    .from('todos')
    .insert({ title: title.trim(), list_id })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }

  return NextResponse.json(todo, { status: 201 })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const listId = request.nextUrl.searchParams.get('list_id')
  const completed = request.nextUrl.searchParams.get('completed')

  if (!listId) {
    return NextResponse.json({ error: 'list_id is required' }, { status: 400 })
  }

  if (completed !== 'true') {
    return NextResponse.json({ error: 'completed=true is required' }, { status: 400 })
  }

  const { data: list } = await supabase
    .from('lists')
    .select('id')
    .eq('id', listId)
    .eq('user_id', user.id)
    .single()

  if (!list) {
    return NextResponse.json({ error: 'List not found' }, { status: 404 })
  }

  const { error } = await supabase
    .from('todos')
    .delete()
    .eq('list_id', listId)
    .eq('completed', true)

  if (error) {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }

  return new NextResponse(null, { status: 204 })
}
