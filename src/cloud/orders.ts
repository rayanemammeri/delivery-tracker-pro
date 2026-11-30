import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { supabase, type Role } from './supabase';
import { useOnline } from './useOnline';
import { workdayOf } from '../lib/time';

/**
 * Adresses de livraison partagées d'un restaurant (table « orders »).
 *
 * Principe : l'écran n'affiche un changement comme fait QU'APRÈS la réponse
 * de la base (pas d'affichage « optimiste »). Pendant l'envoi, la carte
 * indique « Envoi… » ; en cas d'échec, rien ne change et un message s'affiche.
 * Les règles (qui peut faire quoi) sont appliquées par la base ; les fonctions
 * ci-dessous servent seulement à n'afficher que les boutons utiles.
 */
export type OrderStatus = 'nouvelle' | 'en_cours' | 'livree' | 'annulee';

export interface Order {
  id: string;
  restaurant_id: string;
  work_date: string;
  number: number;
  address: string;
  customer_name: string | null;
  phone: string | null;
  note: string | null;
  lat: number | null;
  lng: number | null;
  status: OrderStatus;
  created_by: string | null;
  driver_id: string | null;
  started_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  full_name: string;
  driver_number: string | null;
}

export interface OrderInput {
  address: string;
  customer_name?: string | null;
  phone?: string | null;
  note?: string | null;
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  nouvelle: 'Nouvelle',
  en_cours: 'En cours',
  livree: 'Livrée',
  annulee: 'Annulée',
};

export const STATUS_ORDER: OrderStatus[] = ['nouvelle', 'en_cours', 'livree', 'annulee'];

// ───────────── Fonctions pures (testées dans tests/orders.test.ts) ─────────────

/** Lien Google Maps « itinéraire vers cette adresse ». */
export function mapsUrl(o: Pick<Order, 'address' | 'lat' | 'lng'>): string {
  const dest = o.lat != null && o.lng != null ? `${o.lat},${o.lng}` : o.address;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`;
}

/** Lien « appeler » (garde seulement chiffres et +). null si pas de numéro utilisable. */
export function telUrl(phone: string | null): string | null {
  const digits = (phone ?? '').replace(/[^\d+]/g, '');
  return digits.replace(/\D/g, '').length >= 3 ? `tel:${digits}` : null;
}

/** Nettoie la saisie du formulaire ; renvoie un message d'erreur ou les valeurs propres. */
export function cleanInput(i: OrderInput): { error: string } | { value: Required<OrderInput> } {
  const address = i.address.trim().replace(/\s+/g, ' ');
  if (address.length < 3) return { error: "Saisissez l'adresse de livraison." };
  if (address.length > 300) return { error: 'Adresse trop longue (300 caractères maximum).' };
  const opt = (s: string | null | undefined, max: number) => {
    const t = (s ?? '').trim();
    return t ? t.slice(0, max) : null;
  };
  return { value: { address, customer_name: opt(i.customer_name, 80), phone: opt(i.phone, 30), note: opt(i.note, 500) } };
}

/** Statuts vers lesquels l'utilisateur peut passer (copie, pour l'écran, des règles de la base). */
export function nextStatuses(o: Pick<Order, 'status' | 'driver_id'>, role: Role, me: string): OrderStatus[] {
  if (role !== 'livreur') return STATUS_ORDER.filter((s) => s !== o.status);
  switch (o.status) {
    case 'nouvelle':
      return ['en_cours', 'livree'];
    case 'en_cours':
      return o.driver_id === me ? ['livree', 'nouvelle'] : [];
    case 'livree':
      return o.driver_id === me ? ['en_cours'] : [];
    default:
      return [];
  }
}

/** Le texte (adresse, client, note) est-il modifiable par cet utilisateur ? */
export function canEditText(o: Pick<Order, 'status' | 'created_by'>, role: Role, me: string): boolean {
  return role !== 'livreur' || (o.created_by === me && o.status === 'nouvelle');
}

/** Insère ou remplace une adresse dans la liste ; ignore une version plus ancienne que celle affichée. */
export function mergeOrder(list: Order[], row: Order): Order[] {
  const i = list.findIndex((o) => o.id === row.id);
  if (i === -1) return sortOrders([...list, row]);
  if (list[i].updated_at > row.updated_at) return list;
  const copy = list.slice();
  copy[i] = row;
  return copy;
}

/** Les plus anciennes journées d'abord, puis par numéro (#1, #2…). */
export function sortOrders(list: Order[]): Order[] {
  return [...list].sort((a, b) => (a.work_date === b.work_date ? a.number - b.number : a.work_date < b.work_date ? -1 : 1));
}

/** Affichée dans la liste du jour : adresses du jour + celles encore ouvertes des jours précédents. */
export function inCurrentList(o: Pick<Order, 'work_date' | 'status'>, today: string): boolean {
  return o.work_date >= today || o.status === 'nouvelle' || o.status === 'en_cours';
}

/** Messages d'erreur de la base → français clair. */
export function orderErrorMessage(e: { message?: string; code?: string } | null | undefined): string {
  const m = e?.message ?? '';
  if (/Failed to fetch|NetworkError|network|fetch/i.test(m)) return 'Pas de connexion Internet : rien n’a été enregistré.';
  if (/autre livreur|patron|Livreur invalide|Choisissez le livreur|Compte inactif/.test(m)) return m;
  if (e?.code === '42501' || /row-level security|permission denied/i.test(m)) return 'Action non autorisée pour votre compte.';
  if (/check constraint|orders_address/i.test(m)) return 'Adresse invalide.';
  return 'Erreur du serveur : rien n’a été enregistré. Réessayez.';
}

// ───────────── Hook : liste en direct ─────────────

export type LiveState = 'loading' | 'live' | 'offline' | 'reconnecting' | 'error';

export function useOrders(restaurantId: string | null | undefined) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [state, setState] = useState<LiveState>('loading');
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const online = useOnline();
  const today = workdayOf(new Date());
  const todayRef = useRef(today);
  todayRef.current = today;

  const load = useCallback(async () => {
    if (!supabase || !restaurantId) return;
    const [o, t] = await Promise.all([
      supabase
        .from('orders')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .or(`work_date.gte.${todayRef.current},status.in.(nouvelle,en_cours)`)
        .order('work_date')
        .order('number'),
      supabase.rpc('my_team'),
    ]);
    if (o.error) {
      setState(navigator.onLine ? 'error' : 'offline');
      return;
    }
    setOrders(sortOrders(o.data as Order[]));
    if (!t.error) setTeam(t.data as TeamMember[]);
    setLastSync(new Date());
  }, [restaurantId]);

  // Abonnement temps réel + rechargement complet à chaque (re)connexion
  useEffect(() => {
    if (!supabase || !restaurantId) return;
    const sb = supabase;
    let alive = true;
    const channel = sb
      .channel(`orders:${restaurantId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurantId}` }, (p: RealtimePostgresChangesPayload<Order>) => {
        if (p.eventType === 'DELETE') return; // impossible (aucune suppression autorisée)
        setOrders((list) => mergeOrder(list, p.new as Order));
        setLastSync(new Date());
      })
      .subscribe((status) => {
        if (!alive) return;
        if (status === 'SUBSCRIBED') {
          setState('live');
          void load(); // rattrape ce qui a pu changer pendant la coupure
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setState(navigator.onLine ? 'reconnecting' : 'offline');
        }
      });
    void load();
    return () => {
      alive = false;
      void sb.removeChannel(channel);
    };
  }, [restaurantId, load]);

  useEffect(() => {
    if (!online) setState('offline');
    else {
      setState((s) => (s === 'offline' ? 'reconnecting' : s));
      void load();
    }
  }, [online, load]);

  // Retour sur l'application (téléphone sorti de veille) : on recharge
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible') void load();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [load]);

  /** Exécute une écriture ; l'écran n'est mis à jour qu'avec la réponse de la base. */
  const write = useCallback(async (key: string, run: () => PromiseLike<{ data: unknown; error: { message?: string; code?: string } | null }>) => {
    if (!navigator.onLine) throw new Error(orderErrorMessage({ message: 'network' }));
    setPending((p) => ({ ...p, [key]: true }));
    let res: { data: unknown; error: { message?: string; code?: string } | null };
    try {
      try {
        res = await run();
      } catch (e) {
        // Coupure réseau pendant l'envoi
        throw new Error(orderErrorMessage(e instanceof Error ? e : null));
      }
      if (res.error) throw new Error(orderErrorMessage(res.error));
      const row = res.data as Order;
      setOrders((list) => mergeOrder(list, row));
      setLastSync(new Date());
      return row;
    } finally {
      setPending((p) => {
        const c = { ...p };
        delete c[key];
        return c;
      });
    }
  }, []);

  const addOrder = useCallback(
    (input: OrderInput) => {
      const c = cleanInput(input);
      if ('error' in c) return Promise.reject(new Error(c.error));
      return write('new', () => supabase!.from('orders').insert({ restaurant_id: restaurantId, ...c.value }).select().single());
    },
    [restaurantId, write],
  );

  const setStatus = useCallback(
    (id: string, status: OrderStatus, driverId?: string | null) =>
      write(id, () =>
        supabase!
          .from('orders')
          .update(driverId !== undefined ? { status, driver_id: driverId } : { status })
          .eq('id', id)
          .select()
          .single(),
      ),
    [write],
  );

  const editOrder = useCallback(
    (id: string, input: OrderInput) => {
      const c = cleanInput(input);
      if ('error' in c) return Promise.reject(new Error(c.error));
      return write(id, () => supabase!.from('orders').update(c.value).eq('id', id).select().single());
    },
    [write],
  );

  const setDriver = useCallback(
    (id: string, driverId: string) => write(id, () => supabase!.from('orders').update({ driver_id: driverId }).eq('id', id).select().single()),
    [write],
  );

  return { orders, team, state, pending, lastSync, today, online, reload: load, addOrder, setStatus, editOrder, setDriver };
}
