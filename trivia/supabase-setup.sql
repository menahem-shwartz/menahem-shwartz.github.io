-- קרב מוחות · הקמת בסיס הנתונים ב-Supabase
-- מריצים פעם אחת: Supabase → SQL Editor → New query → מדביקים את כל הקובץ → Run.
-- בסוף הקובץ יש שורה שמגדירה מי האדמין. החליפו בה את כתובת המייל שלכם.

-- ---------- טבלת שיאים ----------
create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text    not null check (char_length(name) between 1 and 12),
  score       int     not null check (score between -200 and 450),
  n           int     not null check (n in (10, 15, 20)),
  correct     int     not null check (correct between 0 and 20),
  mode        text    not null check (mode in ('one', 'live', 'code', 'team')),
  diff        int     not null default 0 check (diff between 0 and 6),
  pen         boolean not null default false,
  topics      int     not null default 0 check (topics between 0 and 60),
  device      text    check (char_length(device) <= 16),
  check (correct <= n)
);
create index if not exists scores_board on public.scores (n, score desc);
create index if not exists scores_time  on public.scores (created_at desc);

-- ---------- דיווחים על שאלות ----------
create table if not exists public.reports (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  qid         text not null check (char_length(qid) <= 16),
  question    text not null check (char_length(question) <= 400),
  answer      text check (char_length(answer) <= 200),
  cat         text check (char_length(cat) <= 60),
  kind        text not null check (kind in ('wrong', 'multi', 'typo', 'topic', 'old', 'other')),
  note        text check (char_length(note) <= 500),
  device      text check (char_length(device) <= 16),
  status      text not null default 'open' check (status in ('open', 'fixed', 'rejected'))
);
create index if not exists reports_open on public.reports (status, created_at desc);

-- ---------- אדמינים ----------
create table if not exists public.admins (email text primary key);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- ---------- הגבלת קצב פשוטה נגד הצפה ----------
create or replace function public.rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare recent int;
begin
  if new.device is null then return new; end if;
  execute format('select count(*) from public.%I where device = $1 and created_at > now() - interval ''10 minutes''', tg_table_name)
    into recent using new.device;
  if recent >= 20 then raise exception 'rate limit'; end if;
  return new;
end $$;
drop trigger if exists scores_rate on public.scores;
create trigger scores_rate before insert on public.scores for each row execute function public.rate_limit();
drop trigger if exists reports_rate on public.reports;
create trigger reports_rate before insert on public.reports for each row execute function public.rate_limit();

-- ---------- הרשאות (RLS) ----------
alter table public.scores  enable row level security;
alter table public.reports enable row level security;
alter table public.admins  enable row level security;

drop policy if exists "scores: everyone reads"   on public.scores;
drop policy if exists "scores: everyone adds"    on public.scores;
drop policy if exists "scores: admin deletes"    on public.scores;
create policy "scores: everyone reads" on public.scores for select to anon, authenticated using (true);
create policy "scores: everyone adds"  on public.scores for insert to anon, authenticated with check (true);
create policy "scores: admin deletes"  on public.scores for delete to authenticated using (public.is_admin());

drop policy if exists "reports: everyone adds"   on public.reports;
drop policy if exists "reports: admin reads"     on public.reports;
drop policy if exists "reports: admin updates"   on public.reports;
drop policy if exists "reports: admin deletes"   on public.reports;
create policy "reports: everyone adds"  on public.reports for insert to anon, authenticated with check (status = 'open');
create policy "reports: admin reads"    on public.reports for select to authenticated using (public.is_admin());
create policy "reports: admin updates"  on public.reports for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "reports: admin deletes"  on public.reports for delete to authenticated using (public.is_admin());

drop policy if exists "admins: admin reads" on public.admins;
create policy "admins: admin reads" on public.admins for select to authenticated using (public.is_admin());

-- ---------- האדמין ----------
-- החליפו בכתובת המייל של המשתמש שתיצרו ב-Authentication → Users → Add user.
insert into public.admins (email) values ('YOUR-EMAIL@example.com') on conflict do nothing;
