-- אליפות המוחות · הקמת בסיס הנתונים ב-Supabase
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

-- ---------- משחקים בזמן אמת: כל משחק נרשם מההתחלה ועד הסוף, והמנהל יכול להתערב ----------
create table if not exists public.sessions (
  id          uuid primary key default gen_random_uuid(),
  secret      uuid not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  ended_at    timestamptz,
  status      text not null default 'live' check (status in ('live', 'ended', 'aborted')),
  mode        text not null check (mode in ('one', 'live', 'code', 'team')),
  n           int  not null check (n between 1 and 50),
  i           int  not null default 0,
  phase       text check (char_length(phase) <= 8),
  names       text[] not null,
  scores      int[]  not null,
  q           text check (char_length(q) <= 300),
  paused      boolean not null default false,
  room        text check (char_length(room) <= 24),
  device      text check (char_length(device) <= 16),
  settings    jsonb not null default '{}'::jsonb,
  log         jsonb not null default '[]'::jsonb
);
create index if not exists sessions_live on public.sessions (status, last_seen desc);
create index if not exists sessions_time on public.sessions (created_at desc);

create table if not exists public.commands (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  session_id  uuid not null references public.sessions(id) on delete cascade,
  kind        text not null check (kind in ('pause', 'resume', 'void', 'msg', 'end', 'score')),
  payload     jsonb not null default '{}'::jsonb,
  done_at     timestamptz
);
create index if not exists commands_pending on public.commands (session_id) where done_at is null;

-- פתיחת משחק: מחזיר מזהה. הסוד נשאר רק בטלפון שפתח, ורק הוא יכול לעדכן את המשחק
create or replace function public.session_start(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_dev text := left(p->>'device', 16); recent int; nm text[]; c int;
begin
  select count(*) into recent from sessions where device = v_dev and created_at > now() - interval '10 minutes';
  if recent >= 30 then raise exception 'rate limit'; end if;
  select coalesce(array_agg(left(btrim(x), 12)), '{}') into nm from jsonb_array_elements_text(coalesce(p->'names', '[]'::jsonb)) x;
  c := coalesce(array_length(nm, 1), 0);
  if c < 1 or c > 12 then raise exception 'bad names'; end if;
  insert into sessions (secret, mode, n, names, scores, room, device, settings)
  values ((p->>'secret')::uuid, p->>'mode', (p->>'n')::int, nm, array_fill(0, array[c]), left(p->>'room', 24), v_dev,
          case when jsonb_typeof(p->'settings') = 'object' then p->'settings' else '{}'::jsonb end)
  returning id into v_id;
  return v_id;
end $$;

-- עדכון שוטף: שאלה נוכחית, ניקוד, שורה ביומן. מחזיר פקודות מנהל שעוד לא בוצעו
create or replace function public.session_tick(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid := (p->>'id')::uuid; s sessions; sc int[];
begin
  select * into s from sessions where id = v_id and secret = (p->>'secret')::uuid;
  if not found then raise exception 'no session'; end if;
  if jsonb_typeof(p->'ack') = 'array' and jsonb_array_length(p->'ack') > 0 then
    update commands set done_at = now() where session_id = v_id and done_at is null
      and id in (select (x)::bigint from jsonb_array_elements_text(p->'ack') x);
  end if;
  if s.status = 'live' then
    if jsonb_typeof(p->'scores') = 'array' then
      select array_agg(least(greatest((x)::int, -999), 9999)) into sc from jsonb_array_elements_text(p->'scores') x;
    end if;
    update sessions set
      last_seen  = now(),
      updated_at = case when p ? 'i' or p ? 'scores' or p ? 'entry' or p ? 'paused' then now() else updated_at end,
      i          = case when p ? 'i' then least(greatest((p->>'i')::int, 0), 50) else i end,
      phase      = coalesce(left(p->>'phase', 8), phase),
      q          = coalesce(left(p->>'q', 300), q),
      scores     = coalesce(sc, scores),
      paused     = coalesce((p->>'paused')::boolean, paused),
      log        = case when jsonb_typeof(p->'entry') = 'object' and jsonb_array_length(log) < 60 then log || jsonb_build_array(p->'entry') else log end
    where id = v_id;
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'payload', c.payload) order by c.id)
                   from commands c where c.session_id = v_id and c.done_at is null), '[]'::jsonb);
end $$;

-- סיום: ניקוד סופי, ואם המשחק נקטע באמצע
create or replace function public.session_end(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid := (p->>'id')::uuid; sc int[];
begin
  if jsonb_typeof(p->'scores') = 'array' then
    select array_agg(least(greatest((x)::int, -999), 9999)) into sc from jsonb_array_elements_text(p->'scores') x;
  end if;
  update sessions set status = case when p->>'status' = 'aborted' then 'aborted' else 'ended' end,
    ended_at = now(), last_seen = now(), updated_at = now(), paused = false, scores = coalesce(sc, scores)
  where id = v_id and secret = (p->>'secret')::uuid and status = 'live';
  update commands set done_at = now() where session_id = v_id and done_at is null;
end $$;

revoke all on function public.session_start(jsonb) from public;
revoke all on function public.session_tick(jsonb)  from public;
revoke all on function public.session_end(jsonb)   from public;
grant execute on function public.session_start(jsonb) to anon, authenticated;
grant execute on function public.session_tick(jsonb)  to anon, authenticated;
grant execute on function public.session_end(jsonb)   to anon, authenticated;

alter table public.sessions enable row level security;
alter table public.commands enable row level security;
drop policy if exists "sessions: admin reads"   on public.sessions;
drop policy if exists "sessions: admin deletes" on public.sessions;
drop policy if exists "sessions: admin updates" on public.sessions;
create policy "sessions: admin reads"   on public.sessions for select to authenticated using (public.is_admin());
create policy "sessions: admin updates" on public.sessions for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "sessions: admin deletes" on public.sessions for delete to authenticated using (public.is_admin());
drop policy if exists "commands: admin all" on public.commands;
create policy "commands: admin all" on public.commands for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- הקשחה: מי יכול להריץ אילו פונקציות ----------
alter function public.jsum(jsonb, jsonb) set search_path = public;
revoke execute on function public.rate_limit() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.jsum(jsonb, jsonb) from public, anon, authenticated;

-- ---------- האדמין ----------
-- החליפו בכתובת המייל של המשתמש שתיצרו ב-Authentication → Users → Add user.
insert into public.admins (email) values ('YOUR-EMAIL@example.com') on conflict do nothing;

-- ===== מצבים לשחקן אחד: נגד המחשב, סולם המיליון, אליפות נושא =====
alter table public.sessions drop constraint if exists sessions_mode_check;
alter table public.sessions add constraint sessions_mode_check check (mode in ('one','live','code','team','cpu','ladder','champ'));

-- אלוף לכל נושא: התוצאה הגבוהה ביותר במשחקי אליפות שהסתיימו (room = שם הנושא)
create or replace function public.champ_board() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(cat, jsonb_build_object('name', name, 'score', score)), '{}'::jsonb) from (
    select distinct on (room) room as cat, names[1] as name, scores[1] as score
    from sessions where mode = 'champ' and status = 'ended' and room is not null
    order by room, scores[1] desc, created_at asc) t;
$$;

-- עשרת הטיפוסים הגבוהים בסולם (scores[1] = מספר השלבים שנשמרו)
create or replace function public.ladder_board() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'step', step, 'at', at) order by step desc, at), '[]'::jsonb) from (
    select * from (select distinct on (names[1]) names[1] as name, scores[1] as step, created_at as at
      from sessions where mode = 'ladder' and status = 'ended'
      order by names[1], scores[1] desc, created_at asc) b
    order by step desc, at asc limit 10) t;
$$;
grant execute on function public.champ_board() to anon, authenticated;
grant execute on function public.ladder_board() to anon, authenticated;

-- ===== טבלאות דירוג: ליגה שבועית, אתגר יומי ויריבויות =====
-- כל שחקן בכל משחק שהסתיים: כמה תשובות נכונות והאם ניצח (שמות ברירת מחדל ומחשב לא נספרים)
create or replace function public.player_games() returns table(sid uuid, at timestamptz, mode text, name text, correct int, won boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.created_at, s.mode, s.names[k],
    (select count(*)::int from jsonb_array_elements(coalesce(s.log, '[]'::jsonb)) e
      where coalesce((e->>'v')::int, 0) = 0 and coalesce((e->'g'->>(k - 1))::numeric, 0) > 0),
    (s.mode in ('one', 'live', 'cpu') and coalesce(array_length(s.names, 1), 0) >= 2 and s.scores[k] is not null
      and s.scores[k] > coalesce((select max(x) from unnest(s.scores) with ordinality u(x, j) where j <> k), -1e9))
  from sessions s, generate_subscripts(s.names, 1) gk(k)
  where s.status = 'ended' and s.mode <> 'team' and not (s.mode = 'cpu' and k > 1)
    and coalesce(s.names[k], '') not in ('', 'אדום', 'כחול', 'ירוק', 'כתום', 'שחקן');
$$;
revoke all on function public.player_games() from public, anon, authenticated;

-- תחילת השבוע (יום ראשון 00:00 שעון ישראל)
create or replace function public.week_start(t timestamptz) returns timestamptz language sql stable set search_path = public as $$
  select ((t at time zone 'Asia/Jerusalem')::date - extract(dow from (t at time zone 'Asia/Jerusalem'))::int)::timestamp at time zone 'Asia/Jerusalem';
$$;

-- ליגת השבוע: נקודה על כל תשובה נכונה, 5 על כל ניצחון. מחזיר גם את אלוף השבוע שעבר ומספר התארים של כל שחקן
create or replace function public.week_board() returns jsonb language sql stable security definer set search_path = public as $$
  with g as (select week_start(at) w, name, correct, won from player_games()),
  t as (select w, name, sum(correct)::int + 5 * count(*) filter (where won)::int pts, sum(correct)::int correct,
               count(*) filter (where won)::int wins, count(*)::int games from g group by w, name),
  champ as (select distinct on (w) w, name, pts from t where w < week_start(now()) and pts > 0 order by w, pts desc, wins desc)
  select jsonb_build_object(
    'start', week_start(now()),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'pts', pts, 'correct', correct, 'wins', wins, 'games', games) order by pts desc, wins desc, name)
                      from (select * from t where w = week_start(now()) order by pts desc, wins desc limit 50) x), '[]'::jsonb),
    'last', (select jsonb_build_object('name', name, 'pts', pts) from champ where w = week_start(now()) - interval '7 days'),
    'titles', coalesce((select jsonb_object_agg(name, n) from (select name, count(*) n from champ group by name) c), '{}'::jsonb));
$$;

-- האתגר היומי: הניסיון הראשון של כל שחקן היום (room = קוד האתגר)
create or replace function public.daily_board(p_room text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'score', score, 'at', at) order by score desc, at), '[]'::jsonb) from (
    select distinct on (names[1]) names[1] name, scores[1] score, created_at at from sessions
    where mode = 'code' and status = 'ended' and room = p_room
      and (created_at at time zone 'Asia/Jerusalem')::date = (now() at time zone 'Asia/Jerusalem')::date
      and coalesce(names[1], '') not in ('', 'שחקן')
    order by names[1], created_at) x;
$$;

-- יריבויות: כל מי ששיחקת נגדו, מהחדש לישן (w ניצחון, l הפסד, t תיקו)
create or replace function public.rivals(p_name text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', opp, 'cpu', cpu, 'res', res, 'at', last) order by n desc, last desc), '[]'::jsonb) from (
    select opp, bool_or(cpu) cpu, count(*) n, max(at) last, jsonb_agg(r order by at desc) res from (
      select s.created_at at, s.names[pb] opp, s.mode = 'cpu' cpu,
        case when s.scores[pa] > s.scores[pb] then 'w' when s.scores[pa] < s.scores[pb] then 'l' else 't' end r
      from sessions s, generate_subscripts(s.names, 1) gi(pa), generate_subscripts(s.names, 1) gj(pb)
      where s.status = 'ended' and s.mode in ('one', 'live', 'cpu') and pa <> pb and s.names[pa] = p_name
        and s.scores[pa] is not null and s.scores[pb] is not null
        and coalesce(s.names[pb], '') not in ('', 'אדום', 'כחול', 'ירוק', 'כתום', 'שחקן') and s.names[pb] <> p_name) y
    group by opp) z;
$$;
grant execute on function public.week_board() to anon, authenticated;
grant execute on function public.daily_board(text) to anon, authenticated;
grant execute on function public.rivals(text) to anon, authenticated;


-- ---------- התראות למנהל: משחק שנפתח או נוסף להיסטוריה ממכשיר שאינו של המנהל ----------
-- ההתראה נשלחת כ-Web Push דרך הפונקציה notify (Edge Function). המפתחות נשמרים בטבלה push_config, שאין אליה גישה מהדפדפן.
create extension if not exists pg_net;

create table if not exists public.admin_devices (
  device      text primary key check (char_length(device) <= 16),
  label       text check (char_length(label) <= 40),
  created_at  timestamptz not null default now()
);
create table if not exists public.push_subs (
  endpoint    text primary key,
  sub         jsonb not null,
  device      text,
  created_at  timestamptz not null default now()
);
create table if not exists public.notify_prefs (
  id          int primary key default 1 check (id = 1),
  on_start    boolean not null default true,
  on_end      boolean not null default true
);
insert into public.notify_prefs (id) values (1) on conflict do nothing;
-- מפתחות: vapid_public, vapid_private, notify_key, fn_url. נקראים רק בשרת (אין מדיניות גישה)
create table if not exists public.push_config (k text primary key, v text not null);

alter table public.admin_devices enable row level security;
alter table public.push_subs     enable row level security;
alter table public.notify_prefs  enable row level security;
alter table public.push_config   enable row level security;
drop policy if exists "admin_devices: admin all" on public.admin_devices;
drop policy if exists "push_subs: admin all"     on public.push_subs;
drop policy if exists "notify_prefs: admin all"  on public.notify_prefs;
create policy "admin_devices: admin all" on public.admin_devices for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "push_subs: admin all"     on public.push_subs     for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "notify_prefs: admin all"  on public.notify_prefs  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- המפתח הציבורי של ההתראות, לדף הניהול
create or replace function public.push_public_key() returns text
language sql stable security definer set search_path = public as $$
  select v from push_config where k = 'vapid_public' and public.is_admin();
$$;

-- שליחה אחת לכל הטלפונים שהפעילו התראות
create or replace function public.push_send(p_title text, p_body text, p_tag text) returns void
language plpgsql security definer set search_path = public as $$
declare v_url text; v_key text;
begin
  if not exists (select 1 from push_subs) then return; end if;
  select v into v_url from push_config where k = 'fn_url';
  select v into v_key from push_config where k = 'notify_key';
  if v_url is null or v_key is null then return; end if;
  perform net.http_post(url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-key', v_key),
    body := jsonb_build_object('title', p_title, 'body', p_body, 'tag', p_tag, 'url', './admin.html'));
end $$;
revoke all on function public.push_send(text, text, text) from public, anon, authenticated;

create or replace function public.push_test() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  perform push_send('🔔 התראת בדיקה', 'ההתראות עובדות. כך תיראה התראה על משחק ממכשיר אחר.', 'test');
end $$;
revoke all on function public.push_test() from public, anon;
grant execute on function public.push_test() to authenticated;

-- תיאור קצר של משחק: מצב, שחקנים, ניקוד
create or replace function public.session_label(s public.sessions, with_scores boolean) returns text
language sql stable set search_path = public as $$
  select coalesce((jsonb_build_object('one','ראש בראש','live','חדר משותף','code','מצב קוד','team','קבוצות','cpu','נגד המחשב','ladder','סולם המיליון','champ','אליפות נושא')->>s.mode), s.mode)
    || ' · ' || coalesce((select string_agg(n || case when with_scores then ' ' || coalesce(s.scores[o]::text, '0') else '' end, ', ' order by o)
                          from unnest(s.names) with ordinality t(n, o)), '')
$$;

create or replace function public.notify_session() returns trigger
language plpgsql security definer set search_path = public as $$
declare pr notify_prefs; b text;
begin
  begin
    if new.device is not null and exists (select 1 from admin_devices where device = new.device) then return new; end if;
    select * into pr from notify_prefs where id = 1;
    if tg_op = 'INSERT' then
      if not coalesce(pr.on_start, true) then return new; end if;
      -- במצב קוד כל שחקן פותח משחק משלו: התראה אחת לכל חדר
      if new.room is not null and new.mode in ('code', 'live', 'team') and exists (
        select 1 from sessions where room = new.room and mode = new.mode and id <> new.id and created_at > now() - interval '15 minutes') then return new; end if;
      b := session_label(new, false) || ' · ' || new.n || ' שאלות' || case when new.mode in ('code','live','team') and new.room is not null then ' · קוד ' || new.room else '' end;
      perform push_send('🎮 משחק התחיל עכשיו', b, 's' || new.id);
    elsif new.status <> 'live' and old.status = 'live' then
      if not coalesce(pr.on_end, true) then return new; end if;
      b := session_label(new, true) || case when new.status = 'aborted' then ' · נקטע בשאלה ' || (coalesce(new.i, 0) + 1) else '' end;
      perform push_send('📜 משחק נוסף להיסטוריה', b, 's' || new.id);
    end if;
  exception when others then null;  -- התראה לעולם לא תפריע למשחק
  end;
  return new;
end $$;

drop trigger if exists sessions_notify_ins on public.sessions;
drop trigger if exists sessions_notify_upd on public.sessions;
create trigger sessions_notify_ins after insert on public.sessions for each row execute function public.notify_session();
create trigger sessions_notify_upd after update of status on public.sessions for each row execute function public.notify_session();

-- מכשירים שנראו לאחרונה, כדי לסמן מה שלך
create or replace function public.recent_devices() returns table(device text, games bigint, last_at timestamptz, names text[])
language sql stable security definer set search_path = public as $$
  select s.device, count(distinct s.id), max(s.created_at),
         (array_agg(distinct x))[1:4]
  from sessions s, unnest(s.names) x
  where public.is_admin() and s.device is not null and s.created_at > now() - interval '60 days'
  group by s.device order by max(s.created_at) desc limit 30;
$$;
grant execute on function public.recent_devices() to authenticated;
-- המפתחות עצמם (vapid_public, vapid_private, vapid_subject, notify_key, fn_url) מוכנסים ל-push_config בנפרד ולא נשמרים כאן.
-- הפונקציה notify (Edge Function) נמצאת ב-supabase/functions/notify/index.ts ונפרסת עם verify_jwt=false.
