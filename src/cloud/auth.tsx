import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, type Profile } from './supabase';
import { passwordError, toAuthEmail } from './identity';

type Status = 'loading' | 'signedOut' | 'signedIn';

interface Auth {
  status: Status;
  session: Session | null;
  profile: Profile | null;
  /** Vrai si le profil affiché vient du cache (pas de connexion Internet au démarrage). */
  offline: boolean;
  profileError: string | null;
  signIn(identifier: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  changePassword(next: string): Promise<void>;
  reloadProfile(): Promise<void>;
}

const Ctx = createContext<Auth | null>(null);
const CACHE_KEY = 'dtp-profile';

function readCache(userId: string): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Profile | null;
    return p && p.id === userId ? p : null;
  } catch {
    return null;
  }
}

/** Traduit les erreurs de connexion Supabase en messages simples. */
function frenchAuthError(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'Identifiant ou mot de passe incorrect.';
  if (/banned/i.test(message)) return 'Ce compte est désactivé. Contactez l’administrateur.';
  if (/fetch|network|failed to/i.test(message)) return 'Pas de connexion Internet. Réessayez dans un instant.';
  if (/rate limit|too many/i.test(message)) return 'Trop d’essais. Attendez une minute puis réessayez.';
  if (/same.*password|different from the old/i.test(message)) return 'Le nouveau mot de passe doit être différent de l’ancien.';
  if (/weak|password should/i.test(message)) return 'Mot de passe trop faible.';
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [offline, setOffline] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!supabase || !s) {
      setProfile(null);
      setStatus('signedOut');
      return;
    }
    const { data, error } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle();
    if (error) {
      // Pas d'Internet : on garde la dernière fiche connue pour que le livreur puisse continuer.
      const cached = readCache(s.user.id);
      setProfile(cached);
      setOffline(true);
      setProfileError(cached ? null : 'Impossible de charger votre compte. Vérifiez la connexion Internet.');
    } else {
      setProfile(data as Profile | null);
      setOffline(false);
      setProfileError(data ? null : 'Ce compte n’est pas encore configuré. Contactez l’administrateur.');
      if (data) localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    }
    setStatus('signedIn');
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      void loadProfile(data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_OUT') {
        setProfile(null);
        setStatus('signedOut');
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        // Différé : on ne doit pas appeler Supabase directement dans ce rappel.
        setTimeout(() => void loadProfile(s), 0);
      }
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  // Si un compte est désactivé ou modifié pendant qu'il est ouvert, on le voit au retour sur l'app.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && session) void loadProfile(session);
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [session, loadProfile]);

  const signIn = useCallback(async (identifier: string, password: string) => {
    if (!supabase) throw new Error('Plateforme non configurée');
    if (!identifier.trim() || !password) throw new Error('Entrez votre identifiant et votre mot de passe.');
    const { error } = await supabase.auth.signInWithPassword({ email: toAuthEmail(identifier), password });
    if (error) throw new Error(frenchAuthError(error.message));
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem(CACHE_KEY);
    await supabase?.auth.signOut();
    setProfile(null);
    setStatus('signedOut');
  }, []);

  const changePassword = useCallback(async (next: string) => {
    if (!supabase) throw new Error('Plateforme non configurée');
    const err = passwordError(next);
    if (err) throw new Error(err);
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) throw new Error(frenchAuthError(error.message));
    const { error: rpcErr } = await supabase.rpc('password_changed');
    if (rpcErr) throw new Error(frenchAuthError(rpcErr.message));
    const { data } = await supabase.auth.getSession();
    await loadProfile(data.session);
  }, [loadProfile]);

  const reloadProfile = useCallback(() => loadProfile(session), [loadProfile, session]);

  return (
    <Ctx.Provider value={{ status, session, profile, offline, profileError, signIn, signOut, changePassword, reloadProfile }}>{children}</Ctx.Provider>
  );
}

export function useAuth(): Auth {
  const v = useContext(Ctx);
  if (!v) throw new Error('AuthProvider manquant');
  return v;
}

/** Variante sans erreur : null quand la plateforme n'est pas activée (mode personnel). */
export function useOptionalAuth(): Auth | null {
  return useContext(Ctx);
}
