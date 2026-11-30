-- ════════════════════════════════════════════════════════════════════
--  ÉTAPE 2 — ADRESSES DE LIVRAISON PARTAGÉES (« commandes »)
--  À coller une seule fois dans Supabase → SQL Editor → Run.
--
--  • Toutes les adresses d'un restaurant sont visibles par son patron et
--    par tous ses livreurs (aucune attribution, aucun bouton « accepter »).
--  • Le patron ET les livreurs peuvent ajouter une adresse.
--  • Une adresse ne peut JAMAIS être supprimée : on peut seulement l'annuler.
--  • Les changements de statut sont contrôlés par la base elle-même
--    (déclencheur orders_guard), pas seulement par l'écran.
-- ════════════════════════════════════════════════════════════════════

-- Fuseau horaire du restaurant : sert à calculer la « journée de travail »
-- (qui change à 5 h du matin, comme dans l'application actuelle).
alter table public.restaurants
  add column timezone text not null default 'America/Toronto'
  check (length(timezone) between 1 and 64);

create type public.order_status as enum ('nouvelle', 'en_cours', 'livree', 'annulee');

create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants (id) on delete restrict,
  -- Journée de travail et numéro du jour (#1, #2…) : calculés par la base
  work_date      date not null,
  number         integer not null check (number > 0),
  address        text not null check (length(trim(address)) between 3 and 300),
  customer_name  text check (customer_name is null or length(customer_name) <= 80),
  phone          text check (phone is null or length(phone) <= 30),
  note           text check (note is null or length(note) <= 500),
  -- Position (facultative, utilisée par la carte à l'étape 4)
  lat            double precision check (lat between -90 and 90),
  lng            double precision check (lng between -180 and 180),
  status         public.order_status not null default 'nouvelle',
  created_by     uuid references public.profiles (id) on delete set null,
  -- Livreur qui a passé l'adresse « En cours » puis « Livrée » (pas une attribution)
  driver_id      uuid references public.profiles (id) on delete set null,
  started_at     timestamptz,
  delivered_at   timestamptz,
  cancelled_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint orders_number_unique unique (restaurant_id, work_date, number)
);
create index orders_restaurant_day_idx on public.orders (restaurant_id, work_date);
create index orders_driver_idx on public.orders (driver_id);

-- ───────────── Création : numéro du jour, auteur, statut de départ ─────────────
create function public.orders_before_insert() returns trigger
language plpgsql set search_path = '' as $$
declare tz text;
begin
  select timezone into tz from public.restaurants where id = new.restaurant_id;
  if tz is null then raise exception 'Restaurant introuvable'; end if;

  new.work_date    := ((now() at time zone tz) - interval '5 hours')::date;
  new.created_by   := coalesce(auth.uid(), new.created_by);
  new.status       := 'nouvelle';
  new.driver_id    := null;
  new.started_at   := null;
  new.delivered_at := null;
  new.cancelled_at := null;
  new.created_at   := now();
  new.updated_at   := now();
  new.address      := trim(new.address);

  -- Numéro suivant du jour (verrou : deux ajouts simultanés n'ont pas le même numéro)
  perform pg_advisory_xact_lock(hashtext(new.restaurant_id::text || new.work_date::text));
  select coalesce(max(number), 0) + 1 into new.number
    from public.orders where restaurant_id = new.restaurant_id and work_date = new.work_date;
  return new;
end $$;

create trigger orders_insert before insert on public.orders
  for each row execute function public.orders_before_insert();

-- ───────────── Modification : qui peut faire quoi ─────────────
--  Livreur :
--    Nouvelle → En cours / Livrée      (devient le livreur de cette adresse)
--    En cours → Livrée / Nouvelle      (seulement si c'est lui qui l'a en cours)
--    Livrée   → En cours               (corriger une erreur, seulement les siennes)
--    Annuler ou réactiver : NON (patron uniquement)
--    Corriger l'adresse, le client, la note : seulement celles qu'il a créées
--    et encore « Nouvelle ».
--  Patron : tout, y compris annuler, réactiver et choisir le livreur.
create function public.orders_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  me   uuid := auth.uid();
  role public.user_role;
begin
  -- Ces informations ne changent jamais
  new.id := old.id;  new.restaurant_id := old.restaurant_id;
  new.work_date := old.work_date;  new.number := old.number;
  new.created_by := old.created_by;  new.created_at := old.created_at;
  new.updated_at := now();
  new.address := trim(new.address);

  -- Fonction serveur (clé secrète) ou super-utilisateur : pas de contrôle de rôle
  if me is null then return new; end if;

  role := public.my_role();
  if role is null then raise exception 'Compte inactif'; end if;

  if role = 'livreur' then
    if (new.address, new.customer_name, new.phone, new.note, new.lat, new.lng)
       is distinct from (old.address, old.customer_name, old.phone, old.note, old.lat, old.lng)
       and not (old.created_by = me and old.status = 'nouvelle') then
      raise exception 'Seul le patron peut modifier cette adresse';
    end if;

    if new.status is distinct from old.status then
      if new.status = 'annulee' or old.status = 'annulee' then
        raise exception 'Seul le patron peut annuler ou réactiver une adresse';
      elsif old.status = 'nouvelle' then
        new.driver_id := me;                       -- nouvelle → en cours / livrée
      elsif old.driver_id is distinct from me then
        raise exception 'Cette adresse est prise en charge par un autre livreur';
      end if;
    end if;
    -- Un livreur ne peut jamais choisir le livreur d'une adresse
    if new.status = old.status then new.driver_id := old.driver_id; end if;

  elsif role in ('patron', 'admin') then
    -- Le livreur choisi doit être un livreur actif de ce restaurant
    if new.driver_id is distinct from old.driver_id and new.driver_id is not null
       and not exists (select 1 from public.profiles p
                       where p.id = new.driver_id and p.role = 'livreur'
                         and p.restaurant_id = old.restaurant_id) then
      raise exception 'Livreur invalide pour ce restaurant';
    end if;
  end if;

  -- Horodatages cohérents avec le statut (calculés par la base, pas par l'appareil)
  if new.status is distinct from old.status then
    case new.status
      when 'nouvelle' then
        new.driver_id := null; new.started_at := null; new.delivered_at := null; new.cancelled_at := null;
      when 'en_cours' then
        new.started_at := coalesce(old.started_at, now()); new.delivered_at := null; new.cancelled_at := null;
      when 'livree' then
        new.started_at := coalesce(old.started_at, now()); new.delivered_at := now(); new.cancelled_at := null;
      when 'annulee' then
        new.cancelled_at := now();
    end case;
  else
    new.started_at := old.started_at; new.delivered_at := old.delivered_at; new.cancelled_at := old.cancelled_at;
  end if;
  if new.status in ('en_cours', 'livree') and new.driver_id is null then
    raise exception 'Choisissez le livreur';
  end if;
  return new;
end $$;

create trigger orders_update before update on public.orders
  for each row execute function public.orders_guard();

-- ───────────── Équipe : noms des livreurs du restaurant ─────────────
-- Permet d'afficher « En cours — Karim (n° 2) » sans donner accès aux
-- profils complets (taux horaire, identifiant…) des autres livreurs.
create function public.my_team()
returns table (id uuid, full_name text, driver_number text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.driver_number
    from public.profiles p
   where p.restaurant_id = public.my_restaurant() and p.role = 'livreur'
$$;
revoke execute on function public.my_team() from public, anon;
grant execute on function public.my_team() to authenticated, service_role;

-- ───────────── Règles d'accès (RLS) ─────────────
alter table public.orders enable row level security;
revoke all on public.orders from anon;

create policy orders_select on public.orders for select to authenticated
  using (public.is_admin() or restaurant_id = public.my_restaurant());
create policy orders_insert on public.orders for insert to authenticated
  with check (public.is_admin()
              or (public.my_role() in ('patron', 'livreur') and restaurant_id = public.my_restaurant()));
create policy orders_update on public.orders for update to authenticated
  using (public.is_admin() or restaurant_id = public.my_restaurant())
  with check (public.is_admin() or restaurant_id = public.my_restaurant());
-- Pas de règle « delete » : personne ne peut supprimer une adresse.

-- Droits d'API (les nouveaux projets Supabase n'en donnent aucun automatiquement)
grant select, insert, update on public.orders to authenticated;
grant all on public.orders to service_role;

-- ───────────── Mise à jour en direct (sans F5) ─────────────
-- Supabase Realtime applique les mêmes règles RLS : chacun ne reçoit que
-- les changements de son restaurant.
alter publication supabase_realtime add table public.orders;
