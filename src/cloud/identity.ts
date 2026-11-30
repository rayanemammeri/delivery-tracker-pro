/**
 * Règles des identifiants et mots de passe.
 * Supabase identifie les comptes par e-mail : un identifiant comme « livreur07 »
 * est converti en adresse interne « livreur07@<LOGIN_EMAIL_DOMAIN> ».
 * Aucun e-mail n'est jamais envoyé à cette adresse.
 *
 * ⚠ Une copie de ces règles existe dans supabase/functions/admin-users/index.ts
 *   (le serveur ne peut pas importer ce fichier). Un test vérifie qu'elles restent identiques.
 */
export const LOGIN_EMAIL_DOMAIN = 'livreurs.delivery-tracker.app';
export const LOGIN_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/;
export const PASSWORD_MIN = 8;

export function normalizeLogin(login: string): string {
  return login.trim().toLowerCase();
}

export function loginError(login: string): string | null {
  return LOGIN_RE.test(normalizeLogin(login)) ? null : '3 à 32 caractères : lettres minuscules, chiffres, point, tiret ou _ (sans espace ni accent).';
}

export function passwordError(pw: string): string | null {
  if (pw.length < PASSWORD_MIN) return `Au moins ${PASSWORD_MIN} caractères.`;
  if (pw.length > 72) return '72 caractères maximum.';
  return null;
}

/** Ce que la personne tape (identifiant ou e-mail) → e-mail de connexion Supabase. */
export function toAuthEmail(identifier: string): string {
  const v = identifier.trim().toLowerCase();
  return v.includes('@') ? v : `${v}@${LOGIN_EMAIL_DOMAIN}`;
}

/** Mot de passe provisoire lisible (sans 0/O, 1/l/I) que l'admin donne au livreur. */
export function generatePassword(length = 10): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint32Array(length);
  crypto.getRandomValues(buf);
  return [...buf].map((n) => chars[n % chars.length]).join('');
}
