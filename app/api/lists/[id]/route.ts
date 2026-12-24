import { createClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const { title } = await request.json()

  if (typeof title !== 'string' || title.trim().length < 1 || title.trim().length > 100) {
    return NextResponse.json({ error: 'Title must be between 1 and 100 characters' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('lists')
    .update({ title: title.trim() })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return NextResponse.json({ error: 'List not found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }

  if (!data) {
    return NextResponse.json({ error: 'List not found' }, { status: 404 })
  }

  return NextResponse.json(data)
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params

  // Delete the list (FK is ON DELETE CASCADE; RLS ensures the user can only delete their own)
  const { data, error } = await supabase
    .from('lists')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id')

  if (error) {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }

  if (!data || data.length === 0) {
    return NextResponse.json({ error: 'List not found' }, { status: 404 })
  }

  return new NextResponse(null, { status: 204 })
}
