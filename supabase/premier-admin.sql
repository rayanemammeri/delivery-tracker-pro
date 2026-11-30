-- ════════════════════════════════════════════════════════════════════
--  À FAIRE UNE SEULE FOIS : faire de votre compte l'administrateur.
--
--  1. Supabase → Authentication → Users → « Add user » → « Create new user »
--     (votre e-mail + un mot de passe solide, cocher « Auto Confirm User »).
--  2. Remplacer VOTRE_EMAIL ci-dessous par cet e-mail.
--  3. Supabase → SQL Editor → coller ce texte → Run.
-- ════════════════════════════════════════════════════════════════════
insert into public.profiles (id, role, login, full_name, must_change_password)
select id, 'admin', 'admin', 'Administrateur', false
from auth.users
where email = 'VOTRE_EMAIL';
