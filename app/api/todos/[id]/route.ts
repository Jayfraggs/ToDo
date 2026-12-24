import { createClient } from '@/lib/supabase-server'
import { NextRequest, NextResponse } from 'next/server'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = await request.json()
  const { completed, title, description, deadline } = body

  if (completed !== undefined && typeof completed !== 'boolean') {
    return NextResponse.json({ error: 'completed must be a boolean' }, { status: 400 })
  }
  if (title !== undefined && (typeof title !== 'string' || title.trim().length < 1 || title.trim().length > 500)) {
    return NextResponse.json({ error: 'title must be between 1 and 500 characters' }, { status: 400 })
  }
  if (description !== undefined && typeof description !== 'string') {
    return NextResponse.json({ error: 'description must be a string' }, { status: 400 })
  }
  if (deadline !== undefined && deadline !== null) {
    if (typeof deadline !== 'string' || Number.isNaN(Date.parse(deadline))) {
      return NextResponse.json({ error: 'deadline must be a valid date string or null' }, { status: 400 })
    }
  }

  const updates: Record<string, unknown> = {}
  if (completed !== undefined) updates.completed = completed
  if (title !== undefined) updates.title = title.trim()
  if (description !== undefined) updates.description = description
  if (deadline !== undefined) updates.deadline = deadline

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'At least one field is required' }, { status: 400 })
  }

  const { data: todo, error } = await supabase
    .from('todos')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return NextResponse.json({ error: 'Todo not found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }

  if (!todo) {
    return NextResponse.json({ error: 'Todo not found' }, { status: 404 })
  }

  return NextResponse.json(todo)
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params

  const { data, error } = await supabase
    .from('todos')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }

  if (!data || data.length === 0) {
    return NextResponse.json({ error: 'Todo not found' }, { status: 404 })
  }

  return new NextResponse(null, { status: 204 })
}
