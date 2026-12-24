import { createClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const supabase = await createClient()
    await supabase.from('profiles').select('id').limit(1)
  } catch {
    // Intentionally swallow errors so this endpoint never leaks internals
  }

  return NextResponse.json({ ok: true })
}
