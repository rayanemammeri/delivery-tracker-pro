// ════════════════════════════════════════════════════════════════════
//  Fonction serveur « admin-users » (Supabase Edge Function, Deno).
//  Elle seule peut créer des comptes, réinitialiser un mot de passe ou
//  désactiver un compte, car elle utilise la clé secrète du projet.
//  Cette clé reste sur le serveur Supabase : elle n'est JAMAIS dans l'application.
//
//  Chaque appel vérifie que la personne connectée est un administrateur actif.
// ════════════════════════════════════════════════════════════════════
import { createClient } from 'npm:@supabase/supabase-js@2';

// ── Copie des règles de src/cloud/identity.ts (vérifiée par tests/identity.test.ts) ──
const LOGIN_EMAIL_DOMAIN = 'livreurs.delivery-tracker.app';
const LOGIN_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const PASSWORD_MIN = 8;
// ─────────────────────────────────────────────────────────────────────

const ROLES = ['admin', 'patron', 'livreur'] as const;
type Role = (typeof ROLES)[number];

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
class UserError extends Error {}

function checkPassword(pw: unknown): string {
  if (typeof pw !== 'string' || pw.length < PASSWORD_MIN || pw.length > 72) throw new UserError(`Mot de passe : ${PASSWORD_MIN} à 72 caractères.`);
  return pw;
}
function optText(v: unknown, max: number, label: string): string | null {
  if (v == null || v === '') return null;
  if (typeof v !== 'string' || v.trim().length > max) throw new UserError(`${label} invalide.`);
  return v.trim();
}
function optRate(v: unknown): number | null {
  if (v == null || v === '') return null;
  if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > 100000) throw new UserError('Taux horaire invalide.');
  return v as number;
}
function checkRole(v: unknown): Role {
  if (!ROLES.includes(v as Role)) throw new UserError('Rôle invalide.');
  return v as Role;
}

const BAN_FOREVER = '876000h'; // ~100 ans

/**
 * Clé secrète du projet, fournie automatiquement par Supabase au serveur.
 * Nouvelles clés (sb_secret_…) dans SUPABASE_SECRET_KEYS ; ancienne clé en secours
 * (les anciennes clés seront retirées par Supabase en 2027).
 */
function serverKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (keys) {
    try {
      const all = JSON.parse(keys) as Record<string, string>;
      const k = all.default ?? Object.values(all)[0];
      if (k) return k;
    } catch {
      /* format inattendu : on essaie l'ancienne clé */
    }
  }
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  throw new Error('Clé serveur introuvable');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'Méthode non permise' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const service = createClient(url, serverKey(), { auth: { persistSession: false, autoRefreshToken: false } });

  // 1) Qui appelle ? On vérifie le jeton de connexion auprès de Supabase.
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: who, error: whoErr } = await service.auth.getUser(jwt);
  if (whoErr || !who?.user) return reply(401, { error: 'Non connecté' });
  const { data: caller } = await service.from('profiles').select('role, active').eq('id', who.user.id).maybeSingle();
  if (!caller || caller.role !== 'admin' || !caller.active) return reply(403, { error: 'Réservé à l’administrateur' });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: 'Requête invalide' });
  }

  try {
    switch (body.action) {
      // ── Créer un compte ──
      case 'create': {
        const login = String(body.login ?? '').trim().toLowerCase();
        if (!LOGIN_RE.test(login)) throw new UserError('Identifiant invalide.');
        const role = checkRole(body.role);
        const restaurant_id = optText(body.restaurant_id, 64, 'Restaurant');
        if (role !== 'admin' && !restaurant_id) throw new UserError('Choisissez un restaurant.');
        const full_name = optText(body.full_name, 80, 'Nom');
        if (!full_name) throw new UserError('Nom requis.');
        const password = checkPassword(body.password);
        const email = `${login}@${LOGIN_EMAIL_DOMAIN}`;

        const { data: created, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
        if (error || !created.user) {
          const msg = /already|registered|exists/i.test(error?.message ?? '') ? 'Cet identifiant existe déjà.' : error?.message ?? 'Création impossible';
          throw new UserError(msg);
        }
        const { error: pErr } = await service.from('profiles').insert({
          id: created.user.id,
          role,
          restaurant_id: role === 'admin' ? null : restaurant_id,
          login,
          full_name,
          driver_number: optText(body.driver_number, 20, 'Numéro'),
          hourly_rate: optRate(body.hourly_rate),
          must_change_password: true,
        });
        if (pErr) {
          // Annule la création pour ne pas laisser un compte à moitié créé
          await service.auth.admin.deleteUser(created.user.id);
          throw new UserError(/driver_number/.test(pErr.message) ? 'Ce numéro de livreur est déjà utilisé dans ce restaurant.' : /login/.test(pErr.message) ? 'Cet identifiant existe déjà.' : pErr.message);
        }
        return reply(200, { ok: true, id: created.user.id });
      }

      // ── Modifier un compte (nom, numéro, taux, rôle, restaurant, actif) ──
      case 'update': {
        const id = String(body.id ?? '');
        const patch: Record<string, unknown> = {};
        if ('full_name' in body) {
          const n = optText(body.full_name, 80, 'Nom');
          if (!n) throw new UserError('Nom requis.');
          patch.full_name = n;
        }
        if ('driver_number' in body) patch.driver_number = optText(body.driver_number, 20, 'Numéro');
        if ('hourly_rate' in body) patch.hourly_rate = optRate(body.hourly_rate);
        if ('role' in body) patch.role = checkRole(body.role);
        if ('restaurant_id' in body) patch.restaurant_id = optText(body.restaurant_id, 64, 'Restaurant');
        if ('active' in body) {
          if (typeof body.active !== 'boolean') throw new UserError('Valeur invalide.');
          if (id === who.user.id && body.active === false) throw new UserError('Vous ne pouvez pas désactiver votre propre compte.');
          patch.active = body.active;
        }
        if (id === who.user.id && 'role' in patch && patch.role !== 'admin') throw new UserError('Vous ne pouvez pas retirer votre propre rôle d’administrateur.');

        const { data: updated, error } = await service.from('profiles').update(patch).eq('id', id).select('id');
        if (error) throw new UserError(/driver_number/.test(error.message) ? 'Ce numéro de livreur est déjà utilisé dans ce restaurant.' : /restaurant_required/.test(error.message) ? 'Choisissez un restaurant.' : error.message);
        if (!updated?.length) throw new UserError('Compte introuvable.');
        if ('active' in patch) {
          // Bloque aussi la connexion elle-même (pas seulement les droits)
          const { error: bErr } = await service.auth.admin.updateUserById(id, { ban_duration: patch.active ? 'none' : BAN_FOREVER });
          if (bErr) throw new UserError(bErr.message);
        }
        return reply(200, { ok: true });
      }

      // ── Réinitialiser un mot de passe ──
      case 'reset_password': {
        const id = String(body.id ?? '');
        const password = checkPassword(body.password);
        const { error } = await service.auth.admin.updateUserById(id, { password });
        if (error) throw new UserError(error.message);
        await service.from('profiles').update({ must_change_password: true }).eq('id', id);
        return reply(200, { ok: true });
      }

      default:
        return reply(400, { error: 'Action inconnue' });
    }
  } catch (e) {
    if (e instanceof UserError) return reply(400, { error: e.message });
    console.error(e);
    return reply(500, { error: 'Erreur du serveur' });
  }
});
