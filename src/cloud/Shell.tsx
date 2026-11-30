import type { ReactNode } from 'react';
import { LogOut, Truck, WifiOff } from 'lucide-react';
import { useAuth } from './auth';
import { ROLE_LABEL } from './supabase';
import { useOnline } from './useOnline';
import { useConfirmYesNo } from '../components/ui';

/** Cadre commun des espaces Administrateur et Patron (pensés pour ordinateur, adaptés au téléphone). */
export function Shell({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const online = useOnline();
  const confirm = useConfirmYesNo();
  return (
    <div className="min-h-dvh bg-slate-50/60">
      <header className="sticky top-0 z-30 border-b border-sky-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500 text-white shadow-md shadow-sky-500/30">
            <Truck size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-extrabold tracking-tight text-slate-900">{title}</div>
            <div className="truncate text-xs text-slate-500">
              {profile?.full_name} · {profile && ROLE_LABEL[profile.role]}
            </div>
          </div>
          {!online && (
            <span className="chip bg-amber-100 text-amber-700" role="status">
              <WifiOff size={14} /> Hors ligne
            </span>
          )}
          {actions}
          <button
            className="rounded-xl p-2.5 text-slate-500 hover:bg-sky-50 hover:text-sky-700"
            aria-label="Se déconnecter"
            title="Se déconnecter"
            onClick={async () => {
              if (await confirm('Se déconnecter ?', 'Se déconnecter')) await signOut();
            }}
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
