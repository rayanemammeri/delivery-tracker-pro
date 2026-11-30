-- ════════════════════════════════════════════════════════════════════
--  ÉTAPE 1 (suite) — DROITS D'ACCÈS À L'API
--  Les nouveaux projets Supabase n'ouvrent plus automatiquement les tables
--  à l'application : on donne ici l'accès de base, explicitement.
--
--  Ces droits ne suffisent pas à lire les données : les règles RLS
--  (fichier 0001) décident toujours, ligne par ligne, qui voit quoi.
--  Les visiteurs non connectés (anon) n'ont toujours AUCUN accès.
-- ════════════════════════════════════════════════════════════════════

grant usage on schema public to authenticated, service_role;

-- Comptes connectés : accès filtré par les règles RLS
grant select, insert, update, delete on public.restaurants, public.profiles to authenticated;

-- Fonction serveur admin-users (clé secrète) : accès complet
grant all on public.restaurants, public.profiles to service_role;

-- Fonctions utilisées par les règles de sécurité
grant execute on function public.my_role(), public.my_restaurant(), public.is_admin() to authenticated, service_role;
grant execute on function public.password_changed() to authenticated;
