import { useState } from 'react';
import { KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from './auth';
import { ROLE_LABEL } from './supabase';
import { useConfirmYesNo, useToast } from '../components/ui';

/** Formulaire de changement de mot de passe (utilisé à la 1re connexion et dans « Mon compte »). */
export function ChangePasswordForm({ onDone }: { onDone?: () => void }) {
  const { changePassword } = useAuth();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pw !== pw2) return setError('Les deux mots de passe ne sont pas identiques.');
    setBusy(true);
    try {
      await changePassword(pw);
      setPw('');
      setPw2('');
      toast({ text: 'Mot de passe modifié', tone: 'ok' });
      onDone?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <label className="p-label" htmlFor="new-pw">Nouveau mot de passe</label>
        <input id="new-pw" type="password" className="p-field" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <p className="mt-1 text-xs text-slate-400">Au moins 8 caractères.</p>
      </div>
      <div>
        <label className="p-label" htmlFor="new-pw2">Confirmer le mot de passe</label>
        <input id="new-pw2" type="password" className="p-field" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>}
      <button type="submit" className="btn-sky w-full" disabled={busy}>
        <KeyRound size={18} /> {busy ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
      </button>
    </form>
  );
}

/** Écran imposé à la première connexion (mot de passe provisoire donné par l'administrateur). */
export function ForcePasswordChange() {
  const { profile, signOut } = useAuth();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-sky-50 to-white px-4 py-10">
      <div className="p-card w-full max-w-sm animate-pop p-6">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
          <ShieldCheck size={26} />
        </div>
        <h1 className="text-xl font-extrabold text-slate-900">Bienvenue {profile?.full_name}</h1>
        <p className="mb-5 mt-1 text-sm text-slate-500">Pour protéger votre compte, choisissez votre propre mot de passe.</p>
        <ChangePasswordForm />
        <button className="mt-3 w-full py-2 text-sm text-slate-400 hover:text-slate-600" onClick={() => void signOut()}>
          Se déconnecter
        </button>
      </div>
    </div>
  );
}

/** Page « Mon compte » : informations, changement de mot de passe, déconnexion. */
export function Account() {
  const { profile, signOut } = useAuth();
  const confirm = useConfirmYesNo();
  if (!profile) return null;
  return (
    <div className="space-y-4">
      <div className="p-card p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-lg font-bold text-sky-700">
            {profile.full_name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="text-lg font-bold text-slate-900">{profile.full_name}</div>
            <div className="text-sm text-slate-500">
              {ROLE_LABEL[profile.role]} · identifiant <span className="font-mono">{profile.login}</span>
              {profile.driver_number && <> · n° {profile.driver_number}</>}
            </div>
          </div>
        </div>
      </div>
      <div className="p-card p-5">
        <h2 className="mb-4 font-bold text-slate-900">Changer mon mot de passe</h2>
        <ChangePasswordForm />
      </div>
      <button
        className="btn-ghost w-full"
        onClick={async () => {
          if (await confirm('Se déconnecter ?', 'Se déconnecter')) await signOut();
        }}
      >
        <LogOut size={18} /> Se déconnecter
      </button>
    </div>
  );
}
