import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from './auth';
import { Login } from './Login';
import { ForcePasswordChange } from './Account';

// Chargés seulement pour les comptes concernés (un livreur ne télécharge pas l'espace admin).
const AdminApp = lazy(() => import('./admin/AdminApp').then((m) => ({ default: m.AdminApp })));
const PatronApp = lazy(() => import('./patron/PatronApp').then((m) => ({ default: m.PatronApp })));

/** Les écrans de la plateforme sont toujours clairs (blanc / bleu ciel). */
function useLightTheme(active: boolean) {
  useEffect(() => {
    if (!active) return;
    document.documentElement.classList.remove('dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#ffffff');
  }, [active]);
}

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-white text-sky-500">
      <Loader2 className="animate-spin" size={36} aria-label="Chargement" />
    </div>
  );
}

function Blocked({ title, text }: { title: string; text: string }) {
  const { signOut, reloadProfile } = useAuth();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-sky-50 to-white px-4">
      <div className="p-card w-full max-w-sm p-6 text-center">
        <ShieldAlert className="mx-auto mb-3 text-amber-500" size={40} />
        <h1 className="text-lg font-bold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{text}</p>
        <button className="btn-soft mt-5 w-full" onClick={() => void reloadProfile()}>Réessayer</button>
        <button className="btn-ghost mt-2 w-full" onClick={() => void signOut()}>
          <LogOut size={18} /> Se déconnecter
        </button>
      </div>
    </div>
  );
}

/**
 * Aiguillage selon le compte connecté :
 *  - non connecté → écran de connexion
 *  - 1re connexion → changement de mot de passe obligatoire
 *  - admin → espace administrateur ; patron → espace patron ; livreur → application livreur
 */
export function Gate({ livreurApp }: { livreurApp: ReactNode }) {
  const { status, profile, profileError } = useAuth();
  const isLivreur = status === 'signedIn' && profile?.role === 'livreur' && profile.active && !profile.must_change_password;
  useLightTheme(!isLivreur);

  if (status === 'loading') return <Splash />;
  if (status === 'signedOut') return <Login />;
  if (!profile) return <Blocked title="Compte indisponible" text={profileError ?? 'Ce compte n’est pas configuré.'} />;
  if (!profile.active) return <Blocked title="Compte désactivé" text="Ce compte a été désactivé. Contactez l’administrateur de la plateforme." />;
  if (profile.must_change_password) return <ForcePasswordChange />;

  if (profile.role === 'livreur') return <>{livreurApp}</>;
  return (
    <Suspense fallback={<Splash />}>
      {profile.role === 'admin' ? <AdminApp /> : <PatronApp />}
    </Suspense>
  );
}
