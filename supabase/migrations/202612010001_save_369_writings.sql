begin;

alter table public.entries
  add column if not exists writings jsonb not null default '{}'::jsonb;
alter table public.entries enable row level security;

drop policy if exists entries_369_owner on public.entries;
create policy entries_369_owner on public.entries
  as restrictive for all
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists entries_369_authenticated on public.entries;
create policy entries_369_authenticated on public.entries
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.save_369_writing(
  p_date date, p_period text, p_expected integer, p_content text, p_request uuid
) returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  target integer := case p_period when 'morning' then 3 when 'afternoon' then 6 when 'evening' then 9 end;
  saved_count integer;
  period_value public.entries.period%type;
  entry jsonb := jsonb_build_object('text', p_content, 'request', p_request);
  slot text := (p_expected + 1)::text;
begin
  if owner_id is null or p_date is null or target is null
    or p_expected is null or p_expected < 0 or p_expected >= target
    or p_request is null or coalesce(length(btrim(p_content)), 0) not between 1 and 2000 then
    raise exception 'Invalid writing';
  end if;

  period_value := p_period;
  if p_expected = 0 then
    insert into public.entries (user_id, date, period, count, writings)
    values (owner_id, p_date, period_value, 1, jsonb_build_object(slot, entry))
    on conflict (user_id, date, period) do nothing
    returning count into saved_count;
    if saved_count is not null then
      return saved_count;
    end if;
  end if;

  update public.entries
  set count = p_expected + 1, writings = writings || jsonb_build_object(slot, entry)
  where user_id = owner_id and date = p_date and period = period_value and count = p_expected
  returning count into saved_count;

  if saved_count is null then
    select count into saved_count from public.entries
    where user_id = owner_id and date = p_date and period = period_value
      and writings -> slot ->> 'request' = p_request::text;
  end if;

  return saved_count;
end;
$$;

revoke execute on function public.save_369_writing(date, text, integer, text, uuid) from public, anon;
grant execute on function public.save_369_writing(date, text, integer, text, uuid) to authenticated;

commit;
