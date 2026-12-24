-- =====================================================================
-- To-do app schema for a FRESH Supabase project.
-- Run once in: Supabase Dashboard -> SQL Editor -> New query -> Run.
-- Re-running on a non-empty project will error on "already exists".
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name  text,
  created_at timestamptz not null default now()
);

create table public.lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid()
             references auth.users(id) on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 100),
  created_at timestamptz not null default now()
);
create index lists_user_id_idx on public.lists (user_id);

create table public.todos (
  id          uuid primary key default gen_random_uuid(),
  list_id     uuid not null references public.lists(id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 500),
  completed   boolean not null default false,
  description text,
  deadline    timestamptz,
  created_at  timestamptz not null default now()
);
create index todos_list_id_idx on public.todos (list_id);

-- ---------- Privileges (explicit, in case the project does not auto-grant) --

revoke all on public.profiles, public.lists, public.todos from anon;
grant select, update           on public.profiles to authenticated;
grant select, insert, update, delete on public.lists  to authenticated;
grant select, insert, update, delete on public.todos  to authenticated;

-- ---------- Row Level Security ----------------------------------------

alter table public.profiles enable row level security;
alter table public.lists    enable row level security;
alter table public.todos    enable row level security;

-- profiles: a user sees and edits only their own row (rows are created by trigger)
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- lists: owner only
create policy lists_select_own on public.lists
  for select to authenticated using (user_id = (select auth.uid()));
create policy lists_insert_own on public.lists
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy lists_update_own on public.lists
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy lists_delete_own on public.lists
  for delete to authenticated using (user_id = (select auth.uid()));

-- todos: allowed only when the parent list belongs to the caller.
-- WITH CHECK on update also stops moving a todo into someone else's list.
create policy todos_select_own on public.todos
  for select to authenticated using (
    exists (select 1 from public.lists l
            where l.id = todos.list_id and l.user_id = (select auth.uid())));
create policy todos_insert_own on public.todos
  for insert to authenticated with check (
    exists (select 1 from public.lists l
            where l.id = todos.list_id and l.user_id = (select auth.uid())));
create policy todos_update_own on public.todos
  for update to authenticated
  using (
    exists (select 1 from public.lists l
            where l.id = todos.list_id and l.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.lists l
            where l.id = todos.list_id and l.user_id = (select auth.uid())));
create policy todos_delete_own on public.todos
  for delete to authenticated using (
    exists (select 1 from public.lists l
            where l.id = todos.list_id and l.user_id = (select auth.uid())));

-- ---------- Profile row on signup -------------------------------------
-- Reads first_name / last_name passed as signUp options.data from the app.

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name, last_name)
  values (
    new.id,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Account deletion RPC (called by /api/profile DELETE) ------
-- Deleting the auth user cascades to profiles, lists and todos via the FKs.

create function public.delete_user()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_user() from public, anon;
grant  execute on function public.delete_user() to authenticated;
