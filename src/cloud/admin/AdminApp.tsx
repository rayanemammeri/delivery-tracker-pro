import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Check, Copy, KeyRound, Pencil, Plus, Power, RefreshCw, Search, UserPlus, Users } from 'lucide-react';
import { Shell } from '../Shell';
import { useAuth } from '../auth';
import { adminCall, ROLE_LABEL, supabase, type Profile, type Restaurant, type Role } from '../supabase';
import { generatePassword, loginError, normalizeLogin, passwordError } from '../identity';
import { parseCoords } from '../geo';
import { Sheet, useConfirmYesNo, useToast } from '../../components/ui';
import { centsToInput, formatMoney, parseMoney } from '../../lib/money';

const ROLE_TONE: Record<Role, string> = {
  admin: 'bg-violet-100 text-violet-700',
  patron: 'bg-amber-100 text-amber-700',
  livreur: 'bg-sky-100 text-sky-700',
};

/** Espace ADMINISTRATEUR : restaurants et comptes (patrons, livreurs). */
export function AdminApp() {
  const [tab, setTab] = useState<'comptes' | 'restaurants'>('comptes');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const [r, p] = await Promise.all([
      supabase.from('restaurants').select('*').order('name'),
      supabase.from('profiles').select('*').order('full_name'),
    ]);
    if (r.error || p.error) setLoadError('Impossible de charger les données. Vérifiez la connexion Internet.');
    else {
      setLoadError('');
      setRestaurants(r.data as Restaurant[]);
      setProfiles(p.data as Profile[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Shell
      title="Administration de la plateforme"
      actions={
        <button className="rounded-xl p-2.5 text-slate-500 hover:bg-sky-50 hover:text-sky-700" aria-label="Actualiser" title="Actualiser" onClick={() => void load()}>
          <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
        </button>
      }
    >
      <div className="mb-6 inline-flex rounded-2xl bg-white p-1 shadow-sm ring-1 ring-sky-100" role="tablist">
        {(
          [
            ['comptes', 'Comptes', Users],
            ['restaurants', 'Restaurants', Building2],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === key ? 'bg-sky-500 text-white shadow' : 'text-slate-600 hover:bg-sky-50'}`}
          >
            <Icon size={18} /> {label}
          </button>
        ))}
      </div>

      {loadError && <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{loadError}</p>}

      {tab === 'comptes' ? (
        <Accounts profiles={profiles} restaurants={restaurants} reload={load} />
      ) : (
        <Restaurants restaurants={restaurants} profiles={profiles} reload={load} />
      )}
    </Shell>
  );
}

// ═══════════════════════════ COMPTES ═══════════════════════════

function Accounts({ profiles, restaurants, reload }: { profiles: Profile[]; restaurants: Restaurant[]; reload: () => Promise<void> }) {
  const { profile: me } = useAuth();
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'' | Role>('');
  const [restoFilter, setRestoFilter] = useState('');
  const [editing, setEditing] = useState<Profile | 'new' | null>(null);
  const [credentials, setCredentials] = useState<{ name: string; login: string; password: string } | null>(null);
  const toast = useToast();
  const confirm = useConfirmYesNo();
  const restoName = useMemo(() => new Map(restaurants.map((r) => [r.id, r.name])), [restaurants]);

  const shown = profiles.filter((p) => {
    if (roleFilter && p.role !== roleFilter) return false;
    if (restoFilter && p.restaurant_id !== restoFilter) return false;
    const q = query.trim().toLowerCase();
    return !q || p.full_name.toLowerCase().includes(q) || p.login.includes(q) || (p.driver_number ?? '').includes(q);
  });

  const resetPassword = async (p: Profile) => {
    if (!(await confirm(`Réinitialiser le mot de passe de ${p.full_name} ?`, 'Réinitialiser', { message: 'Un nouveau mot de passe provisoire sera créé. La personne devra le changer à sa prochaine connexion.' }))) return;
    const password = generatePassword();
    try {
      await adminCall({ action: 'reset_password', id: p.id, password });
      setCredentials({ name: p.full_name, login: p.login, password });
    } catch (e) {
      toast({ text: (e as Error).message, tone: 'error' });
    }
  };

  const toggleActive = async (p: Profile) => {
    const disabling = p.active;
    const ok = await confirm(disabling ? `Désactiver le compte de ${p.full_name} ?` : `Réactiver le compte de ${p.full_name} ?`, disabling ? 'Désactiver' : 'Réactiver', {
      message: disabling ? 'La personne ne pourra plus se connecter. Ses données sont conservées et le compte peut être réactivé.' : undefined,
      danger: disabling,
    });
    if (!ok) return;
    try {
      await adminCall({ action: 'update', id: p.id, active: !p.active });
      toast({ text: disabling ? 'Compte désactivé' : 'Compte réactivé', tone: 'ok' });
      await reload();
    } catch (e) {
      toast({ text: (e as Error).message, tone: 'error' });
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="p-field pl-10" placeholder="Rechercher un nom, un identifiant, un numéro…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher" />
        </div>
        <select className="p-field w-auto" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as '' | Role)} aria-label="Filtrer par rôle">
          <option value="">Tous les rôles</option>
          <option value="livreur">Livreurs</option>
          <option value="patron">Patrons</option>
          <option value="admin">Administrateurs</option>
        </select>
        <select className="p-field w-auto" value={restoFilter} onChange={(e) => setRestoFilter(e.target.value)} aria-label="Filtrer par restaurant">
          <option value="">Tous les restaurants</option>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        <button className="btn-sky" onClick={() => setEditing('new')} disabled={restaurants.length === 0} title={restaurants.length === 0 ? 'Créez d’abord un restaurant' : undefined}>
          <UserPlus size={18} /> Nouveau compte
        </button>
      </div>
      {restaurants.length === 0 && <p className="mb-4 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-700">Commencez par créer un restaurant (onglet « Restaurants »), puis ses comptes.</p>}

      <div className="p-card overflow-hidden">
        <div className="hidden grid-cols-[2fr_1.2fr_1fr_1.4fr_0.8fr_1fr_auto] gap-3 border-b border-sky-50 bg-sky-50/50 px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500 lg:grid">
          <span>Nom</span>
          <span>Identifiant</span>
          <span>Rôle</span>
          <span>Restaurant</span>
          <span>Taux</span>
          <span>Statut</span>
          <span className="w-[132px] text-right">Actions</span>
        </div>
        {shown.length === 0 && <div className="px-5 py-10 text-center text-sm text-slate-400">Aucun compte.</div>}
        <ul className="divide-y divide-sky-50">
          {shown.map((p) => (
            <li key={p.id} className={`grid grid-cols-1 gap-2 px-5 py-4 transition hover:bg-sky-50/40 lg:grid-cols-[2fr_1.2fr_1fr_1.4fr_0.8fr_1fr_auto] lg:items-center lg:gap-3 ${p.active ? '' : 'opacity-60'}`}>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-bold text-sky-700">{p.full_name.slice(0, 1).toUpperCase()}</div>
                <div className="min-w-0">
                  <div className="truncate font-semibold text-slate-900">{p.full_name}</div>
                  {p.driver_number && <div className="text-xs text-slate-500">Livreur n° {p.driver_number}</div>}
                </div>
              </div>
              <span className="font-mono text-sm text-slate-600">{p.login}</span>
              <span><span className={`chip ${ROLE_TONE[p.role]}`}>{ROLE_LABEL[p.role]}</span></span>
              {/* Sur téléphone, les cases vides ne sont pas affichées */}
              <span className={`truncate text-sm text-slate-600 ${p.restaurant_id ? '' : 'hidden lg:block'}`}>{p.restaurant_id ? restoName.get(p.restaurant_id) ?? '—' : '—'}</span>
              <span className={`text-sm tabular-nums text-slate-600 ${p.hourly_rate != null ? '' : 'hidden lg:block'}`}>{p.hourly_rate != null ? `${formatMoney(p.hourly_rate)}/h` : '—'}</span>
              <span>
                {p.active ? <span className="chip bg-emerald-100 text-emerald-700">Actif</span> : <span className="chip bg-slate-200 text-slate-600">Désactivé</span>}
                {p.active && p.must_change_password && <span className="chip ml-1 bg-amber-50 text-amber-700" title="Doit choisir son mot de passe à la prochaine connexion">MDP provisoire</span>}
              </span>
              <div className="flex gap-1 lg:justify-end">
                <IconBtn label="Modifier" onClick={() => setEditing(p)}><Pencil size={17} /></IconBtn>
                <IconBtn label="Réinitialiser le mot de passe" onClick={() => void resetPassword(p)}><KeyRound size={17} /></IconBtn>
                {p.id !== me?.id && (
                  <IconBtn label={p.active ? 'Désactiver' : 'Réactiver'} onClick={() => void toggleActive(p)} danger={p.active}>
                    <Power size={17} />
                  </IconBtn>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <AccountSheet
        target={editing}
        restaurants={restaurants}
        defaultRestaurant={restoFilter}
        onClose={() => setEditing(null)}
        onCreated={(c) => setCredentials(c)}
        reload={reload}
      />
      <CredentialsSheet data={credentials} onClose={() => setCredentials(null)} />
    </>
  );
}

function IconBtn({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${danger ? 'text-slate-400 hover:bg-rose-50 hover:text-rose-600' : 'text-slate-400 hover:bg-sky-100 hover:text-sky-700'}`}
    >
      {children}
    </button>
  );
}

function AccountSheet({
  target,
  restaurants,
  defaultRestaurant,
  onClose,
  onCreated,
  reload,
}: {
  target: Profile | 'new' | null;
  restaurants: Restaurant[];
  defaultRestaurant: string;
  onClose: () => void;
  onCreated: (c: { name: string; login: string; password: string }) => void;
  reload: () => Promise<void>;
}) {
  const isNew = target === 'new';
  const edit = target && target !== 'new' ? target : null;
  const [role, setRole] = useState<Role>('livreur');
  const [restaurantId, setRestaurantId] = useState('');
  const [fullName, setFullName] = useState('');
  const [login, setLogin] = useState('');
  const [driverNumber, setDriverNumber] = useState('');
  const [rate, setRate] = useState('12,00');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    if (!target) return;
    setError('');
    setRole(edit?.role ?? 'livreur');
    setRestaurantId(edit?.restaurant_id ?? (defaultRestaurant || restaurants[0]?.id || ''));
    setFullName(edit?.full_name ?? '');
    setLogin(edit?.login ?? '');
    setDriverNumber(edit?.driver_number ?? '');
    setRate(edit?.hourly_rate != null ? centsToInput(edit.hourly_rate) : '12,00');
    setPassword(isNew ? generatePassword() : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const save = async () => {
    setError('');
    if (!fullName.trim()) return setError('Le nom est requis.');
    if (role !== 'admin' && !restaurantId) return setError('Choisissez un restaurant.');
    let hourly: number | null = null;
    if (role === 'livreur') {
      hourly = parseMoney(rate);
      if (hourly == null) return setError('Taux horaire invalide (ex. 12,00).');
    }
    const common = {
      full_name: fullName.trim(),
      role,
      restaurant_id: role === 'admin' ? null : restaurantId,
      driver_number: role === 'livreur' ? driverNumber.trim() || null : null,
      hourly_rate: hourly,
    };
    if (isNew) {
      const lErr = loginError(login);
      if (lErr) return setError(`Identifiant : ${lErr}`);
      const pErr = passwordError(password);
      if (pErr) return setError(`Mot de passe : ${pErr}`);
    }
    setBusy(true);
    try {
      if (isNew) {
        await adminCall({ action: 'create', ...common, login: normalizeLogin(login), password });
        onCreated({ name: fullName.trim(), login: normalizeLogin(login), password });
      } else if (edit) {
        await adminCall({ action: 'update', id: edit.id, ...common });
        toast({ text: 'Compte modifié', tone: 'ok' });
      }
      onClose();
      await reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={!!target} onClose={onClose} title={isNew ? 'Nouveau compte' : 'Modifier le compte'}>
      <div className="space-y-4 text-slate-900">
        <div>
          <span className="p-label">Rôle</span>
          <div className="grid grid-cols-3 gap-2">
            {(['livreur', 'patron', 'admin'] as Role[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                aria-pressed={role === r}
                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${role === r ? 'border-sky-400 bg-sky-50 text-sky-700 ring-2 ring-sky-400/20' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                {ROLE_LABEL[r]}
              </button>
            ))}
          </div>
          {role === 'admin' && <p className="mt-1 text-xs text-amber-600">Un administrateur a accès à toute la plateforme.</p>}
        </div>
        {role !== 'admin' && (
          <div>
            <label className="p-label" htmlFor="a-resto">Restaurant</label>
            <select id="a-resto" className="p-field" value={restaurantId} onChange={(e) => setRestaurantId(e.target.value)}>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="p-label" htmlFor="a-name">Nom complet</label>
          <input id="a-name" className="p-field" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="ex. Karim Benali" />
        </div>
        <div>
          <label className="p-label" htmlFor="a-login">Identifiant de connexion</label>
          <input
            id="a-login"
            className="p-field font-mono disabled:bg-slate-50 disabled:text-slate-500"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            placeholder="ex. livreur07"
            autoCapitalize="none"
            spellCheck={false}
            disabled={!isNew}
          />
          {!isNew && <p className="mt-1 text-xs text-slate-400">L’identifiant ne peut pas être modifié.</p>}
        </div>
        {role === 'livreur' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="p-label" htmlFor="a-num">Numéro du livreur</label>
              <input id="a-num" className="p-field" value={driverNumber} onChange={(e) => setDriverNumber(e.target.value)} placeholder="ex. 7" />
            </div>
            <div>
              <label className="p-label" htmlFor="a-rate">Taux horaire ($)</label>
              <input id="a-rate" className="p-field" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
            </div>
          </div>
        )}
        {isNew && (
          <div>
            <label className="p-label" htmlFor="a-pw">Mot de passe provisoire</label>
            <div className="flex gap-2">
              <input id="a-pw" className="p-field font-mono" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" spellCheck={false} />
              <button type="button" className="btn-soft shrink-0" onClick={() => setPassword(generatePassword())} aria-label="Générer un autre mot de passe" title="Générer">
                <RefreshCw size={18} />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">La personne devra le remplacer à sa première connexion.</p>
          </div>
        )}
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>}
        <button className="btn-sky w-full" onClick={() => void save()} disabled={busy}>
          {isNew ? <UserPlus size={18} /> : <Check size={18} />} {busy ? 'Enregistrement…' : isNew ? 'Créer le compte' : 'Enregistrer'}
        </button>
      </div>
    </Sheet>
  );
}

/** Affiche une seule fois l'identifiant et le mot de passe provisoire à transmettre. */
function CredentialsSheet({ data, onClose }: { data: { name: string; login: string; password: string } | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [data]);
  const text = data ? `Delivery Tracker Pro\nIdentifiant : ${data.login}\nMot de passe provisoire : ${data.password}` : '';
  return (
    <Sheet open={!!data} onClose={onClose} title="Informations de connexion">
      {data && (
        <div className="space-y-4 text-slate-900">
          <p className="text-sm text-slate-600">
            Donnez ces informations à <b>{data.name}</b>. Le mot de passe ne sera plus affiché ensuite.
          </p>
          <div className="space-y-2 rounded-2xl bg-sky-50 p-4">
            <div className="flex justify-between gap-3"><span className="text-slate-500">Identifiant</span><span className="font-mono font-bold">{data.login}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Mot de passe</span><span className="font-mono font-bold">{data.password}</span></div>
          </div>
          <button
            className="btn-soft w-full"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? <Check size={18} /> : <Copy size={18} />} {copied ? 'Copié' : 'Copier'}
          </button>
          <button className="btn-sky w-full" onClick={onClose}>J’ai noté</button>
        </div>
      )}
    </Sheet>
  );
}

// ═══════════════════════════ RESTAURANTS ═══════════════════════════

function Restaurants({ restaurants, profiles, reload }: { restaurants: Restaurant[]; profiles: Profile[]; reload: () => Promise<void> }) {
  const [editing, setEditing] = useState<Restaurant | 'new' | null>(null);
  const count = (id: string, role: Role) => profiles.filter((p) => p.restaurant_id === id && p.role === role && p.active).length;
  return (
    <>
      <div className="mb-4 flex justify-end">
        <button className="btn-sky" onClick={() => setEditing('new')}>
          <Plus size={18} /> Nouveau restaurant
        </button>
      </div>
      {restaurants.length === 0 && <div className="p-card px-5 py-10 text-center text-sm text-slate-400">Aucun restaurant pour l’instant.</div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {restaurants.map((r) => (
          <div key={r.id} className="p-card p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600"><Building2 size={22} /></div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold text-slate-900">{r.name}</div>
                <div className="truncate text-sm text-slate-500">{r.address || 'Adresse non renseignée'}</div>
              </div>
              <IconBtn label="Modifier le restaurant" onClick={() => setEditing(r)}><Pencil size={17} /></IconBtn>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="chip bg-amber-50 text-amber-700">{count(r.id, 'patron')} patron(s)</span>
              <span className="chip bg-sky-50 text-sky-700">{count(r.id, 'livreur')} livreur(s)</span>
              {r.lat == null ? <span className="chip bg-rose-50 text-rose-600">Position GPS manquante</span> : <span className="chip bg-emerald-50 text-emerald-700">Position GPS ✓</span>}
            </div>
          </div>
        ))}
      </div>
      <RestaurantSheet target={editing} onClose={() => setEditing(null)} reload={reload} />
    </>
  );
}

function RestaurantSheet({ target, onClose, reload }: { target: Restaurant | 'new' | null; onClose: () => void; reload: () => Promise<void> }) {
  const edit = target && target !== 'new' ? target : null;
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    if (!target) return;
    setError('');
    setName(edit?.name ?? '');
    setAddress(edit?.address ?? '');
    setCoords(edit?.lat != null && edit.lng != null ? `${edit.lat}, ${edit.lng}` : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const save = async () => {
    if (!supabase) return;
    setError('');
    if (!name.trim()) return setError('Le nom est requis.');
    let pos: { lat: number | null; lng: number | null } = { lat: null, lng: null };
    if (coords.trim()) {
      const c = parseCoords(coords);
      if (!c) return setError('Coordonnées invalides. Exemple : 45.4765, -75.7013');
      pos = c;
    }
    const row = { name: name.trim(), address: address.trim() || null, ...pos };
    setBusy(true);
    const { error: err } = edit ? await supabase.from('restaurants').update(row).eq('id', edit.id) : await supabase.from('restaurants').insert(row);
    setBusy(false);
    if (err) return setError(/fetch|network/i.test(err.message) ? 'Pas de connexion Internet.' : err.message);
    toast({ text: edit ? 'Restaurant modifié' : 'Restaurant créé', tone: 'ok' });
    onClose();
    await reload();
  };

  return (
    <Sheet open={!!target} onClose={onClose} title={edit ? 'Modifier le restaurant' : 'Nouveau restaurant'}>
      <div className="space-y-4 text-slate-900">
        <div>
          <label className="p-label" htmlFor="r-name">Nom du restaurant</label>
          <input id="r-name" className="p-field" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="p-label" htmlFor="r-addr">Adresse</label>
          <input id="r-addr" className="p-field" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="ex. 123 rue Principale, Gatineau" />
        </div>
        <div>
          <label className="p-label" htmlFor="r-gps">Position GPS (latitude, longitude)</label>
          <input id="r-gps" className="p-field font-mono" value={coords} onChange={(e) => setCoords(e.target.value)} placeholder="45.4765, -75.7013" />
          <p className="mt-1 text-xs text-slate-400">Dans Google Maps : clic droit sur le restaurant → cliquer sur les chiffres pour les copier. Sert à la carte et au calcul de distance des livreurs.</p>
        </div>
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>}
        <button className="btn-sky w-full" onClick={() => void save()} disabled={busy}>
          <Check size={18} /> {busy ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </Sheet>
  );
}
