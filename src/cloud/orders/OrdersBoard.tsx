import { useMemo, useState } from 'react';
import { Ban, Check, Clock, MapPin, Navigation, Pencil, Phone, Plus, RotateCcw, StickyNote, Truck, User, Wifi, WifiOff } from 'lucide-react';
import { Sheet, useConfirmYesNo, useToast } from '../../components/ui';
import { timeFr } from '../../lib/time';
import type { Role } from '../supabase';
import {
  STATUS_LABEL,
  canEditText,
  inCurrentList,
  mapsUrl,
  nextStatuses,
  telUrl,
  useOrders,
  type LiveState,
  type Order,
  type OrderInput,
  type OrderStatus,
  type TeamMember,
} from '../orders';

/**
 * Liste partagée des adresses de livraison, utilisée par le livreur (téléphone)
 * et par le patron (ordinateur). Les boutons affichés dépendent du rôle,
 * mais c'est la base qui décide réellement (règles RLS + déclencheur).
 */

type Filter = 'afaire' | OrderStatus | 'toutes';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'afaire', label: 'À faire' },
  { key: 'nouvelle', label: 'Nouvelles' },
  { key: 'en_cours', label: 'En cours' },
  { key: 'livree', label: 'Livrées' },
  { key: 'annulee', label: 'Annulées' },
  { key: 'toutes', label: 'Toutes' },
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  nouvelle: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  en_cours: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  livree: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  annulee: 'bg-slate-200 text-slate-500 dark:bg-white/10 dark:text-slate-400',
};

const matches = (o: Order, f: Filter) =>
  f === 'toutes' ? true : f === 'afaire' ? o.status === 'nouvelle' || o.status === 'en_cours' : o.status === f;

function driverName(team: TeamMember[], id: string | null, me: string): string {
  if (!id) return '';
  if (id === me) return 'toi';
  const t = team.find((m) => m.id === id);
  if (!t) return 'un livreur';
  return t.driver_number ? `${t.full_name} (n° ${t.driver_number})` : t.full_name;
}

export function OrdersBoard({ restaurantId, role, me, compact }: { restaurantId: string; role: Role; me: string; compact?: boolean }) {
  const data = useOrders(restaurantId);
  const { orders, team, state, lastSync, today } = data;
  const [filter, setFilter] = useState<Filter>('afaire');
  const [editing, setEditing] = useState<Order | 'new' | null>(null);

  const current = useMemo(() => orders.filter((o) => inCurrentList(o, today)), [orders, today]);
  const shown = current.filter((o) => matches(o, filter));
  const count = (f: Filter) => current.filter((o) => matches(o, f)).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <LiveBadge state={state} lastSync={lastSync} />
        <button className="btn-primary !min-h-[44px] bg-sky-500 hover:bg-sky-600" onClick={() => setEditing('new')} disabled={state === 'offline'}>
          <Plus size={18} /> Ajouter
        </button>
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filtrer par statut">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
              filter === f.key ? 'bg-sky-500 text-white shadow-sm shadow-sky-500/30' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/10'
            }`}
          >
            {f.label} <span className="tabular-nums opacity-70">{count(f.key)}</span>
          </button>
        ))}
      </div>

      {state === 'loading' && orders.length === 0 ? (
        <div className="card px-4 py-10 text-center text-sm muted">Chargement des adresses…</div>
      ) : state === 'error' && orders.length === 0 ? (
        <div className="card px-4 py-10 text-center text-sm text-rose-600">
          Impossible de charger les adresses.{' '}
          <button className="font-semibold underline" onClick={() => void data.reload()}>
            Réessayer
          </button>
        </div>
      ) : shown.length === 0 ? (
        <div className="card px-4 py-10 text-center text-sm muted">
          {filter === 'afaire' ? 'Aucune adresse à livrer pour le moment.' : 'Aucune adresse dans ce filtre.'}
        </div>
      ) : (
        <ul className={compact ? 'grid gap-3 xl:grid-cols-2' : 'space-y-3'}>
          {shown.map((o) => (
            <li key={o.id}>
              <OrderCard order={o} role={role} me={me} team={team} today={today} busy={!!data.pending[o.id]} offline={state === 'offline'} onEdit={() => setEditing(o)} actions={data} />
            </li>
          ))}
        </ul>
      )}

      <OrderForm
        open={editing !== null}
        order={editing === 'new' ? null : editing}
        busy={editing === 'new' ? !!data.pending.new : editing ? !!data.pending[editing.id] : false}
        onClose={() => setEditing(null)}
        onSave={async (input) => {
          if (editing === 'new') await data.addOrder(input);
          else if (editing) await data.editOrder(editing.id, input);
          setEditing(null);
        }}
      />
    </div>
  );
}

function LiveBadge({ state, lastSync }: { state: LiveState; lastSync: Date | null }) {
  if (state === 'live')
    return (
      <span className="chip bg-emerald-100 py-1 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" role="status">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> En direct
      </span>
    );
  if (state === 'offline')
    return (
      <span className="chip bg-amber-100 py-1 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" role="status">
        <WifiOff size={14} /> Hors ligne{lastSync ? ` · infos de ${timeFr(lastSync.toISOString())}` : ''}
      </span>
    );
  if (state === 'loading')
    return <span className="chip bg-slate-100 py-1 text-slate-500 dark:bg-white/10 dark:text-slate-400">Connexion…</span>;
  return (
    <span className="chip bg-amber-100 py-1 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" role="status">
      <Wifi size={14} /> Reconnexion…{lastSync ? ` · infos de ${timeFr(lastSync.toISOString())}` : ''}
    </span>
  );
}

type Actions = ReturnType<typeof useOrders>;

function OrderCard({
  order: o,
  role,
  me,
  team,
  today,
  busy,
  offline,
  onEdit,
  actions,
}: {
  order: Order;
  role: Role;
  me: string;
  team: TeamMember[];
  today: string;
  busy: boolean;
  offline: boolean;
  onEdit: () => void;
  actions: Actions;
}) {
  const toast = useToast();
  const confirm = useConfirmYesNo();
  const next = nextStatuses(o, role, me);
  const tel = telUrl(o.phone);
  const isLivreur = role === 'livreur';
  const disabled = busy || offline;

  const go = async (s: OrderStatus) => {
    if (s === 'annulee' && !(await confirm(`Annuler l’adresse #${o.number} ?`, 'Annuler l’adresse', { message: o.address, danger: true }))) return;
    try {
      await actions.setStatus(o.id, s);
      toast({ tone: 'ok', text: `#${o.number} : ${STATUS_LABEL[s]}` });
    } catch (e) {
      toast({ tone: 'error', text: (e as Error).message });
    }
  };

  const who = driverName(team, o.driver_id, me);
  const mine = o.driver_id === me;

  // Boutons de statut, du plus utile au moins utile
  const buttons: { s: OrderStatus; label: string; cls: string; icon: JSX.Element }[] = [];
  if (next.includes('en_cours') && o.status === 'nouvelle')
    buttons.push({ s: 'en_cours', label: isLivreur ? 'Je la prends' : 'En cours', cls: 'bg-amber-500 text-white hover:bg-amber-600', icon: <Truck size={18} /> });
  if (next.includes('livree'))
    buttons.push({ s: 'livree', label: 'Livrée', cls: 'bg-emerald-600 text-white hover:bg-emerald-500', icon: <Check size={18} /> });
  if (next.includes('nouvelle') && o.status !== 'annulee')
    buttons.push({ s: 'nouvelle', label: isLivreur ? 'Je la laisse' : 'Nouvelle', cls: 'btn-ghost', icon: <RotateCcw size={16} /> });
  if (next.includes('en_cours') && o.status === 'livree')
    buttons.push({ s: 'en_cours', label: 'Pas encore livrée', cls: 'btn-ghost', icon: <RotateCcw size={16} /> });
  if (o.status === 'annulee' && next.includes('nouvelle'))
    buttons.push({ s: 'nouvelle', label: 'Réactiver', cls: 'btn-ghost', icon: <RotateCcw size={16} /> });
  if (next.includes('annulee'))
    buttons.push({ s: 'annulee', label: 'Annuler', cls: 'btn-ghost text-rose-600 dark:text-rose-400', icon: <Ban size={16} /> });
  // Le patron ne « prend » pas une adresse à la place d'un livreur (pas d'attribution) :
  // il peut seulement corriger le livreur une fois l'adresse prise.
  const shownButtons = isLivreur ? buttons : buttons.filter((b) => !(o.status === 'nouvelle' && (b.s === 'en_cours' || b.s === 'livree')));
  const isPrimary = (b: (typeof buttons)[number]) => b.s === 'livree' || (b.s === 'en_cours' && o.status === 'nouvelle');
  const primary = shownButtons.filter(isPrimary);
  const secondary = shownButtons.filter((b) => !isPrimary(b));

  return (
    <article className={`card p-4 ${o.status === 'annulee' ? 'opacity-60' : ''} ${mine && o.status === 'en_cours' ? 'ring-2 ring-amber-400/60' : ''}`} aria-busy={busy}>
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-base font-extrabold text-white">#{o.number}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${STATUS_STYLE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
            <span className="flex items-center gap-1 text-xs muted">
              <Clock size={12} /> {timeFr(o.created_at)}
              {o.work_date < today && ' · hier ou avant'}
            </span>
            {busy && <span className="chip bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">Envoi…</span>}
          </div>
          <p className={`mt-1.5 break-words text-[17px] font-bold leading-snug ${o.status === 'annulee' ? 'line-through' : ''}`}>{o.address}</p>
          {o.customer_name && (
            <p className="mt-1 flex items-center gap-1.5 text-sm muted">
              <User size={14} /> {o.customer_name}
            </p>
          )}
          {o.note && (
            <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-600 dark:text-slate-300">
              <StickyNote size={14} className="mt-0.5 shrink-0" /> <span className="break-words">{o.note}</span>
            </p>
          )}
          {o.status === 'en_cours' && <p className="mt-1.5 text-sm font-semibold text-amber-600 dark:text-amber-400">En cours — {who}{o.started_at ? ` depuis ${timeFr(o.started_at)}` : ''}</p>}
          {o.status === 'livree' && <p className="mt-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">Livrée{o.delivered_at ? ` à ${timeFr(o.delivered_at)}` : ''} par {who}</p>}
          {o.status === 'annulee' && o.cancelled_at && <p className="mt-1.5 text-sm muted">Annulée à {timeFr(o.cancelled_at)}</p>}
        </div>
        {canEditText(o, role, me) && o.status !== 'annulee' && (
          <button className="rounded-full p-2 muted hover:bg-slate-100 dark:hover:bg-white/10" aria-label={`Modifier l’adresse #${o.number}`} onClick={onEdit} disabled={disabled}>
            <Pencil size={18} />
          </button>
        )}
      </div>

      {o.status !== 'annulee' && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a href={mapsUrl(o)} target="_blank" rel="noopener noreferrer" className="btn bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-500/10 dark:text-sky-300">
            <Navigation size={18} /> Itinéraire
          </a>
          {tel ? (
            <a href={tel} className="btn-ghost">
              <Phone size={18} /> Appeler
            </a>
          ) : (
            <span className="btn-ghost pointer-events-none opacity-40" aria-hidden>
              <Phone size={18} /> Pas de n°
            </span>
          )}
        </div>
      )}

      {!isLivreur && (o.status === 'en_cours' || o.status === 'livree') && (
        <label className="mt-3 flex items-center gap-2 text-sm">
          <span className="whitespace-nowrap muted">Livreur :</span>
          <select
            className="field !min-h-[40px] !py-1.5"
            value={o.driver_id ?? ''}
            disabled={disabled}
            onChange={async (e) => {
              try {
                await actions.setDriver(o.id, e.target.value);
                toast({ tone: 'ok', text: `#${o.number} : livreur modifié` });
              } catch (err) {
                toast({ tone: 'error', text: (err as Error).message });
              }
            }}
          >
            {team.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
                {t.driver_number ? ` (n° ${t.driver_number})` : ''}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Gros boutons : avancer (Je la prends, Livrée). « Livrée » occupe toute la largeur
          dès qu'elle est seule, pour qu'un doigt habitué ne tombe jamais sur un autre bouton. */}
      {primary.length > 0 && (
        <div className="mt-2 flex gap-2">
          {primary.map((b) => (
            <button key={b.s + b.label} className={`btn flex-1 ${b.cls}`} disabled={disabled} onClick={() => void go(b.s)}>
              {b.icon} {b.label}
            </button>
          ))}
        </div>
      )}
      {/* Petits boutons : revenir en arrière ou annuler, séparés pour éviter les erreurs */}
      {secondary.length > 0 && (
        <div className={`flex flex-wrap justify-end gap-2 ${primary.length ? 'mt-3 border-t border-slate-100 pt-2 dark:border-white/5' : 'mt-2'}`}>
          {secondary.map((b) => (
            <button key={b.s + b.label} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-white/10 ${b.cls.includes('rose') ? 'text-rose-600 dark:text-rose-400' : 'muted'}`} disabled={disabled} onClick={() => void go(b.s)}>
              {b.icon} {b.label}
            </button>
          ))}
        </div>
      )}
      {isLivreur && o.status === 'en_cours' && !mine && <p className="mt-2 text-xs muted">Prise en charge par un autre livreur.</p>}
    </article>
  );
}

function OrderForm({ open, order, busy, onClose, onSave }: { open: boolean; order: Order | null; busy: boolean; onClose: () => void; onSave: (i: OrderInput) => Promise<void> }) {
  const [form, setForm] = useState<OrderInput>({ address: '' });
  const [error, setError] = useState('');
  const [lastKey, setLastKey] = useState<string | null>(null);
  // Réinitialise le formulaire à chaque ouverture
  const key = open ? order?.id ?? 'new' : null;
  if (key !== lastKey) {
    setLastKey(key);
    setForm(order ? { address: order.address, customer_name: order.customer_name, phone: order.phone, note: order.note } : { address: '' });
    setError('');
  }
  const set = (k: keyof OrderInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Sheet open={open} onClose={onClose} title={order ? `Modifier l’adresse #${order.number}` : 'Nouvelle adresse'}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          try {
            await onSave(form);
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      >
        <div>
          <label className="label" htmlFor="o-address">
            <MapPin size={12} className="mr-1 inline" />
            Adresse de livraison *
          </label>
          <textarea id="o-address" data-autofocus className="field min-h-[72px] resize-y" rows={2} required maxLength={300} placeholder="Ex. 1234 rue Saint-Denis, app. 5, Montréal" value={form.address} onChange={set('address')} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="o-name">
              Client (facultatif)
            </label>
            <input id="o-name" className="field" maxLength={80} value={form.customer_name ?? ''} onChange={set('customer_name')} autoComplete="off" />
          </div>
          <div>
            <label className="label" htmlFor="o-phone">
              Téléphone (facultatif)
            </label>
            <input id="o-phone" className="field" type="tel" inputMode="tel" maxLength={30} value={form.phone ?? ''} onChange={set('phone')} autoComplete="off" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="o-note">
            Note (facultatif)
          </label>
          <input id="o-note" className="field" maxLength={500} placeholder="Code de porte, étage, à payer…" value={form.note ?? ''} onChange={set('note')} />
        </div>
        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
            {error}
          </p>
        )}
        <button className="btn-primary w-full bg-sky-500 hover:bg-sky-600" disabled={busy}>
          {busy ? 'Envoi…' : order ? 'Enregistrer' : 'Ajouter l’adresse'}
        </button>
      </form>
    </Sheet>
  );
}
