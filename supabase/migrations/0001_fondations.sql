-- ════════════════════════════════════════════════════════════════════
--  ÉTAPE 1 — FONDATIONS : restaurants, comptes et rôles
--  À coller une seule fois dans Supabase → SQL Editor → Run.
--
--  Sécurité : chaque table a la « Row Level Security » (RLS) activée.
--  La base elle-même refuse les lectures et écritures non autorisées,
--  même si quelqu'un modifie l'application dans son navigateur.
-- ════════════════════════════════════════════════════════════════════

-- Les trois rôles de la plateforme
create type public.user_role as enum ('admin', 'patron', 'livreur');

-- ───────────── Restaurants ─────────────
create table public.restaurants (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 120),
  address     text check (address is null or length(address) <= 300),
  -- Position du restaurant (pour la carte et la distance des livreurs)
  lat         double precision check (lat between -90 and 90),
  lng         double precision check (lng between -180 and 180),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ───────────── Profils (un par compte) ─────────────
create table public.profiles (
  id                    uuid primary key references auth.users (id) on delete cascade,
  role                  public.user_role not null,
  restaurant_id         uuid references public.restaurants (id) on delete restrict,
  -- Identifiant de connexion (ex. « livreur07 ») : minuscules, chiffres, . _ -
  login                 text not null unique check (login ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
  full_name             text not null check (length(trim(full_name)) between 1 and 80),
  -- Numéro du livreur choisi par l'administrateur (unique dans le restaurant)
  driver_number         text check (driver_number is null or length(driver_number) between 1 and 20),
  -- Taux horaire en cents (12 $ = 1200), comme dans l'application actuelle
  hourly_rate           integer check (hourly_rate is null or hourly_rate between 0 and 100000),
  active                boolean not null default true,
  must_change_password  boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  -- Un patron ou un livreur appartient forcément à un restaurant
  constraint profiles_restaurant_required check (role = 'admin' or restaurant_id is not null),
  constraint profiles_driver_number_unique unique (restaurant_id, driver_number)
);
create index profiles_restaurant_idx on public.profiles (restaurant_id);

-- ───────────── Mise à jour automatique de updated_at ─────────────
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger restaurants_touch before update on public.restaurants
  for each row execute function public.touch_updated_at();
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ───────────── Fonctions d'aide pour les règles de sécurité ─────────────
-- « security definer » : elles lisent profiles sans repasser par les règles
-- (évite une boucle infinie). Un compte désactivé n'a plus aucun droit.
create function public.my_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create function public.my_restaurant() returns uuid
language sql stable security definer set search_path = '' as $$
  select restaurant_id from public.profiles where id = auth.uid() and active
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid() and active), false)
$$;

-- Appelée par l'application après un changement de mot de passe réussi.
-- Ne touche QUE le compte connecté.
create function public.password_changed() returns void
language sql security definer set search_path = '' as $$
  update public.profiles set must_change_password = false where id = auth.uid()
$$;

revoke execute on function public.password_changed() from public, anon;
grant execute on function public.password_changed() to authenticated;

-- ───────────── Règles d'accès (RLS) ─────────────
alter table public.restaurants enable row level security;
alter table public.profiles    enable row level security;

-- Les visiteurs non connectés ne voient rien.
revoke all on public.restaurants, public.profiles from anon;

-- Restaurants : l'admin voit tout ; patron et livreurs voient seulement le leur.
create policy restaurants_select on public.restaurants for select to authenticated
  using (public.is_admin() or id = public.my_restaurant());
-- Seul l'admin crée, modifie ou supprime un restaurant.
create policy restaurants_insert on public.restaurants for insert to authenticated
  with check (public.is_admin());
create policy restaurants_update on public.restaurants for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy restaurants_delete on public.restaurants for delete to authenticated
  using (public.is_admin());

-- Profils :
--  • chacun voit son propre profil ;
--  • le patron voit les comptes de SON restaurant ;
--  • l'admin voit tout.
--  Un livreur ne voit PAS les profils des autres livreurs.
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or public.is_admin()
    or (public.my_role() = 'patron' and restaurant_id = public.my_restaurant())
  );
-- Créations et modifications de comptes : admin uniquement
-- (en pratique via la fonction serveur admin-users, qui crée aussi le mot de passe).
create policy profiles_insert on public.profiles for insert to authenticated
  with check (public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.is_admin());
