begin;

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  period text not null check (period in ('morning', 'afternoon', 'evening')),
  count integer not null default 0,
  unique (user_id, date, period),
  check (count between 0 and case period when 'morning' then 3 when 'afternoon' then 6 else 9 end)
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_text text not null default '',
  bg_image_url text,
  created_at timestamptz not null default now()
);

create index if not exists goals_369_owner_created
  on public.goals (user_id, created_at desc);

create table if not exists public.actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  content text not null,
  unique (user_id, date)
);

create table if not exists public.gratitudes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  content text not null,
  unique (user_id, date)
);

do $$
declare
  table_name text;
begin
  foreach table_name in array array['entries', 'goals', 'actions', 'gratitudes'] loop
    execute format('grant select, insert, update on public.%I to authenticated', table_name);
    execute format('alter table public.%I enable row level security', table_name);
    if table_name = 'entries' then
      continue;
    end if;

    execute format('drop policy if exists steps_369_owner on public.%I', table_name);
    execute format(
      'create policy steps_369_owner on public.%I as restrictive for all
       using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', table_name
    );
    execute format('drop policy if exists steps_369_authenticated on public.%I', table_name);
    execute format(
      'create policy steps_369_authenticated on public.%I for all to authenticated
       using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', table_name
    );
  end loop;
end;
$$;

commit;
