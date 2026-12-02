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

-- Each user can only see and change their own rows
alter table pets enable row level security;
alter table vaccine_records enable row level security;

create policy "own pets" on pets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own records" on vaccine_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Handy report: overdue vaccines
create or replace view overdue_vaccines with (security_invoker = true) as
select p.pet_id, p.name, p.species, p.owner_name, r.vaccine_name, r.due_date
from vaccine_records r join pets p using (user_id, pet_id)
where r.administered_date is null and r.due_date < current_date;
