-- Pushes go high only for a ring the phone can't otherwise learn of in time. The phone wakes 15 minutes
-- before each ring it holds (RefreshWake) and, after each refresh, writes the rings it holds for the
-- next day to its push_devices row; the push function compares those with the rings the rows give
-- (push_rings). Days run midnight to midnight: the day-start hour is no longer read.

-- The ring instants (epoch ms) the phone held at its last refresh, over the next 24 hours, and when it
-- wrote them; null until a phone running this build has refreshed
alter table push_devices
  add column known_rings jsonb,
  add column rings_reported_at timestamptz;

-- The user's rings from now to `horizon` ahead: their own alarms, routine alarms and deadline alarms,
-- less the rings skipped and the routines ticked that day. Meal reminders are not read, so a new one
-- never makes a push high. Times are read in the user's zone, as UTC until a device has written one.
create function push_rings(uid uuid, horizon interval) returns setof timestamptz
language sql stable security definer set search_path = '' as $$
  with zone as (
    select coalesce(s.time_zone, 'UTC') as tz
    from (select 1) one left join public.user_settings s on s.user_id = uid
  ),
  -- Calendar dates in the user's zone from yesterday to a day past the horizon
  days as (
    select (now() at time zone zone.tz)::date + k as day, zone.tz
    from zone, generate_series(-1, 1 + extract(day from horizon)::int) k
  ),
  skipped as (
    select key from public.alarm_skips where user_id = uid and skipped
  ),
  rings as (
    select (days.day + a.time) at time zone days.tz as ring_at
    from days, public.alarms a
    where a.user_id = uid and a.enabled and a.time is not null and to_char(days.day, 'Dy') = any (a.weekdays)
      and format('alarm:%s@%s', a.id, days.day) not in (select key from skipped)
    union all
    select (days.day + r.time) at time zone days.tz
    from days, public.routines r
    where r.user_id = uid and r.alarm <> 'none' and r.time is not null and to_char(days.day, 'Dy') = any (r.weekdays)
      and format('routine:%s@%s', r.id, days.day) not in (select key from skipped)
      and not exists (select 1 from public.routine_checks c where c.routine_id = r.id and c.date = days.day and c.checked)
    union all
    select a.at
    from public.alarms a
    where a.user_id = uid and a.enabled and a.at is not null
      and format('alarm:%s@%s', a.id, (extract(epoch from a.at) * 1000)::bigint) not in (select key from skipped)
    union all
    select (d.due_date + d.alarm_time) at time zone zone.tz
    from public.deadlines d, zone
    where d.user_id = uid and d.done_at is null and d.alarm_time is not null
      and format('deadline:%s@%s', d.id, d.due_date) not in (select key from skipped)
  )
  select ring_at from rings where ring_at between now() and now() + horizon
$$;

revoke all on function push_rings(uuid, interval) from public, anon, authenticated;
grant execute on function push_rings(uuid, interval) to service_role;

-- As before, for phones on a build that doesn't write known_rings, without the day-start hour
create or replace function push_ring_due_soon(uid uuid, horizon interval) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.push_rings(uid, horizon))
$$;
