import type { SupabaseClient } from '@supabase/supabase-js'
import type { List } from '@/lib/types'

export async function getListsWithOpenCounts(
  supabase: SupabaseClient,
  userId: string
): Promise<{ lists: List[]; error: unknown }> {
  const { data: lists, error: listsError } = await supabase
    .from('lists')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (listsError) {
    return { lists: [], error: listsError }
  }

  if (!lists || lists.length === 0) {
    return { lists: [], error: null }
  }

  // RLS scopes todos to the authenticated user
  const { data: openTodos, error: todosError } = await supabase
    .from('todos')
    .select('list_id')
    .eq('completed', false)

  if (todosError) {
    return { lists: [], error: todosError }
  }

  const counts = new Map<string, number>()
  for (const row of openTodos ?? []) {
    counts.set(row.list_id, (counts.get(row.list_id) ?? 0) + 1)
  }

  return {
    lists: lists.map(list => ({
      ...list,
      open_count: counts.get(list.id) ?? 0,
    })) as List[],
    error: null,
  }
}
