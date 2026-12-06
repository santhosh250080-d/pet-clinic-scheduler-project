-- Run this in Supabase: SQL Editor -> New query -> paste -> Run

create table if not exists pets (
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pet_id         text not null,
  species        text not null check (species in ('Dog','Cat','Bird')),
  name           text not null,
  dob            date not null check (dob <= current_date),
  weight_kg      numeric not null check (weight_kg > 0),
  owner_name     text not null,
  owner_phone    text,
  breed          text,
  outdoor_active boolean,
  coat_type      text,
  indoor_only    boolean,
  avian_species  text,
  wings_clipped  boolean,
  primary key (user_id, pet_id)
);

create table if not exists vaccine_records (
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rec_id            text not null,
  pet_id            text not null,
  vaccine_name      text not null,
  core              boolean not null default false,
  due_date          date not null,
  administered_date date,
  vet_remarks       text,
  primary key (user_id, rec_id),
  foreign key (user_id, pet_id) references pets(user_id, pet_id) on delete cascade
);

-- Private change marker used to notify this user's other signed-in devices.
create table if not exists user_sync_state (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  changed_at timestamptz not null default now()
);

-- Each user can only see and change their own rows
alter table pets enable row level security;
alter table vaccine_records enable row level security;
alter table user_sync_state enable row level security;

drop policy if exists "own pets" on pets;
create policy "own pets" on pets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own records" on vaccine_records;
create policy "own records" on vaccine_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "read own sync state" on user_sync_state;
create policy "read own sync state" on user_sync_state
  for select using (auth.uid() = user_id);
grant select on public.user_sync_state to authenticated;

-- Replace one user's snapshot atomically so a failed insert cannot erase their old data.
create or replace function public.replace_my_pet_data(pets_payload jsonb, records_payload jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  delete from public.pets where user_id = v_user_id;

  insert into public.pets (
    user_id, pet_id, species, name, dob, weight_kg, owner_name, owner_phone,
    breed, outdoor_active, coat_type, indoor_only, avian_species, wings_clipped
  )
  select v_user_id, x.pet_id, x.species, x.name, x.dob, x.weight_kg, x.owner_name, x.owner_phone,
    x.breed, x.outdoor_active, x.coat_type, x.indoor_only, x.avian_species, x.wings_clipped
  from jsonb_to_recordset(coalesce(pets_payload, '[]'::jsonb)) as x(
    pet_id text, species text, name text, dob date, weight_kg numeric, owner_name text, owner_phone text,
    breed text, outdoor_active boolean, coat_type text, indoor_only boolean, avian_species text, wings_clipped boolean
  );

  insert into public.vaccine_records (
    user_id, rec_id, pet_id, vaccine_name, core, due_date, administered_date, vet_remarks
  )
  select v_user_id, x.rec_id, x.pet_id, x.vaccine_name, x.core, x.due_date, x.administered_date, x.vet_remarks
  from jsonb_to_recordset(coalesce(records_payload, '[]'::jsonb)) as x(
    rec_id text, pet_id text, vaccine_name text, core boolean, due_date date, administered_date date, vet_remarks text
  );

  insert into public.user_sync_state (user_id, changed_at)
  values (v_user_id, now())
  on conflict (user_id) do update set changed_at = excluded.changed_at;
end;
$$;

revoke all on function public.replace_my_pet_data(jsonb, jsonb) from public, anon;
grant execute on function public.replace_my_pet_data(jsonb, jsonb) to authenticated;

-- Realtime publishes only a per-user change marker, never another user's pet data.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'user_sync_state'
  ) then
    alter publication supabase_realtime add table public.user_sync_state;
  end if;
end;
$$;

-- Handy report: overdue vaccines
create or replace view overdue_vaccines with (security_invoker = true) as
select p.pet_id, p.name, p.species, p.owner_name, r.vaccine_name, r.due_date
from vaccine_records r join pets p using (user_id, pet_id)
where r.administered_date is null and r.due_date < current_date;
