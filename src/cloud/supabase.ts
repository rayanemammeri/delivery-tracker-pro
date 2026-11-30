import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Connexion à la base en ligne (Supabase).
 * L'adresse et la clé PUBLIQUE viennent du fichier .env (voir .env.example).
 * Cette clé publique peut être dans l'application sans danger : ce sont les règles
 * de sécurité de la base (RLS) qui décident qui peut lire ou écrire quoi.
 *
 * Sans .env, la plateforme est désactivée et l'application fonctionne
 * exactement comme avant (mode personnel, 100 % sur le téléphone).
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const cloudEnabled = Boolean(url && key);

export const supabase: SupabaseClient | null = cloudEnabled
  ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'dtp-auth' } })
  : null;

export type Role = 'admin' | 'patron' | 'livreur';

export interface Profile {
  id: string;
  role: Role;
  restaurant_id: string | null;
  login: string;
  full_name: string;
  driver_number: string | null;
  hourly_rate: number | null;
  active: boolean;
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
}

export interface Restaurant {
  id: string;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  active: boolean;
  created_at: string;
}

/** Appelle la fonction serveur réservée à l'administrateur. Renvoie un message d'erreur clair en français. */
export async function adminCall(body: Record<string, unknown>): Promise<void> {
  if (!supabase) throw new Error('Plateforme non configurée');
  const { data, error } = await supabase.functions.invoke('admin-users', { body });
  if (error) {
    let msg = 'Le serveur ne répond pas. Vérifiez la connexion Internet.';
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        msg = (await ctx.json()).error ?? msg;
      } catch {
        /* garde le message par défaut */
      }
    }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
}

export const ROLE_LABEL: Record<Role, string> = { admin: 'Administrateur', patron: 'Patron', livreur: 'Livreur' };
