import { useCallback, useEffect, useState } from 'react';
import { Building2, MapPin, RefreshCw, Sparkles } from 'lucide-react';
import { Shell } from '../Shell';
import { useAuth } from '../auth';
import { supabase, type Profile, type Restaurant } from '../supabase';
import { formatMoney } from '../../lib/money';
import { OrdersBoard } from '../orders/OrdersBoard';

/**
 * Espace PATRON — version de départ (étape 1).
 * Affiche le restaurant et l'équipe. Le tableau de bord complet (carte, livraisons,
 * shifts, pourboires, paiements) arrive dans les étapes suivantes.
 */
export function PatronApp() {
  const { profile } = useAuth();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [team, setTeam] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!supabase || !profile?.restaurant_id) return;
    setLoading(true);
    // Les règles de la base ne renvoient de toute façon que les données de SON restaurant.
    const [r, p] = await Promise.all([
      supabase.from('restaurants').select('*').eq('id', profile.restaurant_id).maybeSingle(),
      supabase.from('profiles').select('*').eq('role', 'livreur').order('full_name'),
    ]);
    if (r.error || p.error) setError('Impossible de charger les données. Vérifiez la connexion Internet.');
    else {
      setError('');
      setRestaurant(r.data as Restaurant | null);
      setTeam(p.data as Profile[]);
    }
    setLoading(false);
  }, [profile?.restaurant_id]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Shell
      title={restaurant?.name ?? 'Mon restaurant'}
      actions={
        <button className="rounded-xl p-2.5 text-slate-500 hover:bg-sky-50 hover:text-sky-700" aria-label="Actualiser" title="Actualiser" onClick={() => void load()}>
          <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
        </button>
      }
    >
      {error && <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</p>}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <section className="space-y-6 lg:order-2">
        <div className="p-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600"><Building2 size={22} /></div>
            <div className="min-w-0">
              <div className="truncate font-bold text-slate-900">{restaurant?.name ?? '…'}</div>
              <div className="flex items-center gap-1 truncate text-sm text-slate-500">
                <MapPin size={14} /> {restaurant?.address || 'Adresse non renseignée'}
              </div>
            </div>
          </div>
          <div className="mt-5 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-400 p-5 text-white shadow-lg shadow-sky-500/20">
            <div className="flex items-center gap-2 text-sm font-semibold opacity-90"><Sparkles size={16} /> Bientôt ici</div>
            <p className="mt-2 text-sm leading-relaxed opacity-95">
              La carte en direct, les shifts, les pourboires et les paiements de vos livreurs arrivent dans les prochaines étapes.
            </p>
          </div>
        </div>

        <div className="p-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-sky-50 px-5 py-4">
            <h2 className="font-bold text-slate-900">Mes livreurs</h2>
            <span className="chip bg-sky-50 text-sky-700">{team.filter((t) => t.active).length} actif(s)</span>
          </div>
          {team.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-400">Aucun livreur. L’administrateur de la plateforme crée les comptes.</div>
          ) : (
            <ul className="divide-y divide-sky-50">
              {team.map((t) => (
                <li key={t.id} className={`flex items-center gap-3 px-5 py-3 ${t.active ? '' : 'opacity-50'}`}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 font-bold text-sky-700">{t.full_name.slice(0, 1).toUpperCase()}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-slate-900">{t.full_name}</div>
                    <div className="text-xs text-slate-500">{t.driver_number ? `Livreur n° ${t.driver_number}` : 'Livreur'}</div>
                  </div>
                  <span className="text-sm tabular-nums text-slate-500">{t.hourly_rate != null ? `${formatMoney(t.hourly_rate)}/h` : ''}</span>
                  {t.active ? <span className="chip bg-slate-100 text-slate-500">Hors shift</span> : <span className="chip bg-slate-200 text-slate-500">Désactivé</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
        </section>

        <section className="lg:order-1 lg:col-span-2" aria-labelledby="orders-title">
          <h2 id="orders-title" className="mb-3 text-lg font-extrabold text-slate-900">Adresses de livraison</h2>
          {profile?.restaurant_id && <OrdersBoard restaurantId={profile.restaurant_id} role={profile.role} me={profile.id} compact />}
        </section>
      </div>
    </Shell>
  );
}
