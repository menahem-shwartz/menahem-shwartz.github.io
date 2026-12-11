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

-- ---------- שחקנים: דירוג וסטטיסטיקה במקום אחד, לכל הטלפונים ----------
-- כל משחק נשלח פעם אחת (במשחק בחדר משותף: רק מהטלפון של מי שיצר אותו), והשרת מעדכן את הדירוג ואת הסטטיסטיקה של כל השחקנים בו.
create table if not exists public.players (
  name        text primary key check (char_length(name) between 1 and 12),
  rating      int  not null default 1000,
  peak        int  not null default 1000,
  rgames      int  not null default 0,
  games       int  not null default 0,
  wins        int  not null default 0,
  correct     int  not null default 0,
  total       int  not null default 0,
  best        int  not null default 0,
  bulls       int  not null default 0,
  streak      int  not null default 0,
  cats        jsonb not null default '{}'::jsonb,
  types       jsonb not null default '{}'::jsonb,
  last_delta  int  not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists players_rating on public.players (rating desc) where rgames > 0;

create table if not exists public.games (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  gkey        text unique not null check (char_length(gkey) <= 40),
  mode        text not null check (mode in ('one', 'live', 'code', 'team')),
  n           int  not null,
  names       text[] not null,
  scores      int[]  not null,
  deltas      int[],
  device      text check (char_length(device) <= 16)
);
create index if not exists games_time on public.games (created_at desc);

-- חיבור של שני מילונים בצורה {נושא: [נכונות, סך הכול]}
create or replace function public.jsum(a jsonb, b jsonb) returns jsonb
language sql immutable as $$
  select coalesce(jsonb_object_agg(k, jsonb_build_array(
    coalesce((a->k->>0)::int, 0) + coalesce((b->k->>0)::int, 0),
    coalesce((a->k->>1)::int, 0) + coalesce((b->k->>1)::int, 0))), '{}'::jsonb)
  from (select jsonb_object_keys(coalesce(a, '{}'::jsonb)) k union select jsonb_object_keys(coalesce(b, '{}'::jsonb))) s;
$$;

-- מקבל משחק אחד, מעדכן דירוג (Elo) וסטטיסטיקה, ומחזיר לכל שחקן: דירוג לפני ואחרי, שינוי ומקום בטבלה
create or replace function public.submit_game(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_mode text := p->>'mode';
  v_n    int  := (p->>'n')::int;
  v_key  text := p->>'key';
  v_dev  text := left(p->>'device', 16);
  pl     jsonb := p->'players';
  cnt    int := coalesce(jsonb_array_length(p->'players'), 0);
  v_rated boolean;
  nm text; sc int; x jsonb; cur public.players;
  names text[] := '{}'; scores int[] := '{}'; ratings int[] := '{}'; rg int[] := '{}'; deltas int[] := '{}'; rbs int[] := '{}';
  d float; e float; a float; k int; i int; j int; mx int; recent int; c int; t int;
  res jsonb := '[]'::jsonb;
begin
  if v_mode not in ('one', 'live', 'code', 'team') then raise exception 'bad mode'; end if;
  if v_n not in (10, 15, 20) then raise exception 'bad n'; end if;
  if cnt < 1 or cnt > 12 then raise exception 'bad players'; end if;
  if v_key is null or char_length(v_key) not between 6 and 40 then raise exception 'bad key'; end if;
  if exists (select 1 from games where gkey = v_key) then return jsonb_build_object('dup', true); end if;
  select count(*) into recent from games where device = v_dev and created_at > now() - interval '10 minutes';
  if recent >= 15 then raise exception 'rate limit'; end if;

  for i in 0 .. cnt - 1 loop
    nm := left(btrim(pl->i->>'name'), 12);
    sc := (pl->i->>'score')::int;
    if nm is null or nm = '' or sc not between -300 and 600 then raise exception 'bad player'; end if;
    if nm = any(names) then raise exception 'duplicate name'; end if;
    insert into players (name) values (nm) on conflict (name) do nothing;
    select * into cur from players where name = nm for update;
    names := names || nm; scores := scores || sc; ratings := ratings || cur.rating; rg := rg || cur.rgames;
  end loop;
  v_rated := v_mode in ('one', 'live') and cnt >= 2;
  -- המקום של כל שחקן לפני המשחק, כדי להראות כמה מקומות עלה או ירד
  for i in 1 .. cnt loop
    rbs := rbs || (select count(*) + 1 from players o where o.rgames > 0 and o.name <> names[i] and o.rating > ratings[i])::int;
  end loop;
  select max(s) into mx from unnest(scores) s;

  for i in 1 .. cnt loop
    d := 0;
    if v_rated then
      k := case when rg[i] < 10 then 40 else 24 end;
      for j in 1 .. cnt loop
        if j <> i then
          e := 1.0 / (1 + power(10, (ratings[j] - ratings[i]) / 400.0));
          a := case when scores[i] > scores[j] then 1 when scores[i] = scores[j] then 0.5 else 0 end;
          d := d + k * (a - e) / (cnt - 1);
        end if;
      end loop;
    end if;
    deltas := deltas || round(d)::int;
    x := pl->(i - 1);
    c := least(greatest(coalesce((x->>'correct')::int, 0), 0), v_n);
    t := least(greatest(coalesce((x->>'total')::int, 0), c), v_n);
    update players set
      rating     = greatest(100, rating + round(d)::int),
      peak       = greatest(peak, rating + round(d)::int),
      rgames     = rgames + (case when v_rated then 1 else 0 end),
      games      = games + 1,
      wins       = wins + (case when cnt >= 2 and scores[i] = mx and (select count(*) from unnest(scores) s where s = mx) = 1 then 1 else 0 end),
      correct    = correct + c,
      total      = total + t,
      best       = greatest(best, scores[i]),
      bulls      = bulls + (case when (x->>'bull')::boolean then 1 else 0 end),
      streak     = greatest(streak, least(coalesce((x->>'streak')::int, 0), v_n)),
      cats       = case when jsonb_typeof(x->'cats') = 'object' then jsum(cats, x->'cats') else cats end,
      types      = case when jsonb_typeof(x->'types') = 'object' then jsum(types, x->'types') else types end,
      last_delta = round(d)::int,
      updated_at = now()
    where name = names[i];
  end loop;

  insert into games (gkey, mode, n, names, scores, deltas, device) values (v_key, v_mode, v_n, names, scores, deltas, v_dev);

  for i in 1 .. cnt loop
    select * into cur from players where name = names[i];
    res := res || jsonb_build_object('name', cur.name, 'before', ratings[i], 'rating', cur.rating, 'delta', deltas[i],
      'rgames', cur.rgames, 'rated', v_rated,
      'rank', (select count(*) + 1 from players o where o.rgames > 0 and o.rating > cur.rating),
      'of', (select count(*) from players o where o.rgames > 0),
      'rankBefore', rbs[i]);
  end loop;
  return jsonb_build_object('players', res);
end $$;
revoke all on function public.submit_game(jsonb) from public;
grant execute on function public.submit_game(jsonb) to anon, authenticated;

alter table public.players enable row level security;
alter table public.games   enable row level security;
drop policy if exists "players: everyone reads"  on public.players;
drop policy if exists "players: admin updates"   on public.players;
drop policy if exists "players: admin deletes"   on public.players;
create policy "players: everyone reads" on public.players for select to anon, authenticated using (true);
create policy "players: admin updates"  on public.players for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "players: admin deletes"  on public.players for delete to authenticated using (public.is_admin());
drop policy if exists "games: everyone reads" on public.games;
drop policy if exists "games: admin deletes"  on public.games;
create policy "games: everyone reads" on public.games for select to anon, authenticated using (true);
create policy "games: admin deletes"  on public.games for delete to authenticated using (public.is_admin());

-- ---------- הקשחה: מי יכול להריץ אילו פונקציות ----------
alter function public.jsum(jsonb, jsonb) set search_path = public;
revoke execute on function public.rate_limit() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.jsum(jsonb, jsonb) from public, anon, authenticated;

-- ---------- האדמין ----------
-- החליפו בכתובת המייל של המשתמש שתיצרו ב-Authentication → Users → Add user.
insert into public.admins (email) values ('YOUR-EMAIL@example.com') on conflict do nothing;
