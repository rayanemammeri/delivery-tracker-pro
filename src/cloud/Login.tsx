import { useState } from 'react';
import { Eye, EyeOff, LogIn, Truck, WifiOff } from 'lucide-react';
import { useAuth } from './auth';
import { useOnline } from './useOnline';

/** Écran de connexion : identifiant (ou e-mail pour l'administrateur) + mot de passe. */
export function Login() {
  const { signIn } = useAuth();
  const online = useOnline();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn(identifier, password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-sky-50 via-white to-white px-4 py-10">
      <div className="w-full max-w-sm animate-pop">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-lg shadow-sky-500/30">
            <Truck size={32} />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Delivery Tracker Pro</h1>
          <p className="mt-1 text-sm text-slate-500">Connectez-vous à votre espace</p>
        </div>

        <form onSubmit={submit} className="p-card space-y-4 p-6" noValidate>
          <div>
            <label className="p-label" htmlFor="login-id">Identifiant</label>
            <input
              id="login-id"
              className="p-field"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="ex. livreur07"
            />
          </div>
          <div>
            <label className="p-label" htmlFor="login-pw">Mot de passe</label>
            <div className="relative">
              <input
                id="login-pw"
                className="p-field pr-12"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-400 hover:text-sky-600"
                aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                onClick={() => setShow((s) => !s)}
              >
                {show ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {!online && (
            <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-700">
              <WifiOff size={16} /> Pas de connexion Internet
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}

          <button type="submit" className="btn-sky w-full" disabled={busy}>
            <LogIn size={20} /> {busy ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-slate-400">Mot de passe oublié ? Demandez à l’administrateur de le réinitialiser.</p>
      </div>
    </div>
  );
}
