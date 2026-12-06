begin;

create table if not exists public.dashboard_quotes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  quotes jsonb not null default '[]'::jsonb check (jsonb_typeof(quotes) = 'array'),
  revision integer not null default 0
);

alter table public.dashboard_quotes enable row level security;
revoke all on public.dashboard_quotes from anon, authenticated;
grant select, insert, update on public.dashboard_quotes to authenticated;

drop policy if exists dashboard_quotes_owner on public.dashboard_quotes;
create policy dashboard_quotes_owner on public.dashboard_quotes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
