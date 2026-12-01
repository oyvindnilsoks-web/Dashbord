-- Felles lagring for Julehighscore (public/highscore/) i Supabase-prosjektet ifsjiuyfblsfozmvdett (EU).
-- Egen tabell, uavhengig av GloseMester. Kjøres direkte (SQL-editor / execute_sql), ikke som
-- GloseMester-migrering, så GloseMesters migreringshistorikk ikke blandes.
--
-- Sikkerhet: tabellen har RLS uten policyer, så ingen kan lese eller skrive den direkte.
-- Alle kommer inn via tre SECURITY DEFINER-funksjoner:
--   tavla_highscore_hent(tavle)                         – alle kan lese tavla (uten PIN)
--   tavla_highscore_sjekk_pin(tavle, pin)               – låser opp redigering
--   tavla_highscore_lagre(tavle, pin, data, versjon, ny_pin) – lagrer hele tavla
-- PIN lagres som bcrypt-hash. Etter 5 feil på rad er tavla låst for endringer i 10 minutter.
-- Versjon hindrer at to voksne overskriver hverandre (den siste får «konflikt» og henter på nytt).

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.tavla_highscore (
  tavle text primary key check (tavle ~ '^[a-z0-9-]{1,40}$'),
  data jsonb not null default '{}'::jsonb,
  pin_hash text not null,
  versjon integer not null default 1,
  feil_forsok integer not null default 0,
  laast_til timestamptz,
  oppdatert timestamptz not null default now()
);

alter table public.tavla_highscore enable row level security;
revoke all on public.tavla_highscore from anon, authenticated;

-- Intern: sjekker PIN med sperre. Returnerer 'ok', 'feil', 'laast' eller 'ukjent'.
create or replace function public.tavla_highscore_pin_status(p_tavle text, p_pin text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r public.tavla_highscore%rowtype;
begin
  select * into r from public.tavla_highscore where tavle = p_tavle for update;
  if not found then
    return 'ukjent';
  end if;
  if r.laast_til is not null and r.laast_til > now() then
    return 'laast';
  end if;
  if r.pin_hash = crypt(coalesce(p_pin, ''), r.pin_hash) then
    update public.tavla_highscore set feil_forsok = 0, laast_til = null where tavle = p_tavle;
    return 'ok';
  end if;
  update public.tavla_highscore
     set feil_forsok = case when r.feil_forsok + 1 >= 5 then 0 else r.feil_forsok + 1 end,
         laast_til = case when r.feil_forsok + 1 >= 5 then now() + interval '10 minutes' else null end
   where tavle = p_tavle;
  return 'feil';
end;
$$;

revoke all on function public.tavla_highscore_pin_status(text, text) from public, anon, authenticated;

create or replace function public.tavla_highscore_hent(p_tavle text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('data', data, 'versjon', versjon, 'oppdatert', oppdatert)
    from public.tavla_highscore where tavle = p_tavle;
$$;

create or replace function public.tavla_highscore_sjekk_pin(p_tavle text, p_pin text)
returns text
language sql
security definer
set search_path = public
as $$
  select public.tavla_highscore_pin_status(p_tavle, p_pin);
$$;

create or replace function public.tavla_highscore_lagre(p_tavle text, p_pin text, p_data jsonb, p_versjon integer, p_ny_pin text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  status text;
  naa integer;
begin
  status := public.tavla_highscore_pin_status(p_tavle, p_pin);
  if status <> 'ok' then
    return jsonb_build_object('ok', false, 'feil', status);
  end if;
  if jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 100000
     or jsonb_typeof(coalesce(p_data->'students', '[]'::jsonb)) <> 'array'
     or jsonb_array_length(coalesce(p_data->'students', '[]'::jsonb)) > 300 then
    return jsonb_build_object('ok', false, 'feil', 'ugyldig');
  end if;
  if p_ny_pin is not null and p_ny_pin !~ '^[0-9]{4,8}$' then
    return jsonb_build_object('ok', false, 'feil', 'ugyldig_pin');
  end if;
  select versjon into naa from public.tavla_highscore where tavle = p_tavle;
  if naa <> p_versjon then
    return jsonb_build_object('ok', false, 'feil', 'konflikt', 'versjon', naa);
  end if;
  update public.tavla_highscore
     set data = p_data - 'pin',
         versjon = versjon + 1,
         oppdatert = now(),
         pin_hash = case when p_ny_pin is null then pin_hash else crypt(p_ny_pin, gen_salt('bf')) end
   where tavle = p_tavle;
  return jsonb_build_object('ok', true, 'versjon', naa + 1);
end;
$$;

grant execute on function public.tavla_highscore_hent(text) to anon, authenticated;
grant execute on function public.tavla_highscore_sjekk_pin(text, text) to anon, authenticated;
grant execute on function public.tavla_highscore_lagre(text, text, jsonb, integer, text) to anon, authenticated;

-- Tavla for Cork7-konkurransen. Start-PIN 1224 (bytt den i redigeringsmodus).
insert into public.tavla_highscore (tavle, pin_hash)
values ('cork7-7trinn', extensions.crypt('1224', extensions.gen_salt('bf')))
on conflict (tavle) do nothing;
