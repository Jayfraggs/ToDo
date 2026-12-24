export type List = {
  id: string
  user_id: string
  title: string
  created_at: string
  open_count: number
}

export type Todo = {
  id: string
  list_id: string
  title: string
  completed: boolean
  created_at: string
  description?: string | null
  deadline?: string | null
}
