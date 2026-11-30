import { describe, expect, it } from 'vitest';
import { canEditText, cleanInput, inCurrentList, mapsUrl, mergeOrder, nextStatuses, orderErrorMessage, telUrl, type Order } from '../src/cloud/orders';

const base: Order = {
  id: 'a', restaurant_id: 'r', work_date: '2026-11-30', number: 1, address: '12 rue des Lilas', customer_name: null, phone: null, note: null,
  lat: null, lng: null, status: 'nouvelle', created_by: 'p', driver_id: null, started_at: null, delivered_at: null, cancelled_at: null,
  created_at: '2026-11-30T20:00:00Z', updated_at: '2026-11-30T20:00:00Z',
};

describe('Itinéraire et appel', () => {
  it('ouvre Google Maps vers l’adresse (encodée)', () => {
    expect(mapsUrl({ address: '12 rue des Lilas, app. 5 & co', lat: null, lng: null })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=12%20rue%20des%20Lilas%2C%20app.%205%20%26%20co&travelmode=driving',
    );
  });
  it('utilise les coordonnées GPS si connues', () => {
    expect(mapsUrl({ address: 'x', lat: 45.5, lng: -73.6 })).toContain('destination=45.5%2C-73.6');
  });
  it('fabrique un lien tel: propre', () => {
    expect(telUrl('(514) 555-1234')).toBe('tel:5145551234');
    expect(telUrl('+1 514 555 1234')).toBe('tel:+15145551234');
    expect(telUrl('')).toBeNull();
    expect(telUrl(null)).toBeNull();
    expect(telUrl('ab')).toBeNull();
  });
});

describe('Saisie', () => {
  it('nettoie les espaces et met les champs vides à null', () => {
    expect(cleanInput({ address: '  12   rue  X ', customer_name: '  ', phone: ' 514 ', note: '' })).toEqual({
      value: { address: '12 rue X', customer_name: null, phone: '514', note: null },
    });
  });
  it('refuse une adresse vide ou trop longue', () => {
    expect(cleanInput({ address: ' a ' })).toHaveProperty('error');
    expect(cleanInput({ address: 'x'.repeat(301) })).toHaveProperty('error');
  });
});

describe('Boutons affichés (copie des règles de la base)', () => {
  it('livreur', () => {
    expect(nextStatuses(base, 'livreur', 'l1')).toEqual(['en_cours', 'livree']);
    expect(nextStatuses({ ...base, status: 'en_cours', driver_id: 'l1' }, 'livreur', 'l1')).toEqual(['livree', 'nouvelle']);
    expect(nextStatuses({ ...base, status: 'en_cours', driver_id: 'l2' }, 'livreur', 'l1')).toEqual([]);
    expect(nextStatuses({ ...base, status: 'livree', driver_id: 'l1' }, 'livreur', 'l1')).toEqual(['en_cours']);
    expect(nextStatuses({ ...base, status: 'annulee' }, 'livreur', 'l1')).toEqual([]);
  });
  it('patron : tous les autres statuts', () => {
    expect(nextStatuses(base, 'patron', 'p')).toEqual(['en_cours', 'livree', 'annulee']);
  });
  it('correction du texte', () => {
    expect(canEditText(base, 'livreur', 'p')).toBe(true); // créée par lui, encore nouvelle
    expect(canEditText(base, 'livreur', 'l1')).toBe(false);
    expect(canEditText({ ...base, status: 'en_cours' }, 'livreur', 'p')).toBe(false);
    expect(canEditText({ ...base, status: 'livree' }, 'patron', 'x')).toBe(true);
  });
});

describe('Liste en direct', () => {
  it('ajoute, remplace, et ignore une version plus ancienne', () => {
    const b = { ...base, id: 'b', number: 2 };
    let list = mergeOrder([], b);
    list = mergeOrder(list, base);
    expect(list.map((o) => o.number)).toEqual([1, 2]);
    list = mergeOrder(list, { ...base, status: 'livree', updated_at: '2026-11-30T21:00:00Z' });
    expect(list[0].status).toBe('livree');
    list = mergeOrder(list, { ...base, status: 'en_cours', updated_at: '2026-11-30T20:30:00Z' });
    expect(list[0].status).toBe('livree');
  });
  it('les adresses ouvertes de la veille restent visibles, les livrées de la veille non', () => {
    expect(inCurrentList({ work_date: '2026-11-29', status: 'nouvelle' }, '2026-11-30')).toBe(true);
    expect(inCurrentList({ work_date: '2026-11-29', status: 'livree' }, '2026-11-30')).toBe(false);
    expect(inCurrentList({ work_date: '2026-11-30', status: 'annulee' }, '2026-11-30')).toBe(true);
  });
  it('messages d’erreur en français', () => {
    expect(orderErrorMessage({ message: 'TypeError: Failed to fetch' })).toMatch(/connexion/);
    expect(orderErrorMessage({ message: 'Cette adresse est prise en charge par un autre livreur' })).toMatch(/autre livreur/);
    expect(orderErrorMessage({ message: 'new row violates row-level security policy', code: '42501' })).toMatch(/non autorisée/);
  });
});
